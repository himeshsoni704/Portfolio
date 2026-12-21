import { motion, useReducedMotion } from 'framer-motion';
import type { ReactNode } from 'react';

// ─────────────────────────────────────────────────────────────
// CONTACT — a simple closing. Real links only.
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

const LINKS = [
  {
    id: 'email',
    label: 'Email',
    value: 'himeshsoni704@gmail.com',
    href: 'mailto:himeshsoni704@gmail.com',
    external: false,
  },
  {
    id: 'github',
    label: 'GitHub',
    value: 'github.com/himeshsoni704',
    href: 'https://github.com/himeshsoni704',
    external: true,
  },
  {
    id: 'linkedin',
    label: 'LinkedIn',
    value: 'Himesh Soni',
    href: 'https://www.linkedin.com/in/himesh-soni-994326310/',
    external: true,
  },
];

export default function Contact() {
  return (
    <section
      id="contact"
      data-testid="contact-section"
      className="relative overflow-hidden border-t border-[var(--steel)] bg-[var(--obsidian)] pt-28 text-[var(--frost)] md:pt-40"
      style={{ fontFamily: "Inter, system-ui, sans-serif" }}
    >
      <div aria-hidden className="pointer-events-none absolute inset-0 opacity-[0.05] mix-blend-overlay" style={{ backgroundImage: GRAIN }} />
      <div className="relative mx-auto max-w-[1400px] px-6 md:px-12 lg:pl-16 lg:pr-28">
        <Reveal>
          <p className="font-mono2 text-[11px] tracking-[0.4em] text-[var(--silver)]">07 — CONTACT</p>
          <h2 className="font-grotesk mt-6 text-[clamp(2.6rem,7vw,5.5rem)] font-medium uppercase leading-[0.95] tracking-tight">
            Have something<br />
            <span className="font-instrument normal-case italic tracking-normal text-[var(--ice)]">interesting?</span>
          </h2>
          <p className="mt-6 max-w-xl text-[15px] leading-relaxed text-[var(--silver)]">
            Email me about research, projects, or quantum noise.
          </p>
        </Reveal>

        <div className="mt-16 border-t border-[var(--steel)]">
          {LINKS.map((l, i) => (
            <Reveal key={l.id} delay={i * 0.05}>
              <a
                href={l.href}
                {...(l.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                data-testid={`contact-${l.id}`}
                className="group grid items-baseline gap-x-10 gap-y-1 border-b border-[var(--steel)] px-2 py-7 transition-colors duration-300 hover:bg-[var(--graphite)] md:grid-cols-12 md:px-5"
              >
                <span className="font-mono2 text-[10px] uppercase tracking-[0.35em] text-[var(--silver)] md:col-span-3">
                  {l.label}
                </span>
                <span className="font-grotesk break-all text-xl font-medium tracking-tight transition-transform duration-300 group-hover:translate-x-1.5 md:col-span-8 md:text-3xl">
                  {l.value}
                </span>
                <span
                  aria-hidden
                  className="hidden text-xl text-[var(--silver)] transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[var(--ice)] md:col-span-1 md:block md:text-right"
                >
                  ↗
                </span>
              </a>
            </Reveal>
          ))}
        </div>

        <footer className="mt-24 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--steel)] py-8">
          <p className="font-grotesk text-[13px] font-medium uppercase tracking-[0.3em]">Himesh Soni</p>
          <p className="font-mono2 text-[9px] uppercase tracking-[0.3em] text-[var(--silver)]">
            BITS Pilani Dubai · CS 2024–2028
          </p>
          <p className="font-mono2 text-[9px] uppercase tracking-[0.3em] text-[var(--silver)]">
            © 2026 · Himesh Soni
          </p>
        </footer>
      </div>
    </section>
  );
}
