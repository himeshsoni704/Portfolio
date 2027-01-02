import { motion, useReducedMotion } from 'framer-motion';
import type { ReactNode } from 'react';
import { RESEARCH } from '../data/research';

// ─────────────────────────────────────────────────────────────
// RESEARCH — three investigations, honest labels.
// QKD: unpublished, qualitative only (no AUROC/F1 claimed).
// Retinopathy: co-authored haemorrhage study, manuscript figures, labelled.
// SegFormer: 0.6598 mIoU as large typography.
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

function Label({ children }: { children: ReactNode }) {
  return (
    <span className="font-mono2 inline-block border border-[var(--ice)] px-2.5 py-1 text-[9px] uppercase tracking-[0.3em] text-[var(--ice)]">
      {children}
    </span>
  );
}

/* ── Diagrams ───────────────────────────────────────────── */

function QkdDiagram() {
  return (
    <svg viewBox="0 0 720 300" className="h-auto w-full" role="img" aria-label="QKD channel schematic: Alice sends qubits to Bob, Eve intercepts, QBER is monitored">
      <defs>
        <marker id="qkd-arrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto">
          <path d="M0 0 L7 3 L0 6 Z" fill="var(--ice)" />
        </marker>
      </defs>
      {/* quantum channel */}
      <line x1="130" y1="110" x2="590" y2="110" stroke="var(--silver)" strokeWidth="1.5" strokeDasharray="2 7" />
      {[200, 290, 380, 470].map((x, i) => (
        <g key={x}>
          <circle cx={x} cy="110" r="13" fill="none" stroke={i === 2 ? 'var(--ice)' : 'var(--steel)'} />
          <text x={x} y="115" textAnchor="middle" fill={i === 2 ? 'var(--ice)' : 'var(--silver)'} fontSize="11" fontFamily="'IBM Plex Mono',monospace">
            {i % 2 ? '↗' : '↑'}
          </text>
        </g>
      ))}
      {/* Eve tapping */}
      <line x1="380" y1="97" x2="380" y2="52" stroke="var(--ice)" strokeWidth="1.5" markerEnd="url(#qkd-arrow)" />
      <rect x="330" y="14" width="100" height="34" fill="var(--graphite)" stroke="var(--ice)" />
      <text x="380" y="36" textAnchor="middle" fill="var(--ice)" fontSize="12" letterSpacing="3" fontFamily="'IBM Plex Mono',monospace">EVE</text>
      {/* Alice / Bob */}
      <rect x="30" y="82" width="100" height="56" fill="var(--graphite)" stroke="var(--steel)" />
      <text x="80" y="106" textAnchor="middle" fill="var(--frost)" fontSize="12" letterSpacing="3" fontFamily="'IBM Plex Mono',monospace">ALICE</text>
      <text x="80" y="125" textAnchor="middle" fill="var(--silver)" fontSize="8.5" letterSpacing="1.5" fontFamily="'IBM Plex Mono',monospace">PREPARES</text>
      <rect x="590" y="82" width="100" height="56" fill="var(--graphite)" stroke="var(--steel)" />
      <text x="640" y="106" textAnchor="middle" fill="var(--frost)" fontSize="12" letterSpacing="3" fontFamily="'IBM Plex Mono',monospace">BOB</text>
      <text x="640" y="125" textAnchor="middle" fill="var(--silver)" fontSize="8.5" letterSpacing="1.5" fontFamily="'IBM Plex Mono',monospace">MEASURES</text>
      <text x="360" y="160" textAnchor="middle" fill="var(--silver)" fontSize="9.5" letterSpacing="2.5" fontFamily="'IBM Plex Mono',monospace">QUANTUM CHANNEL — BB84 · BKM07 · E91</text>
      {/* QBER trace: noise vs eve */}
      <line x1="130" y1="262" x2="590" y2="262" stroke="var(--steel)" />
      <polyline points="130,244 190,238 250,246 310,240 370,243 430,239 490,245 550,241 590,243" fill="none" stroke="var(--silver)" strokeWidth="1.5" />
      <polyline points="130,246 200,242 270,244 330,236 380,205 430,196 500,200 590,194" fill="none" stroke="var(--ice)" strokeWidth="2" />
      <text x="596" y="198" fill="var(--ice)" fontSize="9.5" letterSpacing="1.5" fontFamily="'IBM Plex Mono',monospace">EVE?</text>
      <text x="596" y="247" fill="var(--silver)" fontSize="9.5" letterSpacing="1.5" fontFamily="'IBM Plex Mono',monospace">NOISE</text>
      <text x="30" y="292" fill="var(--silver)" fontSize="10" letterSpacing="3" fontFamily="'IBM Plex Mono',monospace">FIG. 04 — IS THAT QBER RISE AN EAVESDROPPER, OR JUST NOISE? (SCHEMATIC)</text>
    </svg>
  );
}

function RetinaDiagram() {
  const lesions: Array<[number, number, number]> = [
    [70, 62, 5], [112, 48, 3.5], [128, 92, 6], [58, 108, 4], [96, 126, 3], [140, 66, 3],
  ];
  const eye = (cx: number, blurred: boolean) => (
    <g>
      <circle cx={cx} cy="92" r="76" fill="none" stroke="var(--steel)" strokeWidth="1.5" />
      <g filter={blurred ? 'url(#retina-blur)' : undefined} opacity={blurred ? 0.75 : 1}>
        <path d={`M${cx - 76} 92 Q ${cx - 20} 74 ${cx + 30} 88 T ${cx + 76} 78`} fill="none" stroke="var(--silver)" strokeWidth="1.5" />
        <path d={`M${cx - 76} 104 Q ${cx - 10} 116 ${cx + 40} 104 T ${cx + 76} 112`} fill="none" stroke="var(--silver)" strokeWidth="1.5" />
        <circle cx={cx + 34} cy="92" r="13" fill="none" stroke="var(--frost)" />
        {lesions.map(([dx, dy, r], i) => (
          <circle key={i} cx={cx - 76 + dx} cy={dy} r={r} fill="var(--ice)" />
        ))}
      </g>
    </g>
  );
  return (
    <svg viewBox="0 0 520 250" className="h-auto w-full" role="img" aria-label="Fundus schematic: sharp retina with visible lesions beside a blurred retina where lesions wash out">
      <defs>
        <filter id="retina-blur" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
      </defs>
      {eye(110, false)}
      {eye(380, true)}
      <text x="110" y="196" textAnchor="middle" fill="var(--frost)" fontSize="10" letterSpacing="2.5" fontFamily="'IBM Plex Mono',monospace">CLEAN — LESIONS VISIBLE</text>
      <text x="380" y="196" textAnchor="middle" fill="var(--ice)" fontSize="10" letterSpacing="2.5" fontFamily="'IBM Plex Mono',monospace">BLURRED — HARDER TO FIND</text>
      <text x="245" y="98" textAnchor="middle" fill="var(--silver)" fontSize="18">→</text>
      <text x="20" y="238" fill="var(--silver)" fontSize="10" letterSpacing="3" fontFamily="'IBM Plex Mono',monospace">FIG. 05 — BLUR ON THE LESION (SCHEMATIC)</text>
    </svg>
  );
}

function SegDiagram() {
  // coarse blocks → refined blocks, deterministic pattern
  const coarse = [0, 0, 1, 1, 0, 1, 2, 2, 1, 2, 2, 0, 1, 1, 0, 0];
  const fine = [
    0,0,0,1,1,1,0,0, 0,0,1,1,2,1,0,0, 0,1,1,2,2,2,1,0, 1,1,2,2,2,1,1,0,
    1,2,2,2,1,1,0,0, 2,2,1,1,0,0,0,1, 1,1,0,0,0,1,1,1, 0,0,0,1,1,1,0,0,
  ];
  const fill = ['var(--graphite)', 'var(--steel)', 'var(--ice)'];
  return (
    <svg viewBox="0 0 520 250" className="h-auto w-full" role="img" aria-label="Segmentation schematic: coarse land-cover blocks refined into a finer class map">
      {coarse.map((c, i) => (
        <rect key={`c${i}`} x={30 + (i % 4) * 40} y={26 + Math.floor(i / 4) * 40} width="38" height="38" fill={fill[c]} opacity={c === 2 ? 0.85 : 1} stroke="var(--obsidian)" />
      ))}
      <text x="110" y="206" textAnchor="middle" fill="var(--silver)" fontSize="10" letterSpacing="2.5" fontFamily="'IBM Plex Mono',monospace">COARSE</text>
      <text x="228" y="112" textAnchor="middle" fill="var(--silver)" fontSize="18">→</text>
      {fine.map((c, i) => (
        <rect key={`f${i}`} x={262 + (i % 8) * 28} y={26 + Math.floor(i / 8) * 20} width="26" height="18" fill={fill[c]} opacity={c === 2 ? 0.85 : 1} stroke="var(--obsidian)" />
      ))}
      <text x="374" y="206" textAnchor="middle" fill="var(--frost)" fontSize="10" letterSpacing="2.5" fontFamily="'IBM Plex Mono',monospace">REFINED CLASS MAP</text>
      <text x="20" y="238" fill="var(--silver)" fontSize="10" letterSpacing="3" fontFamily="'IBM Plex Mono',monospace">FIG. 06 — LAND COVER, CLASS BY CLASS (SCHEMATIC)</text>
    </svg>
  );
}

export default function Research() {
  const qkd = RESEARCH.find((r) => r.id === 'qkd-eve-detection')!;
  const retina = RESEARCH.find((r) => r.id === 'retinal-grading-reliability')!;
  const seg = RESEARCH.find((r) => r.id === 'segformer-deepglobe')!;

  return (
    <section
      id="research"
      data-testid="research-section"
      className="relative overflow-hidden border-t border-[var(--steel)] bg-[var(--obsidian)] py-28 text-[var(--frost)] md:py-40"
      style={{ fontFamily: "Inter, system-ui, sans-serif" }}
    >
      <div aria-hidden className="pointer-events-none absolute inset-0 opacity-[0.05] mix-blend-overlay" style={{ backgroundImage: GRAIN }} />
      <div className="relative mx-auto max-w-[1400px] px-6 md:px-12 lg:pl-16 lg:pr-28">
        <Reveal>
          <p className="font-mono2 text-[11px] tracking-[0.4em] text-[var(--silver)]">02 — RESEARCH</p>
          <h2 className="font-grotesk mt-6 text-[clamp(2.6rem,7vw,5.5rem)] font-medium uppercase leading-[0.95] tracking-tight">
            Questions,<br />
            <span className="font-instrument normal-case italic tracking-normal text-[var(--ice)]">not conclusions.</span>
          </h2>
        </Reveal>

        {/* QKD — wide */}
        <article data-testid="research-qkd" className="mt-24 border-t border-[var(--steel)] pt-14 md:mt-32">
          <div className="grid gap-12 lg:grid-cols-12">
            <Reveal className="lg:col-span-5">
              <Label>Unpublished</Label>
              <h3 className="font-grotesk mt-6 text-3xl font-medium leading-tight tracking-tight md:text-4xl">
                Can a model spot an <span className="font-instrument italic text-[var(--ice)]">eavesdropper</span> in quantum noise?
              </h3>
              <p className="mt-5 text-[15px] leading-relaxed text-[var(--silver)]">{qkd.description}</p>
              <p className="mt-5 border-l border-[var(--ice)] pl-4 text-[14px] leading-relaxed text-[var(--frost)]">
                So far, a plain QBER-only baseline matched the transferred neural models in cross-protocol tests. I am still checking where learning helps at all.
              </p>
              <p className="font-mono2 mt-7 text-[10px] uppercase tracking-[0.3em] text-[var(--silver)]">
                BB84 · BKM07 · E91 · ML/DL detection · paper in preparation
              </p>
            </Reveal>
            <Reveal delay={0.1} className="lg:col-span-7">
              <div className="border border-[var(--steel)] bg-[var(--graphite)] p-4 md:p-8">
                <QkdDiagram />
              </div>
            </Reveal>
          </div>
        </article>

        {/* Retinopathy + SegFormer */}
        <div className="mt-28 grid gap-16 border-t border-[var(--steel)] pt-14 md:mt-36 lg:grid-cols-2 lg:gap-20">
          <article data-testid="research-retina">
            <Reveal>
              <Label>Experiment</Label>
              <h3 className="font-grotesk mt-6 text-3xl font-medium leading-tight tracking-tight">
                When the image degrades, should the model still <span className="font-instrument italic text-[var(--ice)]">answer?</span>
              </h3>
              <p className="mt-5 text-[15px] leading-relaxed text-[var(--silver)]">
                A matched-control study: does a detector lose a retinal haemorrhage more often when the blur sits on it than beside it?
              </p>
              <div className="mt-9 grid grid-cols-2 border border-[var(--steel)]">
                <div className="border-r border-[var(--steel)] p-6">
                  <p className="font-grotesk text-5xl font-medium tracking-tight text-[var(--ice)] md:text-6xl">−45.4</p>
                  <p className="font-mono2 mt-3 text-[9px] uppercase leading-relaxed tracking-[0.25em] text-[var(--silver)]">
                    Points, DDR test set
                  </p>
                </div>
                <div className="p-6">
                  <p className="font-grotesk text-5xl font-medium tracking-tight md:text-6xl">−32.2</p>
                  <p className="font-mono2 mt-3 text-[9px] uppercase leading-relaxed tracking-[0.25em] text-[var(--silver)]">
                    Points, TJDR test set
                  </p>
                </div>
              </div>
              <p className="mt-4 text-[12px] italic leading-relaxed text-[var(--silver)]">
                Change in haemorrhages still detected when severe defocus is on the lesion instead of nearby, stronger detectors. The blur is synthetic; in natural repeat photographs the effect is still open. Manuscript in preparation, not peer reviewed. Himesh Soni, Aryan Venugopalan, Neil Laturkar and Arjav Geyal Bhatt.
              </p>
              <div className="mt-8 border border-[var(--steel)] bg-[var(--graphite)] p-4 md:p-6">
                <RetinaDiagram />
              </div>
            </Reveal>
          </article>

          <article data-testid="research-segformer">
            <Reveal delay={0.1}>
              <Label>Experiment</Label>
              <h3 className="font-grotesk mt-6 text-3xl font-medium leading-tight tracking-tight">
                Land cover <span className="font-instrument italic text-[var(--ice)]">from satellite images.</span>
              </h3>
              <p className="mt-5 text-[15px] leading-relaxed text-[var(--silver)]">{seg.description}</p>
              <p className="font-grotesk mt-10 text-[clamp(4.5rem,10vw,8.5rem)] font-medium leading-none tracking-tight">
                0.6598
              </p>
              <p className="font-mono2 mt-4 text-[10px] uppercase tracking-[0.35em] text-[var(--ice)]">
                mIoU — SegFormer-B0, 81 DeepGlobe images
              </p>
              <div className="mt-10 border border-[var(--steel)] bg-[var(--graphite)] p-4 md:p-6">
                <SegDiagram />
              </div>
              <p className="font-mono2 mt-7 text-[10px] uppercase tracking-[0.3em] text-[var(--silver)]">
                Semantic segmentation · satellite imagery
              </p>
            </Reveal>
          </article>
        </div>
      </div>
    </section>
  );
}
