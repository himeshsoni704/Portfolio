import { motion, useReducedMotion } from 'framer-motion';
import type { ReactNode } from 'react';
import { JOURNEY } from '../data/timeline';

// ─────────────────────────────────────────────────────────────
// JOURNEY — confirmed entries only. Applications are labelled
// applied; years are shown only where verified.
// ─────────────────────────────────────────────────────────────

const GRAIN =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)' opacity='0.55'/%3E%3C/svg%3E\")";

function Reveal({ children, delay = 0, className }: { children: ReactNode; delay?: number; className?: string }) {
  const reduced = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduced ? { opacity: 0 } : { opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.3 }}
      transition={{ duration: 0.65, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

export default function Journey({ onOpenSkills }: { onOpenSkills?: () => void }) {
  return (
    <section
      id="journey"
      data-testid="journey-section"
      className="relative overflow-hidden border-t border-[var(--steel)] bg-[var(--obsidian)] py-28 text-[var(--frost)] md:py-40"
      style={{ fontFamily: "Inter, system-ui, sans-serif" }}
    >
      <div aria-hidden className="pointer-events-none absolute inset-0 opacity-[0.05] mix-blend-overlay" style={{ backgroundImage: GRAIN }} />
      <div className="relative mx-auto max-w-[1400px] px-6 md:px-12 lg:pl-16 lg:pr-28">
        <Reveal>
          <p className="font-mono2 text-[11px] tracking-[0.4em] text-[var(--silver)]">05 — JOURNEY</p>
          <h2 className="font-grotesk mt-6 text-[clamp(2.6rem,7vw,5.5rem)] font-medium uppercase leading-[0.95] tracking-tight">
            So far,<br />
            <span className="font-instrument normal-case italic tracking-normal text-[var(--ice)]">on the record.</span>
          </h2>
          <p className="mt-6 max-w-xl text-[15px] leading-relaxed text-[var(--silver)]">
            A short timeline. If an outcome is still pending, it says so.
          </p>
        </Reveal>

        <div className="mt-20 border-t border-[var(--steel)]" data-testid="timeline">
          {JOURNEY.map((j, i) => (
            <Reveal key={`${j.title}-${i}`} delay={i * 0.04}>
              <div className="group grid gap-x-10 gap-y-2 border-b border-[var(--steel)] px-2 py-8 transition-colors duration-300 hover:bg-[var(--graphite)] md:grid-cols-12 md:px-5 md:py-10">
                <span className="font-mono2 text-[12px] tracking-[0.3em] text-[var(--ice)] md:col-span-2">
                  {j.year}
                </span>
                <div className="md:col-span-6">
                  <h3 className="font-grotesk text-2xl font-medium leading-tight tracking-tight md:text-[30px]">
                    {j.title}
                  </h3>
                  <p className="mt-2 max-w-xl text-[14px] leading-relaxed text-[var(--silver)]">{j.short}</p>
                </div>
                <div className="md:col-span-4 md:text-right">
                  {j.metric && (
                    <span className="font-mono2 inline-block border border-[var(--steel)] px-2.5 py-1 text-[9px] uppercase tracking-[0.28em] text-[var(--silver)]">
                      {j.metric}
                    </span>
                  )}
                </div>
              </div>
            </Reveal>
          ))}
        </div>

        {onOpenSkills && (
          <Reveal className="mt-14">
            <button
              type="button"
              onClick={onOpenSkills}
              data-testid="skills-drawer-trigger"
              className="font-mono2 group inline-flex items-center gap-3 border border-[var(--steel)] px-5 py-3 text-[11px] uppercase tracking-[0.3em] text-[var(--frost)] transition-colors hover:border-[var(--ice)] hover:text-[var(--ice)]"
            >
              Skills
              <span aria-hidden className="transition-transform group-hover:translate-x-0.5">→</span>
            </button>
          </Reveal>
        )}
      </div>
    </section>
  );
}
