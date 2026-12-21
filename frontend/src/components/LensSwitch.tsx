import { useCallback, useEffect, useRef, useState } from 'react';

// ─────────────────────────────────────────────────────────────
// LENS SWITCH — Editorial ⇄ Vista
// Adapted from Himesh's Arc Studio Fade (the Day / Night
// glass-lens toggle, "code1" in Arc-Studio-Fade.html): a pill
// track whose canvas crossfades a night galaxy/stars scene
// (left, Editorial) into a day meadow/sky scene (right,
// Vista), with a draggable glass lens that refracts the scene
// under it via a precomputed spherical map, plus highlight
// glows. Tap toggles, drag snaps to the nearer side, arrow
// keys move it, and onSwitch fires once the lens has actually
// arrived on the Vista side (after the 480ms ease, or
// instantly under prefers-reduced-motion).
// ─────────────────────────────────────────────────────────────

export interface LensSwitchProps {
  /** Called after the lens reaches the right (Vista/day) side. */
  onSwitch?: () => void;
  /** Label for the left (night) side. Default 'Editorial'. */
  leftLabel?: string;
  /** Label for the right (day) side. Default 'Vista'. */
  rightLabel?: string;
  className?: string;
}

// Internal canvas geometry, as in the original: a 1110×500
// track, lens radius 224, lens centre travelling 250 → 860.
const W = 1110;
const H = 500;
const R = 224;
const LEFT_X = 250;
const TRAVEL = 610;
const DURATION_MS = 480;

const clamp01 = (x: number) => Math.max(0, Math.min(1, x));

type Scene = { field: HTMLCanvasElement; pixels: Uint32Array };
type LensKit = {
  night: Scene;
  day: Scene;
  lens: HTMLCanvasElement;
  lensCtx: CanvasRenderingContext2D;
  frame: ImageData;
  out: Uint32Array;
  map: Int32Array;
};

// One procedural scene, generated on a coarse 111×50 grid of
// 10px cells exactly as in the original. fade 0 = night
// galaxy (seeded stars + nebula), fade 1 = day meadow/sky
// (teal-green sky, light ribbons and gleams). The seed resets
// per scene, so both share the same stars and grain and the
// crossfade between them stays stable.
function buildScene(fade: 0 | 1): Scene | null {
  const field = document.createElement('canvas');
  field.width = W;
  field.height = H;
  const b = field.getContext('2d');
  if (!b) return null;
  b.fillStyle = '#060811';
  b.fillRect(0, 0, W, H);

  const { exp, sin, min, floor } = Math;
  const bell = (x: number) => exp(-x * x);
  let seed = 398;
  const rnd = () =>
    ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296);

  const stars = new Map<number, number>();
  for (let i = 0; i < 148; i++) {
    const a = floor(rnd() * 109) + 1;
    const j = floor(rnd() * 46) + 2;
    const k = a + j * 111;
    stars.set(k, 50 + rnd() * 195);
    if (i % 17 === 0) {
      stars.set(k, 255);
      for (const d of [1, -1, 111, -111]) stars.set(k + d, 102);
    }
  }

  for (let j = 0; j < 50; j++) {
    for (let i = 0; i < 111; i++) {
      const x = i / 110;
      const y = j / 50;
      const star = stars.get(i + 111 * j) || 0;
      const neb = bell((y - 0.65 + 0.004 * i) * 5) * bell((i - 56) / 41);
      const night = [
        7 + neb * 13 + star,
        9 + neb * 16 + star,
        24 + neb * 41 + star * 1.12,
      ];
      const blue = clamp01(x * 1.4 - 0.28);
      const green = clamp01((y - 0.28) * 1.85 - 0.46 * x);
      const ray = bell((x - 0.51 - 0.085 * y) * 26) + 0.6 * bell((x - 0.36 - 0.1 * y) * 55);
      const sky = [
        6 + blue * 12 + green * 176,
        102 + blue * 21 + green * 144 + ray * 22,
        83 + blue * 100 - green * 46 + ray * 27,
      ];
      const curve = 0.72 - 0.53 * (x - 0.6) ** 2;
      const line = bell((y - curve) * 63) * 0.5 + bell((y - curve) * 11) * 0.38;
      const sweep = 0.845 + 0.23 * (x - 0.59) - 3.5 * Math.max(0, x - 0.59) ** 2;
      const ribbon = bell((y - sweep) * 58) + 0.45 * bell((y - sweep) * 15);
      const gleam = bell((y - 0.74 - 0.18 * x) * 34) * (0.45 + 0.55 * bell((x - 0.55) * 5));
      const cyan = bell((y - 0.9) * 6) * blue;
      const light = bell((x - 0.56) * 6) * bell((y - 0.838) * 16);
      const bands = line + ribbon + gleam;
      sky[0] += bands * 57 + light * 165;
      sky[1] += bands * 91 + cyan * 110 + light * 111;
      sky[2] += bands * 65 + cyan * 102 + light * 158;

      const rgb = night.map((v, k) =>
        Math.round(min(255, (v * (1 - fade) + sky[k] * fade) * (1 + (rnd() - 0.5) * 0.055))),
      );
      b.fillStyle = `rgb(${rgb.join(',')})`;
      b.fillRect(i * 10, j * 10, 9.2, 9.2);
    }
  }
  return { field, pixels: new Uint32Array(b.getImageData(0, 0, W, H).data.buffer) };
}

// Day side: Himesh's own Windfall meadow (the Vista wallpaper),
// cover-cropped and pixelated onto the same coarse grid as the
// night scene so the lens refraction still reads as one piece.
// The procedural ribbons remain only as a loading fallback.
function buildMeadowScene(img: HTMLImageElement): Scene | null {
  const field = document.createElement('canvas');
  field.width = W; field.height = H;
  const b = field.getContext('2d');
  if (!b) return null;
  const small = document.createElement('canvas');
  small.width = 111; small.height = 50;
  const sb = small.getContext('2d');
  if (!sb) return null;
  const scale = Math.max(111 / img.naturalWidth, 50 / img.naturalHeight);
  const w = img.naturalWidth * scale, h = img.naturalHeight * scale;
  // bias the crop toward the grass/sky boundary of the meadow
  sb.drawImage(img, (111 - w) / 2, (50 - h) * 0.38, w, h);
  b.imageSmoothingEnabled = false;
  b.drawImage(small, 0, 0, W, H);
  // gentle Vista grade: lift saturation feel with a green-sky wash
  const grad = b.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, 'rgba(120,180,230,0.10)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0)');
  grad.addColorStop(1, 'rgba(30,90,40,0.16)');
  b.fillStyle = grad; b.fillRect(0, 0, W, H);
  return { field, pixels: new Uint32Array(b.getImageData(0, 0, W, H).data.buffer) };
}

function buildLensKit(dayScene?: Scene | null): LensKit | null {
  const night = buildScene(0);
  const day = dayScene ?? buildScene(1);
  if (!night || !day) return null;

  const lens = document.createElement('canvas');
  lens.width = lens.height = R * 2;
  const lensCtx = lens.getContext('2d');
  if (!lensCtx) return null;
  const frame = lensCtx.createImageData(R * 2, R * 2);
  const out = new Uint32Array(frame.data.buffer);

  // Precompute spherical refraction so the grid bends
  // continuously under the lens: each lens pixel samples the
  // scene pulled toward the lens centre, more at the rim.
  const map = new Int32Array(out.length);
  for (let p = 0; p < map.length; p++) {
    const dx = (p % (R * 2)) - R;
    const dy = Math.floor(p / (R * 2)) - R;
    const d = (dx * dx + dy * dy) / (R * R);
    const a = 0.635 + 0.345 * d * d;
    map[p] = d > 1 ? 0 : Math.round(dx * a) + W * Math.round(H / 2 + dy * a);
  }
  return { night, day, lens, lensCtx, frame, out, map };
}

const CSS = `
.lens-switch{width:100%;max-width:340px;margin-inline:auto}
.lens-switch__btn{display:block;width:100%;cursor:grab;padding:3.5%;border:none;border-radius:999px;touch-action:pan-y;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;background:linear-gradient(155deg,#ffffef 4%,#ebe7d8 28%,#a9a597 55%,#fffef2 84%,#bab6a7);box-shadow:0 12px 28px rgba(25,21,26,.47),0 -6px 24px rgba(51,45,50,.25),inset 2px 3px 3px #fffef0,inset -2px -4px 5px rgba(83,79,69,.65)}
.lens-switch__btn:active{cursor:grabbing}
.lens-switch__btn:focus-visible{outline:3px solid #fff;outline-offset:3px;box-shadow:0 0 0 6px #141624,0 12px 28px rgba(25,21,26,.47),0 -6px 24px rgba(51,45,50,.25),inset 2px 3px 3px #fffef0,inset -2px -4px 5px rgba(83,79,69,.65)}
.lens-switch__btn canvas{display:block;width:100%;height:auto;aspect-ratio:1110/500;border-radius:999px;background:#080811}
.lens-switch__labels{display:flex;justify-content:space-between;padding:10px 8px 0;font:600 11px/1 system-ui,sans-serif;letter-spacing:.18em;text-transform:uppercase;color:inherit}
.lens-switch__labels span{opacity:.45;transition:opacity .3s ease}
.lens-switch__labels span[data-active="true"]{opacity:1}
@media (prefers-reduced-motion:reduce){.lens-switch__labels span{transition:none}}
`;

export default function LensSwitch({
  onSwitch,
  leftLabel = 'Editorial',
  rightLabel = 'Vista',
  className,
}: LensSwitchProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const kitRef = useRef<LensKit | null>(null);
  const posRef = useRef(0); // 0 = left/night, 1 = right/day
  const goalRef = useRef<0 | 1>(0);
  const rafRef = useRef(0);
  const generationRef = useRef(0); // invalidates stale animation frames
  const dragRef = useRef<{ id: number; x: number; pos: number; moved: boolean } | null>(null);
  const ignoreClickUntilRef = useRef(0);
  const pendingSwitchRef = useRef(false); // heading right, not yet notified
  const notifiedRef = useRef(false); // already notified for this stay on the right
  const onSwitchRef = useRef(onSwitch);
  const [checked, setChecked] = useState(false); // true = Vista side

  useEffect(() => {
    onSwitchRef.current = onSwitch;
  }, [onSwitch]);

  const draw = useCallback(() => {
    const cv = canvasRef.current;
    const kit = kitRef.current;
    const c = cv?.getContext('2d');
    if (!cv || !kit || !c) return;

    const pos = posRef.current;
    const x = Math.round(LEFT_X + TRAVEL * pos);
    const mix = pos * pos * (3 - 2 * pos); // smoothstep scene crossfade

    if (mix <= 0) c.drawImage(kit.night.field, 0, 0);
    else if (mix >= 1) c.drawImage(kit.day.field, 0, 0);
    else {
      c.drawImage(kit.night.field, 0, 0);
      c.globalAlpha = mix;
      c.drawImage(kit.day.field, 0, 0);
      c.globalAlpha = 1;
    }

    // Lens drop shadow.
    c.save();
    c.beginPath();
    c.arc(x, H / 2, R, 0, Math.PI * 2);
    c.shadowColor = 'rgba(0,0,0,.67)';
    c.shadowBlur = 30;
    c.shadowOffsetY = 18;
    c.fillStyle = '#151726';
    c.fill();
    c.restore();

    // Refracted scene inside the lens, crossfaded like the track.
    c.save();
    c.beginPath();
    c.arc(x, H / 2, R, 0, Math.PI * 2);
    c.clip();
    const layers: Array<[Scene, number]> =
      mix <= 0
        ? [[kit.night, 1]]
        : mix >= 1
          ? [[kit.day, 1]]
          : [
              [kit.night, 1],
              [kit.day, mix],
            ];
    for (const [scene, alpha] of layers) {
      const { pixels } = scene;
      for (let p = 0; p < kit.map.length; p++) kit.out[p] = pixels[kit.map[p] + x];
      kit.lensCtx.putImageData(kit.frame, 0, 0);
      c.globalAlpha = alpha;
      c.drawImage(kit.lens, x - R, H / 2 - R);
    }
    c.globalAlpha = 1;

    // Spherical shading: clear centre, darkened rim, bright edge.
    const g = c.createRadialGradient(x, H / 2, 0, x, H / 2, R);
    const stops: Array<[number, string]> = [
      [0, 'rgba(255,255,255,0)'],
      [0.69, 'rgba(238,239,255,.02)'],
      [0.86, 'rgba(10,16,43,.2)'],
      [0.94, 'rgba(19,15,41,.3)'],
      [0.985, 'rgba(255,243,214,.37)'],
      [1, 'rgba(255,255,255,.63)'],
    ];
    for (const [p, v] of stops) g.addColorStop(p, v);
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);

    // Specular glows.
    const glow = (dx: number, dy: number, rx: number, ry: number, alpha: number) => {
      c.save();
      c.translate(x + dx, H / 2 + dy);
      c.rotate(-0.39);
      c.scale(rx, ry);
      const v = c.createRadialGradient(0, 0, 0, 0, 0, 1);
      v.addColorStop(0, `rgba(255,255,245,${alpha})`);
      v.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = v;
      c.fillRect(-1, -1, 2, 2);
      c.restore();
    };
    glow(-76, -119, 160, 86, 0.42);
    glow(-92, -129, 90, 21, 0.9);
    glow(-57, -79, 23, 22, 0.98);
    glow(68, 192, 105, 20, 0.75);
    glow(10, -194, 120, 22, 0.37);
    c.restore();

    // Inner shadow around the pill track.
    c.save();
    c.beginPath();
    c.moveTo(LEFT_X, 0);
    c.lineTo(LEFT_X + TRAVEL, 0);
    c.arc(LEFT_X + TRAVEL, H / 2, H / 2, -Math.PI / 2, Math.PI / 2);
    c.lineTo(LEFT_X, H);
    c.arc(LEFT_X, H / 2, H / 2, Math.PI / 2, Math.PI * 1.5);
    c.closePath();
    c.shadowColor = 'rgba(5,3,18,.93)';
    c.shadowBlur = 27;
    c.strokeStyle = 'rgba(18,18,34,.6)';
    c.lineWidth = 16;
    c.stroke();
    c.restore();
  }, []);

  const animateTo = useCallback(
    (target: 0 | 1) => {
      const generation = ++generationRef.current;
      goalRef.current = target;
      setChecked(target === 1);
      if (target === 1) {
        if (!notifiedRef.current) pendingSwitchRef.current = true;
      } else {
        pendingSwitchRef.current = false;
        notifiedRef.current = false;
      }
      cancelAnimationFrame(rafRef.current);
      const from = posRef.current;
      const start = performance.now();
      const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
      const frame = (now: number) => {
        if (generation !== generationRef.current) return;
        const u = reduced ? 1 : clamp01((now - start) / DURATION_MS);
        posRef.current =
          u === 1 ? target : from + (target - from) * (0.5 - 0.5 * Math.cos(Math.PI * u));
        draw();
        if (u < 1) {
          rafRef.current = requestAnimationFrame(frame);
          return;
        }
        rafRef.current = 0;
        if (target === 1 && pendingSwitchRef.current) {
          pendingSwitchRef.current = false;
          notifiedRef.current = true;
          onSwitchRef.current?.();
        }
      };
      rafRef.current = requestAnimationFrame(frame);
    },
    [draw],
  );

  useEffect(() => {
    kitRef.current = buildLensKit();
    draw();
    const img = new Image();
    img.onload = () => {
      const meadow = buildMeadowScene(img);
      if (meadow) { kitRef.current = buildLensKit(meadow); draw(); }
    };
    img.src = `${process.env.PUBLIC_URL || ''}/images/windfall-meadow.webp`;
    return () => {
      generationRef.current++;
      cancelAnimationFrame(rafRef.current);
    };
  }, [draw]);

  const onPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.isPrimary === false || e.button !== 0) return;
    dragRef.current = { id: e.pointerId, x: e.clientX, pos: posRef.current, moved: false };
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Capture is a nicety; dragging still works without it.
    }
    // Grabbing the lens mid-flight cancels the pending arrival;
    // wherever it is released decides what happens next.
    generationRef.current++;
    cancelAnimationFrame(rafRef.current);
    rafRef.current = 0;
  };

  const onPointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current;
    const cv = canvasRef.current;
    if (!drag || drag.id !== e.pointerId || !cv) return;
    const dx = e.clientX - drag.x;
    if (Math.abs(dx) > 5) drag.moved = true;
    const width = cv.getBoundingClientRect().width;
    if (drag.moved && width > 0) {
      // Scale so the lens tracks the pointer 1:1 across its travel.
      posRef.current = clamp01(drag.pos + (W / TRAVEL) * (dx / width));
      draw();
    }
  };

  const onPointerUp = (e: React.PointerEvent<HTMLButtonElement>) => {
    const drag = dragRef.current;
    if (!drag || drag.id !== e.pointerId) return;
    dragRef.current = null;
    ignoreClickUntilRef.current = performance.now() + 500;
    animateTo(drag.moved ? (posRef.current >= 0.5 ? 1 : 0) : goalRef.current === 1 ? 0 : 1);
  };

  const onPointerCancel = () => {
    if (!dragRef.current) return;
    dragRef.current = null;
    animateTo(goalRef.current);
  };

  const onClick = (e: React.MouseEvent<HTMLButtonElement>) => {
    // Pointer taps already toggled on pointerup; keyboard
    // activation (detail 0: Space/Enter) toggles here.
    if (e.detail === 0 || performance.now() > ignoreClickUntilRef.current) {
      animateTo(goalRef.current === 1 ? 0 : 1);
    }
    ignoreClickUntilRef.current = 0;
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      animateTo(e.key === 'ArrowRight' ? 1 : 0);
    }
  };

  return (
    <div className={className ? `lens-switch ${className}` : 'lens-switch'}>
      <style>{CSS}</style>
      <button
        type="button"
        className="lens-switch__btn"
        role="switch"
        aria-checked={checked}
        aria-label={`${rightLabel} world`}
        title={`${leftLabel} on the left, ${rightLabel} on the right`}
        data-testid="lens-switch"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerCancel}
        onClick={onClick}
        onKeyDown={onKeyDown}
      >
        <canvas ref={canvasRef} width={W} height={H} aria-hidden="true" />
      </button>
      <div className="lens-switch__labels" aria-hidden="true">
        <span data-active={!checked}>{leftLabel}</span>
        <span data-active={checked}>{rightLabel}</span>
      </div>
    </div>
  );
}
