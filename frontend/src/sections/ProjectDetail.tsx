import { useEffect } from 'react';
import { PROJECTS } from '../data/projects';
import { PROJECT_DIAGRAMS } from './Projects';

// Project detail page. Ergonomics first: 65ch text, 1.6 line
// height, sticky anchors, 44px targets, next-project card.
// Content comes only from data/projects.ts — nothing invented.

const ORDER = ['roadpulse', 'terminalai', 'indoor-rf-simulator'];

function jump(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

export default function ProjectDetail({ id }: { id: string }) {
  const project = PROJECTS.find((p) => p.id === id);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [id]);

  if (!project) {
    return (
      <main className="min-h-screen bg-[#121212] px-6 py-24 text-[#E8EBED]">
        <p className="mx-auto max-w-[65ch] leading-[1.6]">That project page does not exist.</p>
        <a href="#work" className="mx-auto mt-6 flex min-h-[44px] max-w-[65ch] items-center text-[#B8D4E5] underline">
          ← Back to projects
        </a>
      </main>
    );
  }

  const Diagram = PROJECT_DIAGRAMS[project.id];
  const idx = ORDER.indexOf(project.id);
  const nextId = ORDER[(idx + 1) % ORDER.length];
  const next = PROJECTS.find((p) => p.id === nextId)!;
  const anchors: Array<[string, string]> = [
    ['detail-overview', 'Overview'],
    ['detail-how', 'How it works'],
    ['detail-limits', 'Limits'],
    ['detail-tools', 'Tools'],
  ];

  return (
    <main data-testid={`project-detail-page-${project.id}`} className="min-h-screen bg-[#121212] text-[#E8EBED]" style={{ fontFamily: 'Inter, system-ui, sans-serif' }}>
      {/* sticky anchor bar — top on mobile, stays put on desktop */}
      <nav aria-label="Project sections" className="sticky top-0 z-40 border-b border-[#35383D] bg-[#121212]/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center gap-1 overflow-x-auto px-4 py-2 md:px-10">
          <a href="#work" data-testid="detail-back" className="flex min-h-[44px] shrink-0 items-center px-3 text-[13px] font-medium text-[#B8D4E5]">
            ← Projects
          </a>
          {anchors.map(([target, label]) => (
            <button
              key={target}
              type="button"
              onClick={() => jump(target)}
              className="min-h-[44px] shrink-0 px-3 text-[13px] text-[#A2A7AD] transition-colors hover:text-white"
            >
              {label}
            </button>
          ))}
        </div>
      </nav>

      <div className="mx-auto max-w-6xl px-6 pb-24 pt-14 md:px-10 md:pt-20">
        {/* hero header: title, one-line summary, tags, demo/code first */}
        <header>
          <p className="font-mono2 text-[11px] uppercase tracking-[0.35em] text-[#B8D4E5]">{project.category}</p>
          <h1 className="font-grotesk mt-4 text-[clamp(2.4rem,7vw,5rem)] font-medium leading-[1.02] tracking-tight">{project.title}</h1>
          <p className="mt-5 max-w-[65ch] text-[17px] leading-[1.6] text-[#C9CDD2]">{project.summary ?? project.description}</p>
          <ul className="mt-6 flex flex-wrap gap-2" aria-label="Tech stack">
            {project.technologies.map((t) => (
              <li key={t} className="border border-[#35383D] px-3 py-1.5 text-[12px] text-[#E8EBED]">{t}</li>
            ))}
          </ul>
          <div className="mt-8 flex flex-wrap gap-3">
            {project.demo ? (
              <a href={project.demo} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[44px] items-center bg-[#B8D4E5] px-6 py-3 text-[13px] font-semibold text-[#121212]">
                Live demo ↗
              </a>
            ) : (
              <span className="inline-flex min-h-[44px] items-center border border-[#35383D] px-6 py-3 text-[13px] text-[#A2A7AD]">No public demo yet</span>
            )}
            {project.github && (
              <a href={project.github} target="_blank" rel="noopener noreferrer" data-testid="detail-code" className="inline-flex min-h-[44px] items-center border border-[#B8D4E5] px-6 py-3 text-[13px] font-semibold text-[#B8D4E5] transition-colors hover:bg-[#B8D4E5] hover:text-[#121212]">
                Code on GitHub ↗
              </a>
            )}
          </div>
        </header>

        {/* overview grid */}
        <dl className="mt-14 grid grid-cols-2 gap-px border border-[#35383D] bg-[#35383D] lg:grid-cols-4">
          {[
            ['Status', project.status],
            ['Area', project.category],
            ['Main challenge', project.challenge ?? '—'],
            ['Outcome so far', project.outcome ?? '—'],
          ].map(([k, v]) => (
            <div key={k} className="bg-[#17191C] p-5">
              <dt className="font-mono2 text-[10px] uppercase tracking-[0.3em] text-[#A2A7AD]">{k}</dt>
              <dd className="mt-2 text-[14px] leading-[1.55] text-[#E8EBED]">{v}</dd>
            </div>
          ))}
        </dl>

        {project.screenshot && (
          <figure data-testid="detail-screenshot" className="mt-14">
            <img src={project.screenshot.src} alt={project.screenshot.alt} loading="lazy" className="w-full border border-[#35383D]" />
            <figcaption className="mt-3 text-[13px] leading-[1.6] text-[#A2A7AD]">{project.screenshot.caption}</figcaption>
          </figure>
        )}

        {/* media on neutral charcoal, wide container */}
        {Diagram && (
          <figure className="mt-14 border border-[#35383D] bg-[#121212] p-4 md:p-8">
            <Diagram />
            <figcaption className="mt-4 max-w-[65ch] text-[13px] leading-[1.6] text-[#A2A7AD]">
              Schematic diagram, not a screenshot. It shows how the parts connect.
            </figcaption>
          </figure>
        )}

        <div className="mt-16 grid gap-12 lg:grid-cols-[220px_1fr]">
          {/* sticky side contents on desktop */}
          <aside className="hidden lg:block">
            <div className="sticky top-24 flex flex-col items-start">
              {anchors.map(([target, label]) => (
                <button key={target} type="button" onClick={() => jump(target)} className="min-h-[44px] px-2 text-left text-[14px] text-[#A2A7AD] transition-colors hover:text-white">
                  {label}
                </button>
              ))}
            </div>
          </aside>

          <div className="min-w-0">
            <section id="detail-overview" className="scroll-mt-24">
              <h2 className="font-grotesk text-3xl font-medium tracking-tight">Overview</h2>
              <p className="mt-4 max-w-[65ch] text-[16px] leading-[1.6] text-[#C9CDD2]">
                <strong className="text-white">What it is.</strong> {project.description}
              </p>
              {project.challenge && (
                <p className="mt-4 max-w-[65ch] text-[16px] leading-[1.6] text-[#C9CDD2]">
                  <strong className="text-white">Why I built it.</strong> {project.challenge}
                </p>
              )}
            </section>

            <section id="detail-how" className="mt-14 scroll-mt-24">
              <h2 className="font-grotesk text-3xl font-medium tracking-tight">How it works</h2>
              <ol className="mt-5 max-w-[65ch] space-y-4">
                {(project.how ?? []).map((step, i) => (
                  <li key={step} className="flex gap-4 text-[16px] leading-[1.6] text-[#C9CDD2]">
                    <span className="font-mono2 mt-1 shrink-0 text-[12px] text-[#B8D4E5]">{String(i + 1).padStart(2, '0')}</span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </section>

            <section id="detail-limits" className="mt-14 scroll-mt-24">
              <h2 className="font-grotesk text-3xl font-medium tracking-tight">Limits</h2>
              <p className="mt-4 max-w-[65ch] text-[16px] leading-[1.6] text-[#C9CDD2]">
                <strong className="text-white">Honest status.</strong> {project.outcome ?? project.description}
              </p>
              {project.limitation && (
                <p className="mt-4 max-w-[65ch] border-l-2 border-[#B8D4E5] pl-4 text-[15px] leading-[1.6] text-[#C9CDD2]">{project.limitation}</p>
              )}
            </section>

            <section id="detail-tools" className="mt-14 scroll-mt-24">
              <h2 className="font-grotesk text-3xl font-medium tracking-tight">Tools</h2>
              <ul className="mt-5 flex max-w-[65ch] flex-wrap gap-2">
                {project.technologies.map((t) => (
                  <li key={t} className="border border-[#35383D] px-3 py-2 text-[13px]">{t}</li>
                ))}
              </ul>
            </section>
          </div>
        </div>

        {/* footer: back to top + next project, no dead end */}
        <footer className="mt-24 border-t border-[#35383D] pt-10">
          <button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="min-h-[44px] px-3 text-[13px] font-medium text-[#B8D4E5]"
          >
            ↑ Back to top
          </button>
          <a
            href={`#/project/${next.id}`}
            data-testid="detail-next-project"
            className="group mt-6 flex min-h-[44px] flex-wrap items-center justify-between gap-4 border border-[#35383D] bg-[#17191C] p-6 transition-colors hover:border-[#B8D4E5] md:p-8"
          >
            <span>
              <span className="font-mono2 block text-[10px] uppercase tracking-[0.35em] text-[#A2A7AD]">Next project</span>
              <span className="font-grotesk mt-2 block text-3xl font-medium tracking-tight md:text-4xl">{next.title}</span>
              <span className="mt-2 block max-w-[65ch] text-[14px] leading-[1.6] text-[#A2A7AD]">{next.summary ?? next.description}</span>
            </span>
            <span aria-hidden className="text-3xl text-[#B8D4E5] transition-transform group-hover:translate-x-1.5">→</span>
          </a>
        </footer>
      </div>
    </main>
  );
}
