import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import GalaxyBackdrop from '../components/GalaxyBackdrop';
import { CV_REQUEST, SITE } from '../lib/site';

// ─────────────────────────────────────────────────────────────
// HERO — editorial v2, Nebbia Atelier glass effect adapted to
// the dark editorial hero. Three layers, as in the reference:
//   1. content (obsidian background, proof strip)
//   2. Rocky — rigged-gait sprites, dark silhouette treatment,
//      trailing the cursor with 0.08 lerp lag
//   3. frosted glass — backdrop-filter blur + a radial mask
//      that clears a 170px circle at the cursor
// Headline/nav/proof sit ABOVE the glass (unlike the white
// Nebbia original) so type stays readable; the glass blurs
// Rocky and the background, not the words.
// Speed adds blur: fast movement smears him, slowing down
// lets the silhouette resolve. Press and hold: glass blur
// drops to ~1px, Rocky sharpens and waves. Release and the
// frost returns gradually. Drag vertically to scroll; native
// scroll (wheel / touch pan) is never blocked.
// Headline is mix-blend-difference so it flips contrast
// where his body passes behind the letters.
// backdrop-filter is expensive: the glass layer is confined
// to the hero viewport and hidden entirely when the hero is
// offscreen. Palette/fonts from CSS vars in index.css.
// ─────────────────────────────────────────────────────────────

const NAV = [
  { label: 'Now', href: '#now' },
  { label: 'Work', href: '#work' },
  { label: 'Research', href: '#research' },
  { label: 'Photography', href: '#photography' },
  { label: 'Contact', href: '#contact' },
];

export default function Hero() {
  const reduced = useReducedMotion();
  const sectionRef = useRef<HTMLElement>(null);
  const rockyRef = useRef<HTMLDivElement>(null);
  const idleRef = useRef<HTMLImageElement>(null);
  const gaitRefs = useRef<(HTMLImageElement | null)[]>([]);
  const waveRef = useRef<HTMLImageElement>(null);
  const frostRef = useRef<HTMLDivElement>(null);
  const glassRef = useRef<HTMLDivElement>(null);
  const nameRef = useRef<HTMLDivElement>(null);
  // cursor position in section px — centre of the mask's clear circle
  const cursorRef = useRef<{ x: number; y: number } | null>(null);

  // pinned = toggled reveal (keyboard / reduced-motion / click)
  const [pinned, setPinned] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 639px)');
    const sync = () => setIsMobile(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);
  // Name block scrolls UP faster than the page as the clear
  // screen comes (same prog range the xenonite ball uses to
  // slide sideways: prog .04–.45 of 0.92 viewport heights),
  // vacating the centre-right for him. Extra translate only;
  // normal document scroll still carries it away after.
  useEffect(() => {
    if (reduced) return;
    let raf = 0;
    const apply = () => {
      raf = 0;
      const el = nameRef.current;
      if (!el) return;
      const prog = Math.min(1, Math.max(0, window.scrollY / Math.max(1, window.innerHeight * 0.92)));
      const t = Math.min(1, Math.max(0, (prog - 0.04) / 0.41));
      const e = t * t * (3 - 2 * t);
      el.style.transform = `translate3d(0, ${(-e * Math.min(230, window.innerHeight * 0.25)).toFixed(1)}px, 0)`;
      el.dataset.nameLift = e.toFixed(3);
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(apply); };
    apply();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [reduced]);

  const heldRef = useRef(false);
  const targetRef = useRef<{ x: number; y: number } | null>(null);
  const pinnedRef = useRef(false);
  pinnedRef.current = pinned;

  useEffect(() => {
    const section = sectionRef.current;
    const rocky = rockyRef.current;
    if (!section || !rocky) return;

    // sprite centre, in section px; starts right-of-centre
    const rect0 = section.getBoundingClientRect();
    const pos = { x: rect0.width * 0.7, y: rect0.height * 0.44 };
    if (!targetRef.current) targetRef.current = { ...pos };
    if (!cursorRef.current) cursorRef.current = { ...pos };
    let reveal = 0;
    let lastGlassKey = '';
    let phase = 0; // gait cycle, advanced by distance travelled
    let speed = 0; // smoothed px/s
    let raf = 0;
    let last = performance.now();
    let visible = true;

    const io = new IntersectionObserver(
      ([e]) => {
        visible = e.isIntersecting;
        // backdrop-filter costs even when static — drop the glass
        // layer entirely while the hero is offscreen
        if (glassRef.current) glassRef.current.style.visibility = visible ? 'visible' : 'hidden';
      },
      { threshold: 0.02 }
    );
    io.observe(section);

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (!visible || document.hidden) return;

      if (!reduced && targetRef.current) {
        // Nebbia lerp: pos += (target - pos) * 0.08 per frame at
        // 60fps, expressed frame-rate independently
        const k = 1 - Math.exp(-dt * 5.0);
        const px = pos.x, py = pos.y;
        pos.x += (targetRef.current.x - pos.x) * k;
        pos.y += (targetRef.current.y - pos.y) * k;
        const dist = Math.hypot(pos.x - px, pos.y - py);
        phase = (phase + dist / 460) % 1; // one gait cycle per 460px travelled
        speed += ((dt > 0 ? dist / dt : 0) - speed) * 0.12;
      }

      const want = heldRef.current || pinnedRef.current ? 1 : 0;
      // frost clears fairly fast, returns gradually
      const rate = want > reveal ? 3.4 : 1.15;
      reveal += (want - reveal) * (1 - Math.exp(-dt * rate));
      if (Math.abs(want - reveal) < 0.001) reveal = want;

      // Speed-based blur (Nebbia): fast movement smears him,
      // slowing down lets the silhouette resolve. The glass layer
      // adds its own blur on top, so Rocky's own blur stays modest.
      // Sprite Rocky was replaced by the xenonite ball; this div is
      // empty, so per-frame transform/filter writes on it were pure
      // compositor cost. Only the glass below is driven now.
      // Frosted glass layer: blur 14px at rest, ~1px pressed,
      // radial mask clears a circle at the cursor. Reduced motion:
      // no frost unless pinned reveal is off — keep it static/clear.
      if (glassRef.current) {
        const g = glassRef.current;
        const c = cursorRef.current ?? pos;
        // backdrop-filter + mask over the full hero is the priciest
        // layer on the page. Rewrite only when the quantised state
        // changed — idle cursor = zero style writes, zero repaint.
        const key = `${reveal.toFixed(2)}|${Math.round(c.x / 3)}|${Math.round(c.y / 3)}`;
        if (key !== lastGlassKey) {
          lastGlassKey = key;
          const glassBlur = reduced ? (1 - reveal) * 4 : (1 - reveal) * 6.5;
          const bf = `blur(${glassBlur.toFixed(1)}px) saturate(${(0.9 + reveal * 0.1).toFixed(2)})`;
          g.style.backdropFilter = bf;
          (g.style as CSSStyleDeclaration & { webkitBackdropFilter: string }).webkitBackdropFilter = bf;
          g.style.background = `rgba(232,235,237,${((1 - reveal) * 0.035).toFixed(3)})`;
          const mask =
            `radial-gradient(circle ${170 + reveal * 260}px at ${c.x.toFixed(0)}px ${c.y.toFixed(0)}px, ` +
            `transparent 0%, black ${65 + reveal * 35}%)`;
          g.style.maskImage = mask;
          (g.style as CSSStyleDeclaration & { webkitMaskImage: string }).webkitMaskImage = mask;
          if (frostRef.current) frostRef.current.style.opacity = (1 - reveal * 0.88).toFixed(3);
        }
      }
      // stepping while travelling, idle when settled, wave on reveal
      const moving = Math.min(1, Math.max(0, (speed - 24) / 140)) * (1 - reveal);
      const fp = phase * 8, f0 = Math.floor(fp) % 8, f1 = (f0 + 1) % 8, fr = fp - Math.floor(fp);
      gaitRefs.current.forEach((img, i) => {
        if (!img) return;
        img.style.opacity = (moving * (i === f0 ? 1 - fr : i === f1 ? fr : 0)).toFixed(3);
      });
      if (waveRef.current) waveRef.current.style.opacity = reveal.toFixed(3);
      if (idleRef.current) idleRef.current.style.opacity = ((1 - reveal * 0.92) * (1 - moving)).toFixed(3);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); io.disconnect(); };
  }, [reduced]);

  // ── pointer: follow / hold-to-reveal / drag-to-scroll ──────
  const dragRef = useRef<{ id: number; lastY: number; moved: number } | null>(null);

  const localPoint = (e: React.PointerEvent) => {
    const r = sectionRef.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top, w: r.width, h: r.height };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const p = localPoint(e);
    cursorRef.current = { x: p.x, y: p.y }; // mask clear-circle follows cursor
    if (reduced) return;
    // keep him mostly inside the pane
    targetRef.current = {
      x: Math.min(Math.max(p.x, p.w * 0.12), p.w * 0.92),
      y: Math.min(Math.max(p.y, p.h * 0.16), p.h * 0.86),
    };
    const drag = dragRef.current;
    if (drag && drag.id === e.pointerId && e.pointerType === 'mouse') {
      const dy = e.clientY - drag.lastY;
      drag.lastY = e.clientY;
      drag.moved += Math.abs(dy);
      if (drag.moved > 6) window.scrollBy(0, -dy); // drag up = scroll down
    }
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('a,button')) return;
    heldRef.current = true;
    dragRef.current = { id: e.pointerId, lastY: e.clientY, moved: 0 };
    const p = localPoint(e);
    cursorRef.current = { x: p.x, y: p.y };
    if (!reduced) targetRef.current = { x: p.x, y: p.y };
  };
  const endHold = (e: React.PointerEvent) => {
    if (dragRef.current?.id === e.pointerId) dragRef.current = null;
    heldRef.current = false;
  };

  const rise = (delay: number) => ({
    initial: reduced ? false : { opacity: 0, y: 34 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: 0.9, delay, ease: [0.22, 1, 0.36, 1] as const },
  });

  return (
    <section
      ref={sectionRef}
      id="top"
      data-testid="hero"
      onPointerMove={onPointerMove}
      onPointerDown={onPointerDown}
      onPointerUp={endHold}
      onPointerCancel={endHold}
      onPointerLeave={endHold}
      className="relative min-h-[100svh] select-none overflow-hidden"
      style={{
        background:
          'radial-gradient(900px 560px at 76% 34%, rgba(184,212,229,0.07), transparent 62%),' +
          'linear-gradient(180deg, var(--obsidian, #0B0C0E) 0%, var(--graphite, #151719) 130%)',
        color: 'var(--frost, #E8EBED)',
        // native vertical scroll always wins on touch; hold still registers
        touchAction: 'pan-y',
        cursor: 'grab',
      }}
    >
      {/* Galaxy behind glass (Arc Studio Fade pixel galaxy) */}
      <GalaxyBackdrop opacity={isMobile ? 0.68 : 0.52} style={{ zIndex: 0 }} />
      {/* Rocky behind the glass */}
      <div
        ref={rockyRef}
        aria-hidden="true"
        className="pointer-events-none absolute left-0 top-0 z-[1]"
        style={{
          width: 'min(62vmin, 600px)',
          height: 'min(62vmin, 600px)',
        }}
      >
        {/* sprite Rocky replaced by the xenonite ball (XenoniteRocky, fixed layer) */}
      </div>

      {/* Layer 3 — frosted glass (Nebbia): backdrop blur over Rocky
          + background, radial mask clears a 170px circle at the
          cursor. Blur/mask/background are driven per-frame above.
          Confined to the hero; hidden when offscreen. */}
      <div
        ref={glassRef}
        aria-hidden="true"
        data-testid="hero-glass"
        className="pointer-events-none absolute inset-0 z-[2]"
        style={{
          backdropFilter: 'blur(6.5px) saturate(0.95)',
          WebkitBackdropFilter: 'blur(6.5px) saturate(0.95)',
          background: 'rgba(232,235,237,0.035)',
          maskImage:
            'radial-gradient(circle 170px at 70% 44%, transparent 0%, black 65%)',
          WebkitMaskImage:
            'radial-gradient(circle 170px at 70% 44%, transparent 0%, black 65%)',
        }}
      />

      {/* frosted pane sheen (fades as he is revealed) */}
      <div
        ref={frostRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[2]"
        style={{
          background:
            'linear-gradient(155deg, rgba(232,235,237,0.05), rgba(232,235,237,0.012) 48%, rgba(184,212,229,0.035) 100%)',
        }}
      />
      {/* vignette so type stays readable over him */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[2]"
        style={{
          background:
            'linear-gradient(90deg, rgba(11,12,14,0.55) 0%, transparent 55%),' +
            'linear-gradient(0deg, rgba(11,12,14,0.6) 0%, transparent 34%)',
        }}
      />
      {/* grain */}
      <div
        aria-hidden="true"
        className="grain pointer-events-none absolute inset-0 z-[3] opacity-60 mix-blend-overlay"
        style={{
          position: 'absolute', // .grain sets relative — keep the overlay pinned
          backgroundImage:
            'url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%27140%27 height=%27140%27%3E%3Cfilter id=%27n%27%3E%3CfeTurbulence type=%27fractalNoise%27 baseFrequency=%270.9%27 numOctaves=%272%27/%3E%3CfeColorMatrix type=%27saturate%27 values=%270%27/%3E%3C/filter%3E%3Crect width=%27140%27 height=%27140%27 filter=%27url(%23n)%27 opacity=%270.14%27/%3E%3C/svg%3E")',
        }}
      />

      {/* top corner labels + nav */}
      <header className="absolute inset-x-0 top-0 z-20 flex items-start justify-between px-6 pt-6 sm:px-10">
        <a
          href="#top"
          aria-label="Himesh Soni — home"
          className="font-grotesk text-lg font-medium tracking-tight"
          style={{ color: 'var(--frost, #E8EBED)' }}
        >
          HS.
        </a>
        <nav aria-label="Primary">
          <ul className="font-mono2 flex gap-3 text-[9px] uppercase tracking-[0.14em] sm:gap-8 sm:text-[11px] sm:tracking-[0.28em]">
            {NAV.map((n) => (
              <li key={n.href}>
                <a
                  href={n.href}
                  className="pb-1 transition-colors hover:text-[var(--ice,#B8D4E5)]"
                  style={{ color: 'var(--silver, #A2A7AD)' }}
                >
                  {n.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </header>

      {/* headline block — parallaxes up as the glass clears */}
      <div
        ref={nameRef}
        data-testid="hero-name"
        className="relative z-10 flex min-h-[100svh] flex-col justify-center px-6 pb-32 pt-28 sm:px-10"
        style={{ willChange: 'transform' }}
      >
        <motion.h1
          {...rise(0.05)}
          className="font-grotesk relative z-10 whitespace-nowrap font-medium uppercase leading-[0.9] tracking-[-0.015em] mix-blend-difference"
          style={{ fontSize: 'clamp(3.1rem, 12.2vw, 11.5rem)', color: 'var(--frost, #E8EBED)' }}
        >
          Himesh Soni
        </motion.h1>

        <motion.p
          {...rise(0.18)}
          className="font-instrument relative z-10 mt-5 italic leading-[1.08]"
          style={{
            fontSize: 'clamp(1.65rem, 3.6vw, 3rem)',
            color: 'var(--ice, #B8D4E5)',
            textShadow: '0 1px 18px rgba(11,12,14,0.75)',
          }}
        >
          I like figuring out how things work.
        </motion.p>

        <motion.div {...rise(0.3)} className="relative z-10 mt-12 max-w-xl">
          <p className="font-grotesk mb-4 text-[15px] font-medium text-[var(--ice,#B8D4E5)]">
            Computer Science Undergraduate | AI/ML | Computer Vision | Quantum Computing
          </p>
          <p
            className="font-mono2 text-[10px] uppercase leading-[1.9] tracking-[0.24em] sm:text-[11px]"
            style={{ color: 'var(--silver, #A2A7AD)', textShadow: '0 1px 12px rgba(11,12,14,0.8)' }}
          >
            Third-year B.Tech Computer Science
            <br />
            BITS Pilani Dubai · 9.69/10 CGPA
          </p>
          <p
            className="mt-5 text-[15px] leading-relaxed"
            style={{ color: 'var(--frost, #E8EBED)', opacity: 0.82, textShadow: '0 1px 12px rgba(11,12,14,0.85)' }}
          >
            Working on ML-based eavesdropping detection for quantum key distribution.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            {[
              { label: 'Research & projects ↓', href: '#now', external: false },
              { label: SITE.cv ? 'Download CV ↓' : 'Request CV ↗', href: SITE.cv || CV_REQUEST, external: false },
              { label: 'GitHub ↗', href: 'https://github.com/himeshsoni704', external: true },
              { label: 'Contact ↓', href: '#contact', external: false },
              // No CV file exists in the repo yet — email instead (see report).
              { label: 'Explore my desktop →', href: '#desktop', external: false },
            ].map((l) => (
              <a
                key={l.label}
                href={l.href}
                {...(l.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                className="font-mono2 border px-5 py-2.5 text-[11px] uppercase tracking-[0.24em] transition-colors hover:bg-[var(--frost,#E8EBED)] hover:text-[var(--obsidian,#0B0C0E)]"
                style={{ borderColor: 'var(--steel, #35383D)', color: 'var(--frost, #E8EBED)' }}
              >
                {l.label}
              </a>
            ))}
          </div>
        </motion.div>
      </div>

      {/* bottom corner labels */}
      <div className="absolute inset-x-0 bottom-0 z-20 flex items-end justify-between px-6 pb-6 sm:px-10">
        <span
          className="font-mono2 text-[10px] uppercase tracking-[0.28em]"
          style={{ color: 'var(--silver, #A2A7AD)' }}
        >
          Dubai, UAE
        </span>

        <button
          type="button"
          aria-pressed={pinned}
          onClick={() => setPinned((p) => !p)}
          className="font-mono2 absolute bottom-[4.75rem] left-1/2 -translate-x-1/2 whitespace-nowrap border px-4 py-2 sm:bottom-6 text-[10px] uppercase tracking-[0.28em] transition-colors hover:border-[var(--ice,#B8D4E5)] hover:text-[var(--ice,#B8D4E5)]"
          style={{
            borderColor: 'var(--steel, #35383D)',
            color: 'var(--silver, #A2A7AD)',
            background: 'rgba(11,12,14,0.45)',
            backdropFilter: 'blur(8px)',
          }}
        >
          {pinned ? 'Release Rocky' : reduced ? 'Reveal Rocky' : 'Hold to reveal'}
        </button>

        {/* bottom-right is the Rocky chatbot's corner — keep it clear */}
        <span aria-hidden="true" className="hidden w-[190px] sm:block" />
      </div>
    </section>
  );
}
