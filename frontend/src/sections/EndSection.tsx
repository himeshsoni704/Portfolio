import { motion, useReducedMotion } from 'framer-motion';
import LensSwitch from '../components/LensSwitch';

// ─────────────────────────────────────────────────────────────
// ENTER MY WORLD — the doorway from the editorial page into
// Himesh's interactive world. onReopen boots it.
// ─────────────────────────────────────────────────────────────

const GRAIN =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)' opacity='0.55'/%3E%3C/svg%3E\")";

export default function EndSection({ onReopen }: { onReopen?: () => void }) {
  const reduced = useReducedMotion();

  return (
    <section
      id="site-end"
      data-testid="site-end-section"
      className="relative overflow-hidden border-t border-[var(--steel)] bg-[var(--obsidian)] py-32 text-[var(--frost)] md:py-44"
      style={{ fontFamily: "Inter, system-ui, sans-serif" }}
    >
      <div aria-hidden className="pointer-events-none absolute inset-0 opacity-[0.05] mix-blend-overlay" style={{ backgroundImage: GRAIN }} />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{ background: 'radial-gradient(760px 460px at 50% 115%, rgba(184,212,229,0.13), transparent 70%)' }}
      />
      <div className="relative mx-auto max-w-[1400px] px-6 text-center md:px-12 lg:pl-16 lg:pr-28">
        <motion.div
          initial={reduced ? { opacity: 0 } : { opacity: 0, y: 28 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        >
          <p className="font-mono2 text-[11px] tracking-[0.4em] text-[var(--silver)]">06 — ENTER MY WORLD</p>
          <h2 className="font-grotesk mt-8 text-[clamp(3rem,10vw,8rem)] font-medium uppercase leading-[0.92] tracking-tight">
            Wanna know
            <span className="font-instrument block normal-case italic tracking-normal text-[var(--ice)]">more?</span>
          </h2>
          <p className="mx-auto mt-7 max-w-md text-[15px] leading-relaxed text-[var(--silver)]">
            The page above is the short version. Inside is a Vista-style desktop with my projects, research and Rocky.
          </p>

          <div className="mt-12 flex flex-col items-center gap-8">
            <motion.img
              src="/rocky/rocky-ball-idle.webp"
              alt="Rocky, curled into a ball"
              width={150}
              height={150}
              loading="lazy"
              className="h-[130px] w-[130px] select-none object-contain md:h-[150px] md:w-[150px]"
              animate={reduced ? undefined : { y: [0, -10, 0] }}
              transition={reduced ? undefined : { duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
            />
            <div data-testid="end-reopen-computer" className="w-full max-w-[320px]">
              <LensSwitch onSwitch={onReopen} leftLabel="Editorial" rightLabel="Vista — my world" />
            </div>
            <p className="font-mono2 text-[9px] uppercase tracking-[0.32em] text-[var(--silver)]">
              Rocky is inside.
            </p>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
