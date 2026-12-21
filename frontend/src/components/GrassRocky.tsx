import { useEffect, useRef, useState } from 'react';
import RockyCharacter from './RockyCharacter';

// ─────────────────────────────────────────────────────────────
// GLASS ROCKY — the reel, with Rocky instead of the hand.
// A large Rocky walks BEHIND the hero's frosted glass,
// following your cursor with a laggy amble, blurred and
// dimmed by the pane. Press anywhere in the hero and he
// presses against the glass: sharpens, grows, waves — and
// dragging scrolls the page. Release and he sinks back
// behind the frost. Typing stays above, contrast-flipping
// where he passes behind it (mix-blend-difference in Hero).
// ─────────────────────────────────────────────────────────────

export default function GrassRocky() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [pressed, setPressed] = useState(false);
  const pressedRef = useRef(false);
  pressedRef.current = pressed;

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const parent = wrap.parentElement!;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fine = window.matchMedia('(pointer: fine)').matches;

    // start right-of-centre, low — like he's already in the room
    let tx = 0.68, ty = 0.62;
    let x = tx, y = ty;
    let facing = 1;
    let raf = 0;
    let dragY: number | null = null;
    let lastScrollDrag = 0;

    const onMove = (e: PointerEvent) => {
      const r = parent.getBoundingClientRect();
      if (dragY !== null) {
        const dy = e.clientY - dragY;
        dragY = e.clientY;
        lastScrollDrag = dy;
        window.scrollBy(0, -dy * 1.6);
      }
      tx = Math.min(0.94, Math.max(0.06, (e.clientX - r.left) / r.width));
      ty = Math.min(0.9, Math.max(0.14, (e.clientY - r.top) / r.height));
    };
    const onDown = (e: PointerEvent) => {
      const t = e.target as HTMLElement;
      if (!t.closest('[data-testid="hero"]') || t.closest('a,button,input,[data-no-drag]')) return;
      if (!fine) return;
      dragY = e.clientY;
      setPressed(true);
    };
    const onUp = () => {
      dragY = null;
      setPressed(false);
    };
    // touch: tap in hero = he comes to the glass briefly
    let tapTimer: ReturnType<typeof setTimeout>;
    const onTouch = (e: PointerEvent) => {
      if (e.pointerType !== 'touch') return;
      const t = e.target as HTMLElement;
      if (!t.closest('[data-testid="hero"]') || t.closest('a,button,input')) return;
      const r = parent.getBoundingClientRect();
      tx = Math.min(0.94, Math.max(0.06, (e.clientX - r.left) / r.width));
      ty = Math.min(0.9, Math.max(0.14, (e.clientY - r.top) / r.height));
      setPressed(true);
      clearTimeout(tapTimer);
      tapTimer = setTimeout(() => setPressed(false), 2600);
    };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('pointerdown', onTouch);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);

    const tick = () => {
      raf = requestAnimationFrame(tick);
      if (document.hidden) return;
      const ease = reduced ? 1 : pressedRef.current ? 0.09 : 0.045;
      const px = x;
      x += (tx - x) * ease;
      y += (ty - y) * ease;
      const vx = x - px;
      if (Math.abs(tx - x) > 0.04) facing += ((tx > x ? 1 : -1) - facing) * 0.06;
      const fx = facing >= 0 ? Math.max(0.55, facing) : Math.min(-0.55, facing);
      const lean = Math.max(-6, Math.min(6, vx * 900));
      wrap.style.left = `${x * 100}%`;
      wrap.style.top = `${y * 100}%`;
      wrap.style.transform = `translate(-50%,-50%) scaleX(${fx.toFixed(3)}) rotate(${lean.toFixed(2)}deg)`;
      void lastScrollDrag;
      if (reduced) cancelAnimationFrame(raf);
    };
    tick();
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(tapTimer);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerdown', onTouch);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, []);

  return (
    <div
      ref={wrapRef}
      data-testid="grass-rocky"
      data-forward={pressed}
      aria-hidden="true"
      className="pointer-events-none absolute z-[1] w-[300px] sm:w-[420px] lg:w-[500px]"
      style={{ left: '68%', top: '62%', willChange: 'left, top, transform' }}
    >
      <div
        style={{
          transform: pressed ? 'scale(1.12)' : 'scale(1)',
          transition: 'transform 700ms cubic-bezier(0.22,1,0.36,1), filter 700ms ease, opacity 700ms ease',
          filter: pressed
            ? 'blur(0px) brightness(1.08) saturate(1.12) drop-shadow(0 30px 44px rgba(0,0,0,0.55))'
            : 'blur(7px) brightness(0.82) saturate(0.9)',
          opacity: pressed ? 1 : 0.88,
        }}
      >
        <RockyCharacter
          className="block w-full"
          variant="plain"
          mode={pressed ? 'wave' : 'walk'}
          waving={pressed}
          interactive={false}
        />
      </div>
    </div>
  );
}
