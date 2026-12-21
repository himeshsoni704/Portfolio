// ─────────────────────────────────────────────────────────────
// PhotoGalleryApp — curved-wall gallery for the Aero desktop.
//
// Adapted from Himesh's "Arc Studio Fade" study (code0 in
// Arc-Studio-Fade.html): the canvas strip-projection that bends
// each card onto a curved wall, drag / arrow-key travel along
// it, click-to-inspect detail view, "Step inside" large view,
// and the collections footer are all carried over from that
// piece. What changed: the 16 embedded concept designs and the
// figure are gone. The wall is tiled from PHOTOS
// (../data/photography); a slot with src: '' renders as a
// clearly marked "Your photo here" frame — no stock imagery,
// nothing passed off as Himesh's work. Fill a slot's src in
// data/photography.ts and the real photo appears on the wall,
// in the detail view, and in the large view.
//
// API: default-exported, prop-less component. Mount it inside
// an Aero window body; it fills its parent (h-full) and keeps
// its own dark "room" so it reads correctly on the light Aero
// chrome. All state is internal.
// ─────────────────────────────────────────────────────────────

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PHOTOS } from '../data/photography';
import type { Photo } from '../data/photography';

type Filter = 'all' | 'filled' | 'empty';

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'All frames' },
  { id: 'filled', label: 'With photos' },
  { id: 'empty', label: 'Empty slots' },
];

const TILE_W = 640;
const TILE_H = 400;

const pad = (n: number) => String(n).padStart(2, '0');
const mod = (n: number, m: number) => ((n % m) + m) % m;

// ── Tile painting ────────────────────────────────────────────
// Each photo (or empty slot) is painted once onto an offscreen
// canvas; the wall then projects slices of that canvas.


// Each empty slot gets its own tone, motif and layout so the wall
// reads as a designed set of reserved frames, not six copies of
// one placeholder. Still unmistakably empty: dashed border,
// "YOUR PHOTO HERE", no imagery passed off as Himesh's work.
const EMPTY_VARIANTS = [
  { name: 'OPEN FRAME', accent: '200,179,244', deep: '#191423', mid: '#100d18', motif: 'aperture' },
  { name: 'RESERVED', accent: '140,220,205', deep: '#0d1a18', mid: '#0a1214', motif: 'horizon' },
  { name: 'AWAITING LIGHT', accent: '244,205,140', deep: '#1d170c', mid: '#14100a', motif: 'sun' },
  { name: 'NEXT EXPOSURE', accent: '160,200,240', deep: '#0e1622', mid: '#0a1018', motif: 'peaks' },
  { name: 'HELD SPACE', accent: '240,170,190', deep: '#1e1118', mid: '#140c11', motif: 'grid' },
  { name: 'UNSHOT', accent: '180,225,165', deep: '#12200f', mid: '#0c150b', motif: 'diagonal' },
] as const;

function paintEmptyTile(ctx: CanvasRenderingContext2D, photo: Photo, index: number) {
  const v = EMPTY_VARIANTS[index % EMPTY_VARIANTS.length];
  const portrait = index % 3 === 1; // vary inner frame proportions
  const pano = index % 3 === 2;
  const fx = portrait ? TILE_W * 0.3 : 34;
  const fy = pano ? TILE_H * 0.24 : 30;
  const fw = TILE_W - fx * 2;
  const fh = TILE_H - fy * 2;

  const g = ctx.createLinearGradient(0, 0, TILE_W, TILE_H);
  g.addColorStop(0, v.deep);
  g.addColorStop(0.55, v.mid);
  g.addColorStop(1, '#0b0c0f');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, TILE_W, TILE_H);

  // motif linework inside the frame, tinted per slot
  ctx.save();
  ctx.beginPath(); ctx.rect(fx, fy, fw, fh); ctx.clip();
  ctx.strokeStyle = `rgba(${v.accent},0.62)`;
  ctx.lineWidth = 2;
  const cx = TILE_W / 2, cy = TILE_H / 2;
  if (v.motif === 'aperture') {
    for (let r = 34; r <= 130; r += 32) { ctx.beginPath(); ctx.arc(cx, cy - 18, r, 0, Math.PI * 2); ctx.stroke(); }
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.4;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 34, cy - 18 + Math.sin(a) * 34);
      ctx.lineTo(cx + Math.cos(a + 0.9) * 130, cy - 18 + Math.sin(a + 0.9) * 130);
      ctx.stroke();
    }
  } else if (v.motif === 'horizon') {
    for (let i = 0; i < 7; i++) {
      const y = fy + fh * (0.18 + i * 0.11);
      ctx.beginPath(); ctx.moveTo(fx + 18, y);
      ctx.bezierCurveTo(cx - 90, y - 26 - i * 4, cx + 90, y + 22, fx + fw - 18, y - 8);
      ctx.stroke();
    }
  } else if (v.motif === 'sun') {
    ctx.beginPath(); ctx.arc(cx, cy - 34, 52, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy - 34, 72, 0, Math.PI * 2); ctx.stroke();
    for (let i = 0; i < 5; i++) {
      const y = cy + 44 + i * 20;
      ctx.beginPath(); ctx.moveTo(fx + 40 + i * 26, y); ctx.lineTo(fx + fw - 40 - i * 26, y); ctx.stroke();
    }
  } else if (v.motif === 'peaks') {
    ctx.beginPath();
    ctx.moveTo(fx + 16, fy + fh - 30);
    ctx.lineTo(cx - 120, cy - 40); ctx.lineTo(cx - 40, cy + 34);
    ctx.lineTo(cx + 60, cy - 96); ctx.lineTo(cx + 150, cy + 20);
    ctx.lineTo(fx + fw - 16, fy + fh - 30);
    ctx.stroke();
    ctx.beginPath(); ctx.arc(fx + fw - 84, fy + 62, 24, 0, Math.PI * 2); ctx.stroke();
  } else if (v.motif === 'grid') {
    for (let x = fx + 44; x < fx + fw - 20; x += 44) { ctx.beginPath(); ctx.moveTo(x, fy + 16); ctx.lineTo(x, fy + fh - 16); ctx.stroke(); }
    for (let y = fy + 40; y < fy + fh - 12; y += 40) { ctx.beginPath(); ctx.moveTo(fx + 16, y); ctx.lineTo(fx + fw - 16, y); ctx.stroke(); }
    ctx.beginPath(); ctx.arc(cx, cy, 58, 0, Math.PI * 2); ctx.stroke();
  } else {
    for (let x = -TILE_H; x < TILE_W; x += 34) {
      ctx.beginPath(); ctx.moveTo(x, TILE_H); ctx.lineTo(x + TILE_H * 0.7, 0); ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(cx, cy - 10, 66, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.restore();

  // dashed frame + corner ticks in the slot's accent
  ctx.strokeStyle = `rgba(${v.accent},0.75)`;
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 8]);
  ctx.strokeRect(fx, fy, fw, fh);
  ctx.setLineDash([]);
  ctx.strokeStyle = 'rgba(247,246,241,0.9)';
  ctx.lineWidth = 3;
  const c = 30;
  const corners: [number, number, number, number][] = [
    [fx - 8, fy - 8, 1, 1], [fx + fw + 8, fy - 8, -1, 1],
    [fx - 8, fy + fh + 8, 1, -1], [fx + fw + 8, fy + fh + 8, -1, -1],
  ];
  for (const [x, y, sx, sy] of corners) {
    ctx.beginPath(); ctx.moveTo(x + sx * c, y); ctx.lineTo(x, y); ctx.lineTo(x, y + sy * c); ctx.stroke();
  }

  // slot number: position and size vary with the layout
  ctx.textAlign = portrait ? 'center' : index % 2 ? 'right' : 'left';
  const nx = portrait ? cx : index % 2 ? TILE_W - 52 : 52;
  ctx.font = `500 ${portrait ? 92 : 76}px Georgia, serif`;
  ctx.strokeStyle = `rgba(${v.accent},0.95)`;
  ctx.lineWidth = 1.5;
  ctx.strokeText(pad(index + 1), nx, fy + 82);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#f4f2ea';
  ctx.font = '600 24px Arial, sans-serif';
  ctx.fillText('Y O U R   P H O T O   H E R E', cx, TILE_H - 76);
  ctx.fillStyle = `rgba(${v.accent},0.95)`;
  ctx.font = '600 14px Arial, sans-serif';
  ctx.fillText(`${v.name} — SLOT ${pad(index + 1)} / ${pad(PHOTOS.length)}`, cx, TILE_H - 48);
}

function paintPhotoTile(ctx: CanvasRenderingContext2D, img: HTMLImageElement) {
  // cover-crop into the tile, keeping the photo's own framing centred
  const scale = Math.max(TILE_W / img.naturalWidth, TILE_H / img.naturalHeight);
  const w = img.naturalWidth * scale;
  const h = img.naturalHeight * scale;
  ctx.fillStyle = '#0b0c0f';
  ctx.fillRect(0, 0, TILE_W, TILE_H);
  ctx.drawImage(img, (TILE_W - w) / 2, (TILE_H - h) / 2, w, h);
}

// ── Empty frame (DOM version, for detail / large views) ─────

function EmptyFrame({ photo, index, large = false }: { photo: Photo; index: number; large?: boolean }) {
  const v = EMPTY_VARIANTS[index % EMPTY_VARIANTS.length];
  return (
    <div
      className={`pga-empty${large ? ' pga-empty-large' : ''}`}
      role="img"
      aria-label={photo.alt}
      style={{
        borderColor: `rgba(${v.accent},0.7)`,
        background: `repeating-linear-gradient(${45 + index * 30}deg, transparent 0 14px, rgba(${v.accent},0.07) 14px 15px), linear-gradient(135deg, ${v.deep}, #0b0c0f)`,
      }}
    >
      <span className="pga-empty-num" aria-hidden="true">{pad(index + 1)}</span>
      <span className="pga-empty-title">Your photo here</span>
      <span className="pga-empty-cap">{photo.caption}</span>
      <span className="pga-empty-sub">{v.name} — empty slot, awaiting a real frame</span>
    </div>
  );
}

// ── Component ────────────────────────────────────────────────

export default function PhotoGalleryApp() {
  const [filter, setFilter] = useState<Filter>('all');
  const [sel, setSel] = useState<number | null>(null); // index into PHOTOS
  const [large, setLarge] = useState(false);
  const [tilesReady, setTilesReady] = useState(0); // bump to redraw as photos load

  const roomRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const largeRef = useRef<HTMLDivElement>(null);
  const backRef = useRef<HTMLButtonElement>(null);

  // animation state lives in refs so the draw loop never re-renders React
  const offsetRef = useRef(0);
  const goalRef = useRef(0);
  const zoomRef = useRef(0);
  const rafRef = useRef(0);
  const dragRef = useRef<{ x: number; goal: number; moved: boolean } | null>(null);
  const hitsRef = useRef<{ poly: [number, number][]; id: number }[]>([]);
  const tilesRef = useRef<(HTMLCanvasElement | null)[]>([]);
  const reduceRef = useRef(
    typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );

  // indices into PHOTOS that the current collection shows
  const visible = useMemo(
    () =>
      PHOTOS.map((p, i) => i).filter((i) =>
        filter === 'all' ? true : filter === 'filled' ? !!PHOTOS[i].src : !PHOTOS[i].src,
      ),
    [filter],
  );
  const visibleRef = useRef(visible);
  visibleRef.current = visible;
  const selRef = useRef(sel);
  selRef.current = sel;

  // Paint tiles once; repaint a tile when its photo finishes loading.
  useEffect(() => {
    tilesRef.current = PHOTOS.map((photo, i) => {
      const tile = document.createElement('canvas');
      tile.width = TILE_W;
      tile.height = TILE_H;
      const ctx = tile.getContext('2d');
      if (!ctx) return tile;
      paintEmptyTile(ctx, photo, i);
      if (photo.src) {
        const img = new Image();
        img.onload = () => {
          paintPhotoTile(ctx, img);
          setTilesReady((n) => n + 1);
        };
        img.onerror = () => setTilesReady((n) => n + 1); // keep marked frame
        img.src = photo.src;
      }
      return tile;
    });
    setTilesReady((n) => n + 1);
  }, []);

  // ── Curved-wall projection (from Arc Studio Fade, code0) ──
  const draw = useCallback(() => {
    rafRef.current = 0;
    const room = roomRef.current;
    const cv = canvasRef.current;
    if (!room || !cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    const w = cv.width;
    const h = cv.height;
    if (!w || !h) return;

    const reduce = reduceRef.current;
    const aim = selRef.current === null ? 0 : 1;
    offsetRef.current += (goalRef.current - offsetRef.current) * (reduce ? 1 : 0.18);
    zoomRef.current += (aim - zoomRef.current) * (reduce ? 1 : 0.135);
    if (Math.abs(zoomRef.current - aim) < 0.001) zoomRef.current = aim;
    if (Math.abs(offsetRef.current - goalRef.current) < 0.001) offsetRef.current = goalRef.current;
    if (offsetRef.current !== goalRef.current || zoomRef.current !== aim) {
      if (!rafRef.current) rafRef.current = requestAnimationFrame(draw);
    }
    const offset = offsetRef.current;
    const zoom = zoomRef.current;

    // Project a point on the wall: s = column position, r = row.
    const point = (s: number, r: number): [number, number] => {
      const u = Math.tan(0.116 * s);
      const k = 1 - 0.009 * r * r;
      const x = 0.71 + 0.31 * u * k;
      const y = 0.342 + (0.044 + 0.046 * u * u) * r * (1 - 0.017 * r * r);
      const mobile = w < 1.45 * h;
      const scale = 1 + zoom * (mobile ? 1.9 : 3.35);
      return [
        (x - 0.71) * w * scale * (mobile ? 1.64 : 1) + w * (0.71 - 0.11 * zoom),
        (y - 0.342) * h * scale + h * (0.342 - 0.09 * zoom),
      ];
    };

    // Split each projected card into strips so its top and bottom
    // stay on the same curved wall (the heart of the original).
    const card = (img: HTMLCanvasElement, l: number, r: number, row: number, id: number) => {
      const a = point(l, row - 0.448);
      const b = point(r, row - 0.448);
      const d = point(l, row + 0.448);
      const e = point(r, row + 0.448);
      if (
        Math.max(b[0], e[0]) < 0 ||
        Math.min(a[0], d[0]) > w ||
        Math.max(d[1], e[1]) < 0 ||
        Math.min(a[1], b[1]) > h
      ) {
        return;
      }
      hitsRef.current.push({ poly: [a, b, e, d], id });
      ctx.save();
      ctx.resetTransform();
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
      ctx.lineTo(e[0], e[1]);
      ctx.lineTo(d[0], d[1]);
      ctx.closePath();
      ctx.clip();
      const n = Math.min(30, Math.max(1, Math.round((b[0] - a[0]) / 12)));
      for (let i = 0; i < n; i++) {
        const p = point(l + ((r - l) * i) / n, row - 0.448);
        const q = point(l + ((r - l) * (i + 1)) / n, row - 0.448);
        const v = point(l + ((r - l) * i) / n, row + 0.448);
        const z = point(l + ((r - l) * (i + 1)) / n, row + 0.448);
        const ax = (q[0] - p[0] + z[0] - v[0]) * 0.5;
        const ay = (q[1] - p[1] + z[1] - v[1]) * 0.5;
        const bx = (v[0] - p[0] + z[0] - q[0]) * 0.5;
        const by = (v[1] - p[1] + z[1] - q[1]) * 0.5;
        ctx.setTransform(ax + 1, ay, bx, by + 5, (p[0] + v[0] - bx) * 0.5, (p[1] + v[1] - by) * 0.5 - 2.5);
        ctx.drawImage(img, (img.width * i) / n, 0, img.width / n, img.height, 0, 0, 1, 1);
      }
      ctx.restore();
    };

    ctx.resetTransform();
    const bg = ctx.createRadialGradient(w * 0.62, h * 0.42, 0, w * 0.62, h * 0.42, Math.max(w, h) * 0.85);
    bg.addColorStop(0, '#101114');
    bg.addColorStop(1, '#050505');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    hitsRef.current = [];

    const list = visibleRef.current;
    if (list.length) {
      const base = Math.floor(offset);
      const frac = offset - base;
      for (let row = -3; row <= 3; row++) {
        for (let i = -11; i <= 9; i++) {
          const s = i + 0.54 - frac;
          if (s < -11.45 || s > 9) continue;
          const col = i + base + 10;
          // deterministic scatter so neighbours never repeat a frame
          const id = list[mod(col * 2 + row * 3 + Math.floor(col / 3), list.length)];
          const tile = tilesRef.current[id];
          if (tile) card(tile, s - 0.461, s + 0.461, row, id);
        }
      }
    }

    // warm floor glow where the figure stood in the original
    ctx.resetTransform();
    const gx = w * (0.71 - 0.11 * zoom);
    const gy = h * (0.46 + 0.54 * zoom);
    ctx.save();
    ctx.translate(gx, gy);
    ctx.scale(w * (0.175 + 0.58 * zoom), h * (0.06 + 0.32 * zoom));
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    glow.addColorStop(0, 'rgba(250,232,200,0.55)');
    glow.addColorStop(0.45, 'rgba(201,170,130,0.28)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();

    // vignette to seat the wall in the dark room
    const vg = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.75);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.55)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, w, h);
  }, []);

  const ask = useCallback(() => {
    if (!rafRef.current) rafRef.current = requestAnimationFrame(draw);
  }, [draw]);

  // size canvas to room (device-pixel aware), redraw on resize / tile load / state
  useEffect(() => {
    const room = roomRef.current;
    const cv = canvasRef.current;
    if (!room || !cv) return;
    const size = () => {
      if (!room.clientWidth) return;
      const d = Math.min(window.devicePixelRatio || 1, 2);
      cv.width = Math.round(room.clientWidth * d);
      cv.height = Math.round(room.clientHeight * d);
      ask();
    };
    const ro = new ResizeObserver(size);
    ro.observe(room);
    size();
    return () => ro.disconnect();
  }, [ask]);

  useEffect(() => {
    ask();
  }, [ask, sel, filter, tilesReady]);

  useEffect(
    () => () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    },
    [],
  );

  // ── Interactions ───────────────────────────────────────────

  const choose = useCallback((id: number | null) => {
    setSel(id);
    setLarge(false);
    if (id !== null) {
      // move focus into the detail view for keyboard users
      requestAnimationFrame(() => backRef.current?.focus({ preventScroll: true }));
    } else {
      roomRef.current?.focus({ preventScroll: true });
    }
  }, []);

  const nudge = useCallback(
    (dir: 1 | -1) => {
      const list = visibleRef.current;
      if (selRef.current === null) {
        goalRef.current += dir;
        ask();
        return;
      }
      if (!list.length) return;
      const at = list.indexOf(selRef.current);
      const next = list[mod((at < 0 ? 0 : at) + dir, list.length)];
      setSel(next); // keep large view open while stepping, as in the original
    },
    [ask],
  );

  const setCollection = (f: Filter) => {
    setFilter(f);
    goalRef.current = 0;
    setSel(null);
    setLarge(false);
  };

  const openLarge = () => {
    setLarge(true);
    // best-effort true fullscreen; the overlay already fills the room
    requestAnimationFrame(() => {
      const el = largeRef.current;
      if (el && document.fullscreenEnabled && !document.fullscreenElement) {
        el.requestFullscreen?.().catch(() => undefined);
      }
    });
  };

  const closeLarge = () => {
    setLarge(false);
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => undefined);
  };

  const hitAt = (clientX: number, clientY: number): number | null => {
    const cv = canvasRef.current;
    if (!cv) return null;
    const box = cv.getBoundingClientRect();
    const x = ((clientX - box.left) * cv.width) / box.width;
    const y = ((clientY - box.top) * cv.height) / box.height;
    // later hits were drawn on top — test in reverse
    for (let h = hitsRef.current.length - 1; h >= 0; h--) {
      const { poly, id } = hitsRef.current[h];
      let inside = false;
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const [xi, yi] = poly[i];
        const [xj, yj] = poly[j];
        if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
      }
      if (inside) return id;
    }
    return null;
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (sel !== null) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { x: e.clientX, goal: offsetRef.current, moved: false };
    goalRef.current = offsetRef.current;
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    const room = roomRef.current;
    if (!drag || !room) return;
    if (Math.abs(e.clientX - drag.x) > 6) drag.moved = true;
    goalRef.current = drag.goal + (drag.x - e.clientX) / Math.max(52, room.clientWidth * 0.095);
    ask();
  };

  const onPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    dragRef.current = null;
    if (!drag || drag.moved) return;
    const id = hitAt(e.clientX, e.clientY);
    if (id !== null) choose(id);
  };

  const onWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    if (sel !== null) return;
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY) || e.shiftKey) {
      goalRef.current += (e.deltaX || e.deltaY) * 0.006;
      ask();
    }
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      if (large) closeLarge();
      else if (sel !== null) choose(null);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      // don't steal arrows from the index list / buttons' own navigation
      if ((e.target as HTMLElement).tagName === 'BUTTON' && sel !== null && !large) return;
      e.preventDefault();
      nudge(e.key === 'ArrowRight' ? 1 : -1);
    } else if (e.key === 'Enter' && e.target === roomRef.current) {
      e.preventDefault();
      if (sel === null) {
        const box = roomRef.current?.getBoundingClientRect();
        const id = box ? hitAt(box.left + box.width * 0.62, box.top + box.height * 0.4) : null;
        choose(id ?? visible[0] ?? null);
      } else if (!large) {
        openLarge();
      }
    }
  };

  const photo = sel !== null ? PHOTOS[sel] : null;
  const selPos = sel !== null ? visible.indexOf(sel) : -1;

  return (
    <div className="pga" data-testid="app-photo-gallery">
      <style>{CSS}</style>

      <div
        ref={roomRef}
        className="pga-room"
        tabIndex={0}
        role="application"
        aria-label="Curved photo gallery. Drag or use the arrow keys to travel along the wall. Enter opens a frame, Escape goes back."
        onKeyDown={onKeyDown}
      >
        <canvas
          ref={canvasRef}
          className="pga-canvas"
          aria-hidden="true"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={() => (dragRef.current = null)}
          onWheel={onWheel}
        />

        {/* keyboard / screen-reader route to every frame on the wall */}
        <div className="pga-sr">
          {visible.map((i) => (
            <button key={i} type="button" onClick={() => choose(i)}>
              Open frame {pad(i + 1)}: {PHOTOS[i].caption}
            </button>
          ))}
        </div>

        {sel === null && (
          <div className="pga-intro" aria-hidden="true">
            <div>
              Every frame is a<br />
              window.
            </div>
            <small>
              {PHOTOS.length} slots. One curved gallery.
              <br />
              Drag, or use the arrow keys.
            </small>
          </div>
        )}

        {sel === null && visible.length === 0 && (
          <div className="pga-none">
            <p>No frames in this collection yet.</p>
            <small>
              {filter === 'filled'
                ? 'Every slot is still empty — add a photo in data/photography.ts and it will hang here.'
                : 'Nothing to show.'}
            </small>
          </div>
        )}

        {photo && sel !== null && (
          <div className="pga-detail">
            <button ref={backRef} type="button" className="pga-back" onClick={() => choose(null)}>
              ← Gallery
            </button>

            <nav className="pga-index" aria-label="Frames in this collection">
              {visible.map((i) => (
                <button
                  key={i}
                  type="button"
                  className={i === sel ? 'pga-active' : undefined}
                  aria-current={i === sel || undefined}
                  onClick={() => setSel(i)}
                >
                  {pad(i + 1)} — {PHOTOS[i].caption}
                </button>
              ))}
            </nav>

            <button
              type="button"
              className="pga-piece"
              aria-label={`Step inside frame ${pad(sel + 1)}: ${photo.caption}`}
              onClick={openLarge}
            >
              {photo.src ? <img src={photo.src} alt={photo.alt} /> : <EmptyFrame photo={photo} index={sel} />}
            </button>

            <div className="pga-about">
              <small>
                {pad(selPos + 1)} / {pad(visible.length)}
                {photo.src ? '' : ' · empty slot'}
              </small>
              <h2>{photo.caption}</h2>
              <span>{photo.src ? photo.alt : 'No photograph here yet.'}</span>
              <em>
                {photo.src
                  ? '“Shot by Himesh.”'
                  : '“Drop a file in public/photos and set its src in data/photography.ts.”'}
              </em>
              <button type="button" className="pga-enter" onClick={openLarge}>
                Step inside →
              </button>
            </div>
          </div>
        )}

        {photo && sel !== null && large && (
          <div ref={largeRef} className="pga-large" role="dialog" aria-label={`Frame ${pad(sel + 1)}: ${photo.caption}`}>
            <button type="button" className="pga-close" aria-label="Close large view" onClick={closeLarge} autoFocus>
              Close ×
            </button>
            {photo.src ? (
              <img src={photo.src} alt={photo.alt} />
            ) : (
              <div className="pga-large-empty">
                <EmptyFrame photo={photo} index={sel} large />
              </div>
            )}
            <p className="pga-large-cap">
              {pad(sel + 1)} — {photo.caption}
            </p>
          </div>
        )}

        <p className="pga-sr" role="status" aria-live="polite">
          {photo && sel !== null ? `Frame ${pad(sel + 1)} of ${PHOTOS.length}: ${photo.caption}` : ''}
        </p>
      </div>

      <div className="pga-foot">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            className={filter === f.id ? 'pga-chosen' : undefined}
            aria-pressed={filter === f.id}
            onClick={() => setCollection(f.id)}
          >
            {f.label}
          </button>
        ))}
        <span className="pga-hint">{sel === null ? 'Drag to explore' : '← → to step between frames'}</span>
        <button type="button" className="pga-step" aria-label="Previous" onClick={() => nudge(-1)}>
          ←
        </button>
        <button type="button" className="pga-step" aria-label="Next" onClick={() => nudge(1)}>
          →
        </button>
      </div>
    </div>
  );
}

// Scoped styles (pga- prefix) so the app needs no other file.
// Adapted from the Arc Studio Fade stylesheet: dark room,
// Georgia display type, lavender accent.
const CSS = `
.pga{height:100%;min-height:340px;display:flex;flex-direction:column;background:#0a0b0d;color:#f4f2ea;font-family:Arial,sans-serif}
.pga button{color:inherit;font:inherit;background:none;border:0;cursor:pointer;padding:0}
.pga button:focus-visible,.pga-room:focus-visible{outline:2px solid #c5aeff;outline-offset:2px}
.pga button:hover{color:#d4bbff}
.pga-room{position:relative;flex:1;min-height:0;margin:10px 10px 0;background:#050505;border:1px solid #303033;border-radius:clamp(14px,2.5vw,34px);overflow:hidden;isolation:isolate}
.pga-canvas{position:absolute;inset:0;display:block;width:100%;height:100%;touch-action:pan-y;cursor:grab}
.pga-canvas:active{cursor:grabbing}
.pga-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.pga-sr:focus-within{width:auto;height:auto;clip:auto;left:12px;bottom:12px;z-index:5;display:flex;flex-direction:column;gap:4px;background:rgba(10,10,11,.92);border:1px solid #3a3a40;border-radius:10px;padding:10px}
.pga-sr button{text-align:left;font-size:13px;color:#d8d8de}
.pga-intro{position:absolute;right:3%;top:54%;text-align:right;text-shadow:0 1px 6px #000;pointer-events:none}
.pga-intro div{font:normal clamp(21px,2.62vw,40px)/.98 Georgia,serif;letter-spacing:-.025em}
.pga-intro small{display:block;margin-top:1em;color:#bbb;font-size:clamp(10px,.84vw,14px);line-height:1.5}
.pga-none{position:absolute;inset:0;display:grid;place-content:center;text-align:center;gap:8px;padding:24px;pointer-events:none}
.pga-none p{font:normal clamp(20px,2.4vw,32px) Georgia,serif;margin:0}
.pga-none small{color:#a8a8ae;max-width:420px;line-height:1.55}
.pga-detail{position:absolute;inset:0;background:linear-gradient(90deg,rgba(0,0,0,.2),transparent 52%,rgba(0,0,0,.8) 94%);animation:pga-fade .55s ease-out}
.pga-back,.pga-close{position:absolute;top:4%;left:4%;border-radius:24px;background:rgba(10,10,11,.85)!important;padding:10px 16px!important;font-size:13px;z-index:2}
.pga-index{position:absolute;right:3%;top:4%;max-height:42%;overflow:auto;display:grid;scrollbar-width:thin;scrollbar-color:#777 transparent}
.pga-index button{text-align:left;color:#aaa;padding:3px 10px;font-size:clamp(11px,1vw,14px);white-space:nowrap}
.pga-index button.pga-active,.pga-index button:hover{color:#fff;text-decoration:underline}
.pga-piece{position:absolute;left:6%;top:8%;width:51%;aspect-ratio:1.6;border-radius:6px;overflow:hidden;box-shadow:0 14px 55px rgba(0,0,0,.6);transform:perspective(1400px) rotateY(10deg) rotateZ(-1deg);animation:pga-arrive .62s ease-out;padding:0!important}
.pga-piece img{width:100%;height:100%;object-fit:cover;display:block}
.pga-about{position:absolute;right:3%;bottom:9%;max-width:41%;text-align:right;text-shadow:0 1px 6px #000;font-size:clamp(11px,1.1vw,17px)}
.pga-about small{display:block;color:#bbb;font-size:clamp(10px,.84vw,14px);line-height:1.5}
.pga-about h2{font:normal clamp(26px,4.4vw,64px)/1.02 Georgia,serif;margin:.15em 0;letter-spacing:-.04em}
.pga-about span{color:#d8d8de}
.pga-about em{display:block;font:italic 1.15em Georgia,serif;margin:.5em 0 1.2em;color:#e8e4da}
.pga-enter{font-size:.95em;text-decoration:underline;text-underline-offset:4px}
.pga-large{position:absolute;inset:0;background:rgba(5,5,5,.93);display:grid;place-items:center;z-index:3;animation:pga-fade .4s ease-out}
.pga-large:fullscreen{background:#050505}
.pga-large img{max-width:88%;width:80%;max-height:82%;object-fit:contain}
.pga-large-empty{width:min(80%,880px);aspect-ratio:1.6}
.pga-large-cap{position:absolute;bottom:3.5%;left:0;right:0;text-align:center;color:#bbb;font-size:13px;margin:0}
.pga-empty{position:relative;width:100%;height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;background:repeating-linear-gradient(45deg,transparent 0 14px,rgba(190,198,210,.05) 14px 15px),linear-gradient(135deg,#1b1c21,#0b0c0f);border:2px dashed rgba(200,179,244,.55);border-radius:6px;box-sizing:border-box;padding:16px;text-align:center}
.pga-empty-num{font:500 clamp(40px,6vw,84px) Georgia,serif;color:transparent;-webkit-text-stroke:1px rgba(210,214,222,.75);line-height:1}
.pga-empty-title{font-weight:600;letter-spacing:.28em;text-transform:uppercase;font-size:clamp(11px,1.4vw,18px)}
.pga-empty-cap{color:#c9ccd4;font-size:13px}
.pga-empty-sub{color:#8b8f99;font-size:10px;letter-spacing:.24em;text-transform:uppercase}
.pga-foot{display:flex;align-items:center;gap:18px;padding:12px 16px;color:#888;font-size:13px;flex-wrap:wrap}
.pga-foot button{color:#96969e}
.pga-foot button.pga-chosen{color:#fff;text-decoration:underline;text-underline-offset:5px}
.pga-hint{margin-left:auto}
.pga-foot .pga-step{font-size:20px;color:#fff;padding:4px 8px}
@keyframes pga-fade{from{opacity:0}}
@keyframes pga-arrive{from{opacity:0;transform:scale(.3) translateX(90%)}}
@media(max-width:700px){
 .pga-room{margin:8px 8px 0;border-radius:18px}
 .pga-intro{top:62%;right:6%}
 .pga-intro div{font-size:6.4vw}
 .pga-piece{left:6%;width:86%;top:11%}
 .pga-index{top:auto;bottom:34%;right:4%;left:4%;max-height:none;display:flex;overflow-x:auto;padding-bottom:4px}
 .pga-index button{font-size:12px}
 .pga-about{max-width:86%;bottom:5%;right:6%;font-size:12px}
 .pga-about h2{font-size:7.6vw}
 .pga-about small{display:none}
 .pga-about em{margin:.3em 0 .8em}
 .pga-back{top:2%;left:3%}
 .pga-large img{width:100%;max-width:100%}
 .pga-large-empty{width:94%}
 .pga-foot{gap:12px}
 .pga-hint{display:none}
}
@media(prefers-reduced-motion:reduce){
 .pga-detail,.pga-piece,.pga-large{animation:none}
}
`;
