import { motion, useReducedMotion } from 'framer-motion';
import type { ReactNode } from 'react';

// ─────────────────────────────────────────────────────────────
// INTERESTS — argued through actual work, not adjectives.
// Every row points at evidence elsewhere on this page.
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
      viewport={{ once: true, amount: 0.25 }}
      transition={{ duration: 0.65, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

const ROWS = [
  {
    title: 'Quantum computing',
    serif: 'noise, or Eve?',
    body: 'Most of this comes from the QKD work. In a noisy quantum channel, can a model spot an eavesdropper, or is the error rate already telling us enough?',
    evidence: 'QKD research · Core member, Qubits',
  },
  {
    title: 'Computer vision',
    serif: 'satellites and retinas',
    body: 'I have worked on satellite land-cover segmentation and diabetic retinopathy grading. In both cases I care about what the model is actually using to decide.',
    evidence: 'SegFormer-B0 · Retinal grading',
  },
  {
    title: 'ML reliability',
    serif: 'knowing when not to answer',
    body: 'Two results pushed me here: a QBER-only baseline matching neural models, and blur badly hurting retinal grading. Sometimes the right answer is to say the input is not good enough.',
    evidence: 'Degradation experiment · QBER baseline',
  },
  {
    title: 'Systems & architecture',
    serif: 'how it works underneath',
    body: 'A local agent in the terminal and an indoor RF simulator. I like building the layer underneath, not just calling an API.',
    evidence: 'terminalAi · Indoor RF Simulator',
  },
  {
    title: 'Photography & film',
    serif: 'light, timed',
    body: 'Vice President of Reflexions, the Photography & Videography Club at BITS Dubai. I shoot photos and video outside coursework.',
    evidence: 'VP, Reflexions · BITS Dubai',
  },
];

export default function Interests() {
  return (
    <section
      id="interests"
      data-testid="interests-section"
      className="relative overflow-hidden border-t border-[var(--steel)] bg-[var(--obsidian)] py-28 text-[var(--frost)] md:py-40"
      style={{ fontFamily: "Inter, system-ui, sans-serif" }}
    >
      <div aria-hidden className="pointer-events-none absolute inset-0 opacity-[0.05] mix-blend-overlay" style={{ backgroundImage: GRAIN }} />
      <div className="relative mx-auto max-w-[1400px] px-6 md:px-12 lg:pl-16 lg:pr-28">
        <Reveal>
          <div className="flex flex-wrap items-end justify-between gap-6">
            <div>
              <p className="font-mono2 text-[11px] tracking-[0.4em] text-[var(--silver)]">03 — INTERESTS</p>
              <h2 className="font-grotesk mt-6 text-[clamp(2.6rem,7vw,5.5rem)] font-medium uppercase leading-[0.95] tracking-tight">
                What I keep<br />
                <span className="font-instrument normal-case italic tracking-normal text-[var(--ice)]">coming back to.</span>
              </h2>
            </div>
            <p className="font-mono2 max-w-[260px] text-[9px] uppercase leading-relaxed tracking-[0.25em] text-[var(--silver)]">
              Each row links back to work on this page. No skill percentages.
            </p>
          </div>
        </Reveal>

        <div className="mt-20 border-t border-[var(--steel)]">
          {ROWS.map((r, i) => (
            <Reveal key={r.title} delay={i * 0.05}>
              <div
                data-testid={`interest-${i}`}
                className="group grid gap-x-10 gap-y-3 border-b border-[var(--steel)] px-2 py-9 transition-colors duration-300 hover:bg-[var(--graphite)] md:grid-cols-12 md:px-5 md:py-11"
              >
                <span className="font-mono2 text-[11px] tracking-[0.3em] text-[var(--ice)] md:col-span-1">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <h3 className="font-grotesk text-2xl font-medium leading-tight tracking-tight transition-transform duration-300 group-hover:translate-x-1.5 md:col-span-4 md:text-[32px]">
                  {r.title}
                  <span className="font-instrument block text-[0.72em] italic tracking-normal text-[var(--silver)]">
                    {r.serif}
                  </span>
                </h3>
                <p className="max-w-xl text-[14px] leading-relaxed text-[var(--silver)] md:col-span-5">{r.body}</p>
                <p className="font-mono2 text-[9px] uppercase leading-relaxed tracking-[0.25em] text-[var(--silver)] md:col-span-2 md:text-right">
                  {r.evidence}
                </p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
