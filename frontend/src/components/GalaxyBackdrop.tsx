import { useEffect, useRef } from 'react';
import type { CSSProperties } from 'react';

// GALAXY BACKDROP — adapted from Himesh's Arc Studio Fade (pixelGalaxy):
// a slowly rotating spiral rendered on a low-resolution pixel grid,
// violet in the arms warming to gold at the core, upscaled with
// image-rendering: pixelated so each cell reads as a chunky pixel.
//
// Usage: drop it inside a `relative` hero as the layer behind the glass,
// e.g. <GalaxyBackdrop opacity={0.45} /> with the glass/content above it
// (z-10). It fills its parent, ignores pointer events, and is aria-hidden.

export interface GalaxyBackdropProps {
  className?: string;
  style?: CSSProperties;
  /** Overall layer opacity (default 0.55). Wins over style.opacity. */
  opacity?: number;
}

// Violet -> gold ramp, darkest background to near-white core.
const RAMP: ReadonlyArray<readonly [number, number, number]> = [
  [6, 5, 16], [12, 10, 31], [23, 18, 53], [40, 29, 83], [63, 45, 119],
  [93, 66, 159], [130, 91, 197], [166, 126, 230], [202, 161, 248],
  [240, 191, 231], [255, 197, 156], [255, 222, 181], [255, 244, 219],
  [255, 255, 250],
];

const SEED = 78152;
const MIN_STEP = 4; // grid step floor: one cell covers at least 4x4 CSS px
const MAX_CELLS = 34000; // hard cap on grid size, whatever the hero size
const FRAME_MS = 1000 / 24; // slow rotation; 24fps leaves GPU for the ball + glass
const STRIDE = 8; // per-cell fields: r, a, phase, fall, core, f, s, p

export default function GalaxyBackdrop({
  className,
  style,
  opacity,
}: GalaxyBackdropProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    const { sin, cos, min, max, exp, sqrt, atan2, log } = Math;
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

    let width = 0;
    let height = 0;
    let grid: Float32Array | null = null;
    let pixels: ImageData | null = null;
    let t = 0;
    let last = 0;
    let raf = 0;
    let intersecting = false;
    let reducedMotion = motionQuery.matches;

    function draw() {
      if (!pixels || !grid || !ctx) return;
      const data = pixels.data;
      const rot = t * 0.48;
      let k = 0;
      for (let i = 0; i < grid.length; i += STRIDE) {
        const r = grid[i];
        const a = grid[i + 1];
        const phase = grid[i + 2];
        const fall = grid[i + 3];
        const core = grid[i + 4];
        const f = grid[i + 5];
        const s = grid[i + 6];
        const p = grid[i + 7];

        const arm = 0.5 + 0.5 * cos(phase + rot + 0.18 * sin(4 * a + rot * 2 + 13 * r));
        const dust = 0.5 + 0.5 * sin(5 * a + rot * 2.5 - 27 * r + sin(23 * r + rot));
        const band =
          arm ** 7 * (0.5 + 0.5 * dust) +
          0.25 * (0.5 + 0.5 * cos(phase * 2 + rot * 2 + 1.7)) ** 10;
        let light = core + fall * (0.55 + band * (9.5 + 11 * f) + arm * 1.1 + f * 1.2) + 0.35 * f;
        if (s > 0.989) light += ((s - 0.989) / 0.011) ** 2 * (4.2 + 2.2 * sin(t * 1.4 + p));
        if (s > 0.78) light += fall * band * 7 * (0.65 + 0.35 * sin(p + t * 2));
        // Contrast curve: crush the dark lanes, lift the arms, so the
        // spiral structure survives the frosted-glass blur above it
        // instead of averaging into a uniform violet smear.
        light = light < 2.2 ? light * 0.45 : 1 + (light - 2.2) * 1.35;
        if (light > 10.5) light = 10.5 + (light - 10.5) * 0.15; // gold core, not a white blob behind type

        const color = RAMP[min(RAMP.length - 1, Math.floor(light))];
        data[k++] = color[0];
        data[k++] = color[1];
        data[k++] = color[2];
        data[k++] = 255;
      }
      ctx.putImageData(pixels, 0, 0);
    }

    function resize() {
      if (!canvas || !ctx) return;
      const clientWidth = canvas.clientWidth;
      const clientHeight = canvas.clientHeight;
      if (!clientWidth || !clientHeight) return;

      let step = max(MIN_STEP, Math.round(max(clientWidth, clientHeight) / 220));
      let w = max(1, Math.round(clientWidth / step));
      let h = max(1, Math.round(clientHeight / step));
      while (w * h > MAX_CELLS) {
        step += 1;
        w = max(1, Math.round(clientWidth / step));
        h = max(1, Math.round(clientHeight / step));
      }
      if (w === width && h === height && grid) return;

      width = w;
      height = h;
      canvas.width = w;
      canvas.height = h;
      pixels = ctx.createImageData(w, h);
      grid = new Float32Array(w * h * STRIDE);

      // Seeded LCG, reset per resize so the star field is stable.
      let seed = SEED;
      const rnd = () =>
        ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);

      const tilt = w < h ? -0.99 : -0.355;
      const scale = min(max(w, h) * 0.56, min(w, h) * 1.04);
      let i = 0;
      for (let j = 0; j < h; j++) {
        for (let x0 = 0; x0 < w; x0++) {
          const x = (x0 - w / 2) / scale;
          const y = (j - h / 2) / scale;
          const u = x * cos(tilt) + y * sin(tilt);
          const v = (-x * sin(tilt) + y * cos(tilt)) / 0.405;
          const r = sqrt(u * u + v * v);
          const a = atan2(v, u);
          const q = sqrt(u * u + v * v * 0.49);
          grid[i++] = r;
          grid[i++] = a;
          grid[i++] = 2 * a - 7.5 * log(1 + 3.7 * r) + 0.38 * sin(17 * r + a * 3);
          grid[i++] = exp(-2.2 * r * r);
          grid[i++] = 10.9 * exp(-q * q * 116) + 3.45 * exp(-q * 5.8);
          grid[i++] = rnd();
          grid[i++] = rnd();
          grid[i++] = rnd() * 6.28;
        }
      }
      draw();
    }

    const canRun = () => intersecting && !document.hidden && !reducedMotion;

    function loop(now: number) {
      raf = 0;
      if (!canRun()) return;
      if (now - last >= FRAME_MS) {
        t += min(0.08, (now - last) * 0.001);
        last = now;
        draw();
      }
      raf = requestAnimationFrame(loop);
    }

    function sync() {
      if (canRun()) {
        if (!raf) {
          last = performance.now();
          raf = requestAnimationFrame(loop);
        }
      } else if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    }

    const onVisibilityChange = () => sync();
    const onMotionChange = (event: MediaQueryListEvent) => {
      reducedMotion = event.matches;
      if (reducedMotion) {
        sync(); // stops the loop
        draw(); // leave one static frame behind
      } else {
        sync();
      }
    };

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(canvas);

    let intersectionObserver: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined') {
      intersectionObserver = new IntersectionObserver(([entry]) => {
        intersecting = entry.isIntersecting;
        sync();
      });
      intersectionObserver.observe(canvas);
    } else {
      intersecting = true;
    }

    document.addEventListener('visibilitychange', onVisibilityChange);
    motionQuery.addEventListener('change', onMotionChange);
    resize(); // first frame (the only frame under reduced motion)
    sync();

    return () => {
      if (raf) cancelAnimationFrame(raf);
      resizeObserver.disconnect();
      intersectionObserver?.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      motionQuery.removeEventListener('change', onMotionChange);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      data-testid="galaxy-backdrop"
      className={className}
      style={{
        position: 'absolute',
        inset: 0,
        width: '100%',
        height: '100%',
        display: 'block',
        pointerEvents: 'none',
        imageRendering: 'pixelated',
        ...style,
        opacity: opacity ?? style?.opacity ?? 0.55,
      }}
    />
  );
}
