import { useEffect, useRef } from 'react';
import { auroraSky } from '../lib/aurora';

// Animated aurora, drawn small and stretched by CSS so it stays cheap.
// `night` fades to a darker sky. Reduced motion gets a still frame.
const W = 240;
const H = 135;

export default function AuroraWallpaper({ night = false }: { night?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const nightRef = useRef(night);
  const redraw = useRef<() => void>(() => {});
  nightRef.current = night;

  useEffect(() => {
    const ctx = ref.current?.getContext('2d');
    if (!ctx) return;
    const frame = ctx.createImageData(W, H);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let mix = nightRef.current ? 1 : 0;
    const draw = (t: number) => {
      const d = frame.data;
      for (let j = 0, p = 0; j < H; j++) {
        for (let i = 0; i < W; i++, p += 4) {
          const [r, g, b] = auroraSky(i / (W - 1), j / (H - 1), t);
          d[p] = r + (r * 0.16 - r) * mix;
          d[p + 1] = g + (g * 0.27 - g) * mix;
          d[p + 2] = b + (b * 0.42 + 14 - b) * mix;
          d[p + 3] = 255;
        }
      }
      ctx.putImageData(frame, 0, 0);
    };
    if (reduced) {
      redraw.current = () => {
        mix = nightRef.current ? 1 : 0;
        draw(0);
      };
      redraw.current();
      return;
    }
    draw(0);
    let raf = 0;
    let last = 0;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (now - last < 50) return; // about 20 frames a second
      last = now;
      mix += ((nightRef.current ? 1 : 0) - mix) * 0.14;
      draw(now / 1000);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => redraw.current(), [night]);

  return (
    <canvas
      ref={ref}
      width={W}
      height={H}
      aria-hidden="true"
      data-testid="wallpaper"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  );
}
