import { useEffect, useRef, useState } from 'react';

// ─────────────────────────────────────────────────────────────
// SCROLL ROCKY — editorial v2, sprite edition (replaces the
// old bottom-edge 3D walker, which crossed the text).
// Rocky lives in a narrow lane at the right edge only: he
// travels vertically with scroll progress along a hairline
// track, stepping with a real 8-frame gait cycle rendered
// from the rigged model (scripts/rig_rocky.py) — frame phase
// advances by scroll DISTANCE, not time, so feet match the
// page. Flips with direction, waves when you stop. Hidden in hero
// (glass Rocky lives there), hidden over Photography,
// hidden under 900px, hidden for reduced motion.
// ─────────────────────────────────────────────────────────────

const SIZE = 88; // px — small enough to never cover copy

export default function ScrollRocky3D() {
  const laneRef = useRef<HTMLDivElement>(null);
  const ballRef = useRef<HTMLDivElement>(null);
  const gaitRefs = useRef<(HTMLImageElement | null)[]>([]);
  const waveRef = useRef<HTMLImageElement>(null);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    const wide = window.matchMedia('(min-width: 900px)');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setEnabled(wide.matches && !reduced.matches);
    update();
    wide.addEventListener('change', update);
    reduced.addEventListener('change', update);
    return () => {
      wide.removeEventListener('change', update);
      reduced.removeEventListener('change', update);
    };
  }, []);

  useEffect(() => {
    if (!enabled) return;
    const lane = laneRef.current;
    const ball = ballRef.current;
    if (!lane || !ball) return;

    let raf = 0;
    let lastY = window.scrollY;
    let lastScrollAt = performance.now();
    let facing = 1; // 1 = scrolling down, -1 = up
    let shown = 0; // eased visibility 0..1
    let phase = 0; // gait cycle 0..1, advanced by scroll distance
    let photoVisible = false;
    let photoObserved: Element | null = null;

    const io = new IntersectionObserver(
      ([e]) => { photoVisible = e.isIntersecting; },
      { threshold: 0.12 }
    );

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (document.hidden) return;

      // #photography may mount after us — pick it up when it appears
      if (!photoObserved) {
        const el = document.getElementById('photography');
        if (el) { photoObserved = el; io.observe(el); }
      }

      const y = window.scrollY;
      const dy = y - lastY;
      if (Math.abs(dy) > 0.5) {
        lastScrollAt = now;
        facing = dy > 0 ? 1 : -1;
        phase = (phase + Math.abs(dy) / 640) % 1; // one cycle per 640px scrolled
      }
      lastY = y;

      const hero = document.querySelector('[data-testid="hero"]') as HTMLElement | null;
      const heroH = hero ? hero.offsetHeight : window.innerHeight;
      const wantShown = y > heroH * 0.8 && !photoVisible ? 1 : 0;
      shown += (wantShown - shown) * 0.09;
      if (Math.abs(wantShown - shown) < 0.01) shown = wantShown;

      const doc = document.documentElement;
      const max = Math.max(1, doc.scrollHeight - window.innerHeight);
      const progress = Math.min(1, Math.max(0, y / max));
      const travel = Math.max(0, lane.clientHeight - SIZE);

      const scrolling = now - lastScrollAt < 160;
      const idleFor = now - lastScrollAt;
      const waving = idleFor > 900; // settled → wave
      // bob locked to gait phase (two bobs per cycle), idle breathing otherwise
      const bob = scrolling ? Math.abs(Math.sin(phase * Math.PI * 2)) * 3 : Math.sin(now / 900) * 1.5;
      const rock = scrolling ? Math.sin(phase * Math.PI * 2) * 4 : 0;

      lane.style.opacity = shown.toFixed(3);
      lane.style.visibility = shown <= 0.01 ? 'hidden' : 'visible';
      ball.style.transform =
        `translate3d(0, ${(progress * travel - bob).toFixed(1)}px, 0) ` +
        `scaleX(${facing}) rotate(${rock.toFixed(1)}deg)`;
      if (waveRef.current) waveRef.current.style.opacity = waving ? '1' : '0';
      // crossfade adjacent gait frames by phase for smooth stepping
      const fp = phase * 8, f0 = Math.floor(fp) % 8, f1 = (f0 + 1) % 8, fr = fp - Math.floor(fp);
      gaitRefs.current.forEach((img, i) => {
        if (!img) return;
        img.style.opacity = waving ? '0' : String(i === f0 ? 1 - fr : i === f1 ? fr : 0);
      });
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); io.disconnect(); };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div
      ref={laneRef}
      data-testid="scroll-rocky"
      aria-hidden="true"
      className="pointer-events-none fixed right-2 z-[130] hidden min-[900px]:block"
      style={{
        top: '13vh',
        bottom: '15vh', // ends clear of the chatbot corner
        width: SIZE,
        opacity: 0,
        visibility: 'hidden',
      }}
    >
      {/* hairline track down the middle of the lane */}
      <div
        className="absolute left-1/2 top-0 h-full w-px -translate-x-1/2"
        style={{ background: 'var(--steel, #35383D)', opacity: 0.45 }}
      />
      <div
        ref={ballRef}
        className="absolute left-0 top-0"
        style={{ width: SIZE, height: SIZE, willChange: 'transform' }}
      >
        {[0,1,2,3,4,5,6,7].map((i) => (
          <img
            key={i}
            ref={(el) => { gaitRefs.current[i] = el; }}
            src={`/rocky/rocky-gait${i}.webp`}
            alt=""
            draggable={false}
            className="absolute inset-0 h-full w-full object-contain"
            style={{ opacity: i === 0 ? 1 : 0, filter: 'drop-shadow(0 6px 14px rgba(0,0,0,0.45))' }}
          />
        ))}
        <img
          ref={waveRef}
          src="/rocky/rocky-wave.webp"
          alt=""
          draggable={false}
          className="absolute inset-0 h-full w-full object-contain transition-opacity duration-300"
          style={{ opacity: 0, filter: 'drop-shadow(0 6px 14px rgba(0,0,0,0.45))' }}
        />
      </div>
    </div>
  );
}
