import { motion, useReducedMotion } from 'framer-motion';

// ─────────────────────────────────────────────────────────────
// CURRENTLY EXPLORING — a small strip of open questions.
// Not mounted by Site.tsx at present; kept as a self-contained
// section the parent can drop in anywhere.
// ─────────────────────────────────────────────────────────────

const QUESTIONS = [
  { q: 'Where does learning beat a QBER threshold?', tag: 'QKD · UNPUBLISHED' },
  { q: 'Can a vision model know when to defer?', tag: 'RELIABLE VISION' },
  { q: 'Which patches are worth refining?', tag: 'EFFICIENT VISION' },
  { q: 'How far can a fully local agent go?', tag: 'TERMINALAI' },
];

export default function Exploring() {
  const reduced = useReducedMotion();
  return (
    <section
      id="exploring"
      data-testid="exploring-section"
      className="relative border-t border-[var(--steel)] bg-[var(--obsidian)] py-20 text-[var(--frost)] md:py-24"
      style={{ fontFamily: "Inter, system-ui, sans-serif" }}
    >
      <div className="mx-auto max-w-[1400px] px-6 md:px-12 lg:pl-16 lg:pr-28">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <h2 className="font-grotesk text-2xl font-medium uppercase tracking-tight md:text-3xl">
            Currently <span className="font-instrument normal-case italic tracking-normal text-[var(--ice)]">exploring</span>
          </h2>
          <p className="font-mono2 text-[9px] uppercase tracking-[0.3em] text-[var(--silver)]">
            Open questions — not answers
          </p>
        </div>
        <div className="mt-10 grid border border-[var(--steel)] sm:grid-cols-2 lg:grid-cols-4">
          {QUESTIONS.map((n, i) => (
            <motion.div
              key={n.q}
              initial={reduced ? { opacity: 0 } : { opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.55, delay: i * 0.07, ease: [0.22, 1, 0.36, 1] }}
              data-testid={`exploring-${i}`}
              className="border-[var(--steel)] p-6 [&:not(:last-child)]:border-b sm:[&:nth-child(odd)]:border-r lg:[&:not(:last-child)]:border-b-0 lg:[&:not(:last-child)]:border-r"
            >
              <p className="font-mono2 text-[10px] tracking-[0.3em] text-[var(--ice)]">{String(i + 1).padStart(2, '0')}</p>
              <p className="mt-4 text-[15px] font-medium leading-snug">“{n.q}”</p>
              <p className="font-mono2 mt-5 text-[8.5px] uppercase tracking-[0.28em] text-[var(--silver)]">{n.tag}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
