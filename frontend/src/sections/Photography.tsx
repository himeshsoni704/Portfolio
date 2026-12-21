import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import type { ReactNode } from 'react';
import { PHOTOS, FILM } from '../data/photography';

// ─────────────────────────────────────────────────────────────
// PHOTOGRAPHY — asymmetric gallery + fullscreen lightbox.
// No real photographs in the repo yet, so every slot renders
// as an honestly-marked empty frame ("Your photo here").
// No stock imagery is presented as Himesh's work. Fill a slot
// in data/photography.ts and it appears here at its original
// aspect ratio, lightbox included.
// ─────────────────────────────────────────────────────────────

const GRAIN =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)' opacity='0.55'/%3E%3C/svg%3E\")";

function Reveal({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduced ? { opacity: 0 } : { opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

// Asymmetric editorial placement: span + aspect + vertical offset.
const LAYOUT = [
  'md:col-span-7 aspect-[4/3]',
  'md:col-span-5 aspect-[3/4] md:mt-24',
  'md:col-span-5 aspect-[3/4]',
  'md:col-span-7 aspect-[16/10] md:mt-24',
  'md:col-span-6 aspect-[4/3]',
  'md:col-span-6 aspect-[4/3] md:mt-16',
];

function EmptySlot({ index, caption }: { index: number; caption: string }) {
  return (
    <div
      className="relative flex h-full w-full flex-col items-center justify-center gap-3 bg-[var(--graphite)]"
      style={{
        backgroundImage:
          'repeating-linear-gradient(45deg, transparent 0 14px, rgba(162,167,173,0.05) 14px 15px)',
      }}
    >
      <span aria-hidden className="font-grotesk text-5xl font-medium text-transparent" style={{ WebkitTextStroke: '1px var(--steel)' }}>
        {String(index + 1).padStart(2, '0')}
      </span>
      <span className="font-mono2 text-[10px] uppercase tracking-[0.35em] text-[var(--silver)]">{caption}</span>
      <span className="font-mono2 text-[8px] uppercase tracking-[0.3em] text-[var(--silver)] opacity-60">
        Photo to be added
      </span>
    </div>
  );
}

export default function Photography() {
  const [open, setOpen] = useState<number | null>(null);
  const reduced = useReducedMotion();
  const hasPhotos = PHOTOS.some((p) => p.src);

  const step = useCallback(
    (d: number) => setOpen((v) => (v === null ? v : (v + d + PHOTOS.length) % PHOTOS.length)),
    [],
  );

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(null);
      if (e.key === 'ArrowRight') step(1);
      if (e.key === 'ArrowLeft') step(-1);
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, step]);

  return (
    <section
      id="photography"
      data-testid="photography-section"
      className="relative overflow-hidden border-t border-[var(--steel)] bg-[var(--obsidian)] py-28 text-[var(--frost)] md:py-40"
      style={{ fontFamily: "Inter, system-ui, sans-serif" }}
    >
      <div aria-hidden className="pointer-events-none absolute inset-0 opacity-[0.05] mix-blend-overlay" style={{ backgroundImage: GRAIN }} />
      <div className="relative mx-auto max-w-[1400px] px-6 md:px-12 lg:pl-16 lg:pr-28">
        <Reveal>
          <p className="font-mono2 text-[11px] tracking-[0.4em] text-[var(--silver)]">04 — PHOTOGRAPHY &amp; FILM</p>
          <h2 className="font-grotesk mt-6 text-[clamp(2.6rem,7vw,5.5rem)] font-medium uppercase leading-[0.95] tracking-tight">
            The visual<br />
            <span className="font-instrument normal-case italic tracking-normal text-[var(--ice)]">half.</span>
          </h2>
          <p className="mt-6 max-w-xl text-[15px] leading-relaxed text-[var(--silver)]">{FILM.intro}</p>
          {!hasPhotos && (
            <p className="font-mono2 mt-5 text-[9px] uppercase leading-relaxed tracking-[0.28em] text-[var(--ice)]">
              Photos to be added. No stock photos here.
            </p>
          )}
        </Reveal>

        <div className="mt-20 grid gap-5 md:grid-cols-12 md:gap-7" data-testid="photography-grid">
          {PHOTOS.map((p, i) => (
            <Reveal key={p.caption} delay={(i % 2) * 0.08} className={LAYOUT[i % LAYOUT.length]}>
              <button
                type="button"
                onClick={() => setOpen(i)}
                data-testid={`photo-slot-${i}`}
                aria-label={p.src ? `Open photograph: ${p.caption}` : `Empty photo slot ${i + 1}`}
                className="group block h-full w-full overflow-hidden border border-[var(--steel)] text-left transition-colors hover:border-[var(--ice)]"
              >
                {p.src ? (
                  <span className="relative block h-full w-full">
                    <img
                      src={p.src}
                      alt={p.alt}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
                    />
                    <span className="font-mono2 absolute bottom-0 left-0 bg-[var(--obsidian)]/80 px-3 py-2 text-[9px] uppercase tracking-[0.28em] text-[var(--frost)]">
                      {p.caption}
                    </span>
                  </span>
                ) : (
                  <EmptySlot index={i} caption={p.caption} />
                )}
              </button>
            </Reveal>
          ))}
        </div>

        <Reveal className="mt-20">
          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--steel)] pt-7">
            <p className="font-mono2 text-[9px] uppercase tracking-[0.3em] text-[var(--silver)]">
              Film — {FILM.video ? 'now showing' : 'poster & stills reserved, no film uploaded yet'}
            </p>
            <p className="font-mono2 text-[9px] uppercase tracking-[0.3em] text-[var(--silver)]">
              {FILM.gear.join(' · ')}
            </p>
          </div>
        </Reveal>
      </div>

      {/* Fullscreen lightbox */}
      <AnimatePresence>
        {open !== null && (
          <motion.div
            data-testid="photo-lightbox"
            role="dialog"
            aria-modal="true"
            aria-label={PHOTOS[open].caption}
            className="fixed inset-0 z-[300] flex flex-col bg-[var(--obsidian)]/97"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduced ? 0 : 0.25 }}
            onClick={() => setOpen(null)}
          >
            <div className="flex items-center justify-between px-6 py-5 md:px-12">
              <p className="font-mono2 text-[10px] uppercase tracking-[0.35em] text-[var(--silver)]">
                {PHOTOS[open].caption} · {open + 1}/{PHOTOS.length}
              </p>
              <button
                type="button"
                onClick={() => setOpen(null)}
                aria-label="Close lightbox"
                className="font-mono2 border border-[var(--steel)] px-4 py-2 text-[10px] uppercase tracking-[0.3em] text-[var(--frost)] transition-colors hover:border-[var(--ice)] hover:text-[var(--ice)]"
              >
                Close ✕
              </button>
            </div>
            <div className="flex min-h-0 flex-1 items-center justify-center px-6 pb-4 md:px-24" onClick={(e) => e.stopPropagation()}>
              {PHOTOS[open].src ? (
                <img
                  src={PHOTOS[open].src}
                  alt={PHOTOS[open].alt}
                  className="max-h-full w-auto max-w-full border border-[var(--steel)] object-contain"
                />
              ) : (
                <div className="aspect-[4/3] max-h-full w-full max-w-3xl border border-[var(--steel)]">
                  <EmptySlot index={open} caption={PHOTOS[open].caption} />
                </div>
              )}
            </div>
            <div className="flex items-center justify-between px-6 pb-7 md:px-12" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                onClick={() => step(-1)}
                aria-label="Previous photo"
                className="font-mono2 border border-[var(--steel)] px-4 py-2 text-[10px] uppercase tracking-[0.3em] text-[var(--frost)] transition-colors hover:border-[var(--ice)] hover:text-[var(--ice)]"
              >
                ← Prev
              </button>
              {!PHOTOS[open].src && (
                <p className="font-mono2 hidden text-center text-[8.5px] uppercase leading-relaxed tracking-[0.28em] text-[var(--silver)] sm:block">
                  Drop a file in public/photos and set its src in data/photography.ts
                </p>
              )}
              <button
                type="button"
                onClick={() => step(1)}
                aria-label="Next photo"
                className="font-mono2 border border-[var(--steel)] px-4 py-2 text-[10px] uppercase tracking-[0.3em] text-[var(--frost)] transition-colors hover:border-[var(--ice)] hover:text-[var(--ice)]"
              >
                Next →
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
