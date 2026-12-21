import { motion, useReducedMotion } from 'framer-motion';
import type { ReactNode } from 'react';
import { PROJECTS } from '../data/projects';

// ─────────────────────────────────────────────────────────────
// SELECTED WORK — editorial showcases. Three projects, three
// compositions, schematic SVG diagrams (labelled as such).
// Limitations stated plainly; no invented metrics.
// Right lane (lg:pr-28) stays clear for the scroll Rocky.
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
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.7, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

const SHOWCASE = ['roadpulse', 'terminalai', 'indoor-rf-simulator'] as const;

/* ── Schematic diagrams ─────────────────────────────────── */

function RoadPulseDiagram() {
  const nodes = ['REPORT', 'INGEST', 'AI TRIAGE', 'MAP', 'TRACK'];
  return (
    <svg viewBox="0 0 640 360" className="h-auto w-full" role="img" aria-label="RoadPulse pipeline schematic: report, ingest, AI triage, map, track">
      {Array.from({ length: 9 }).map((_, i) => (
        <line key={`v${i}`} x1={i * 80} y1="0" x2={i * 80} y2="360" stroke="var(--steel)" strokeWidth="1" opacity="0.35" />
      ))}
      {Array.from({ length: 5 }).map((_, i) => (
        <line key={`h${i}`} x1="0" y1={i * 90} x2="640" y2={i * 90} stroke="var(--steel)" strokeWidth="1" opacity="0.35" />
      ))}
      <polyline points="40,300 180,230 300,255 430,150 560,110" fill="none" stroke="var(--silver)" strokeWidth="1.5" strokeDasharray="5 6" />
      {[[180, 230], [430, 150], [560, 110]].map(([x, y], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r="16" fill="none" stroke="var(--ice)" strokeWidth="1" opacity="0.6" />
          <circle cx={x} cy={y} r="4" fill="var(--ice)" />
        </g>
      ))}
      {nodes.map((n, i) => (
        <g key={n}>
          <rect x={28 + i * 122} y="36" width="104" height="40" fill="var(--graphite)" stroke={i === 2 ? 'var(--ice)' : 'var(--steel)'} />
          <text x={80 + i * 122} y="61" textAnchor="middle" fill={i === 2 ? 'var(--ice)' : 'var(--frost)'} fontSize="12" letterSpacing="2" fontFamily="'IBM Plex Mono',monospace">
            {n}
          </text>
          {i < nodes.length - 1 && <text x={141 + i * 122} y="62" textAnchor="middle" fill="var(--silver)" fontSize="14">→</text>}
        </g>
      ))}
      <text x="28" y="336" fill="var(--silver)" fontSize="10" letterSpacing="3" fontFamily="'IBM Plex Mono',monospace">FIG. 01 — INCIDENT PIPELINE (SCHEMATIC)</text>
    </svg>
  );
}

function TerminalDiagram() {
  const box = (x: number, y: number, w: number, label: string, sub: string, hot = false) => (
    <g>
      <rect x={x} y={y} width={w} height="56" fill="var(--graphite)" stroke={hot ? 'var(--ice)' : 'var(--steel)'} />
      <text x={x + w / 2} y={y + 25} textAnchor="middle" fill={hot ? 'var(--ice)' : 'var(--frost)'} fontSize="12" letterSpacing="2" fontFamily="'IBM Plex Mono',monospace">{label}</text>
      <text x={x + w / 2} y={y + 43} textAnchor="middle" fill="var(--silver)" fontSize="9" letterSpacing="1.5" fontFamily="'IBM Plex Mono',monospace">{sub}</text>
    </g>
  );
  return (
    <svg viewBox="0 0 640 360" className="h-auto w-full" role="img" aria-label="terminalAi agent loop schematic: prompt, Ollama model, command, observe, with ChromaDB memory">
      {box(40, 60, 150, 'PROMPT', 'YOU, IN THE SHELL')}
      {box(245, 60, 150, 'OLLAMA', 'LOCAL MODEL', true)}
      {box(450, 60, 150, 'COMMAND', 'PROPOSED + RUN')}
      {box(450, 220, 150, 'OBSERVE', 'OUTPUT READ BACK')}
      {box(40, 220, 150, 'CHROMADB', 'LOCAL MEMORY')}
      <path d="M190 88 H245 M395 88 H450 M525 116 V220 M450 248 H190 M115 220 V116" fill="none" stroke="var(--silver)" strokeWidth="1.5" />
      <path d="M245 88 l-9 -4 v8 z M450 88 l-9 -4 v8 z M525 220 l-4 -9 h8 z M190 248 l9 -4 v8 z M115 116 l-4 9 h8 z" fill="var(--ice)" />
      <text x="320" y="180" textAnchor="middle" fill="var(--frost)" fontSize="13" letterSpacing="4" fontFamily="'IBM Plex Mono',monospace">THE LOOP</text>
      <text x="320" y="202" textAnchor="middle" fill="var(--silver)" fontSize="9" letterSpacing="2" fontFamily="'IBM Plex Mono',monospace">NO CLOUD · NO API KEY</text>
      <text x="40" y="336" fill="var(--silver)" fontSize="10" letterSpacing="3" fontFamily="'IBM Plex Mono',monospace">FIG. 02 — AGENT LOOP (SCHEMATIC)</text>
    </svg>
  );
}

function RfDiagram() {
  return (
    <svg viewBox="0 0 640 360" className="h-auto w-full" role="img" aria-label="Indoor RF simulator schematic: floor plan with signal decay rings and a path-loss curve">
      {/* floor plan */}
      <rect x="36" y="36" width="330" height="250" fill="none" stroke="var(--steel)" strokeWidth="1.5" />
      <line x1="200" y1="36" x2="200" y2="180" stroke="var(--steel)" />
      <line x1="200" y1="180" x2="366" y2="180" stroke="var(--steel)" />
      <line x1="110" y1="180" x2="110" y2="286" stroke="var(--steel)" />
      {[34, 68, 104, 142].map((r, i) => (
        <circle key={r} cx="140" cy="110" r={r} fill="none" stroke="var(--ice)" strokeWidth="1" opacity={0.75 - i * 0.17} />
      ))}
      <circle cx="140" cy="110" r="5" fill="var(--ice)" />
      <text x="140" y="92" textAnchor="middle" fill="var(--frost)" fontSize="10" letterSpacing="2" fontFamily="'IBM Plex Mono',monospace">SOURCE</text>
      <text x="318" y="262" textAnchor="middle" fill="var(--silver)" fontSize="9" letterSpacing="2" fontFamily="'IBM Plex Mono',monospace">DEAD ZONE</text>
      {/* path-loss curve */}
      <line x1="420" y1="286" x2="610" y2="286" stroke="var(--steel)" />
      <line x1="420" y1="60" x2="420" y2="286" stroke="var(--steel)" />
      <path d="M424 76 C 470 150, 500 205, 606 272" fill="none" stroke="var(--ice)" strokeWidth="2" />
      <path d="M424 76 C 470 150, 500 205, 606 272 L606 286 L424 286 Z" fill="var(--ice)" opacity="0.07" />
      <text x="515" y="52" textAnchor="middle" fill="var(--silver)" fontSize="9" letterSpacing="2" fontFamily="'IBM Plex Mono',monospace">SIGNAL vs DISTANCE</text>
      <text x="36" y="336" fill="var(--silver)" fontSize="10" letterSpacing="3" fontFamily="'IBM Plex Mono',monospace">FIG. 03 — PATH LOSS INDOORS (SCHEMATIC)</text>
    </svg>
  );
}

export const PROJECT_DIAGRAMS: Record<string, () => JSX.Element> = {
  roadpulse: RoadPulseDiagram,
  terminalai: TerminalDiagram,
  'indoor-rf-simulator': RfDiagram,
};

const KICKERS: Record<string, string> = {
  roadpulse: 'Smart city · incident reporting',
  terminalai: 'Local AI · agent in the shell',
  'indoor-rf-simulator': 'Simulation · radio indoors',
};

export default function Projects() {
  const projects = SHOWCASE.map((id) => PROJECTS.find((p) => p.id === id)!).filter(Boolean);

  return (
    <section
      id="work"
      data-testid="projects-section"
      className="relative overflow-hidden bg-[var(--obsidian)] py-28 text-[var(--frost)] md:py-40"
      style={{ fontFamily: "Inter, system-ui, sans-serif" }}
    >
      <div aria-hidden className="pointer-events-none absolute inset-0 opacity-[0.05] mix-blend-overlay" style={{ backgroundImage: GRAIN }} />
      <div className="relative mx-auto max-w-[1400px] px-6 md:px-12 lg:pl-16 lg:pr-28">
        <Reveal>
          <p className="font-mono2 text-[11px] tracking-[0.4em] text-[var(--silver)]">01 — SELECTED WORK</p>
          <h2 className="font-grotesk mt-6 text-[clamp(2.6rem,7vw,5.5rem)] font-medium uppercase leading-[0.95] tracking-tight">
            Projects<br />
            <span className="font-instrument normal-case italic tracking-normal text-[var(--ice)]">with the limits stated.</span>
          </h2>
          <p className="mt-6 max-w-xl text-[15px] leading-relaxed text-[var(--silver)]">
            Three projects, with diagrams and limits stated plainly. If I have not measured something, I do not claim a number for it.
          </p>
        </Reveal>

        <div className="mt-24 space-y-32 md:mt-36 md:space-y-44">
          {projects.map((p, i) => {
            const Diagram = PROJECT_DIAGRAMS[p.id];
            const flip = i % 2 === 1;
            return (
              <article key={p.id} data-testid={`project-${p.id}`} className="relative">
                <span
                  aria-hidden
                  className={`font-grotesk pointer-events-none absolute -top-16 select-none text-[clamp(6rem,16vw,13rem)] font-bold leading-none text-transparent md:-top-24 ${flip ? 'right-0' : 'left-0'}`}
                  style={{ WebkitTextStroke: '1px var(--steel)' }}
                >
                  {String(i + 1).padStart(2, '0')}
                </span>
                <div className="relative grid items-center gap-10 lg:grid-cols-12 lg:gap-14">
                  <Reveal className={`lg:col-span-7 ${flip ? 'lg:order-2' : ''}`}>
                    <div className="border border-[var(--steel)] bg-[var(--graphite)] p-4 md:p-8">
                      <Diagram />
                    </div>
                  </Reveal>
                  <Reveal delay={0.1} className={`lg:col-span-5 ${flip ? 'lg:order-1' : ''}`}>
                    <p className="font-mono2 text-[10px] uppercase tracking-[0.35em] text-[var(--ice)]">
                      {String(i + 1).padStart(2, '0')} / {KICKERS[p.id]}
                    </p>
                    <h3 className="font-grotesk mt-4 text-4xl font-medium tracking-tight md:text-5xl">{p.title}</h3>
                    <p className="mt-5 text-[15px] leading-relaxed text-[var(--silver)]">{p.description}</p>
                    <ul className="mt-7 flex flex-wrap gap-x-5 gap-y-2 border-t border-[var(--steel)] pt-5">
                      {p.technologies.map((t) => (
                        <li key={t} className="font-mono2 text-[10px] uppercase tracking-[0.25em] text-[var(--frost)]">
                          {t}
                        </li>
                      ))}
                    </ul>
                    {p.limitation && (
                      <p className="mt-6 border-l border-[var(--ice)] pl-4 text-[13px] italic leading-relaxed text-[var(--silver)]">
                        {p.limitation}
                      </p>
                    )}
                    <div className="mt-8 flex flex-wrap gap-3">
                      <a
                        href={`#/project/${p.id}`}
                        data-testid={`project-detail-${p.id}`}
                        className="font-mono2 inline-flex min-h-[44px] items-center gap-3 border border-[var(--ice)] px-5 py-3 text-[11px] uppercase tracking-[0.3em] text-[var(--ice)] transition-colors hover:bg-[var(--ice)] hover:text-[var(--obsidian)]"
                      >
                        Read details →
                      </a>
                      {p.github && (
                        <a
                          href={p.github}
                          target="_blank"
                          rel="noopener noreferrer"
                          data-testid={`project-github-${p.id}`}
                          className="font-mono2 group inline-flex min-h-[44px] items-center gap-3 border border-[var(--steel)] px-5 py-3 text-[11px] uppercase tracking-[0.3em] text-[var(--frost)] transition-colors hover:border-[var(--ice)] hover:text-[var(--ice)]"
                        >
                          Code
                          <span aria-hidden className="transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5">↗</span>
                        </a>
                      )}
                    </div>
                  </Reveal>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
