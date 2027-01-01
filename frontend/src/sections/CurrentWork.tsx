import { useEffect } from 'react';
import { ABOUT, ALL_PROJECTS, AWARDS, CERTIFICATES, CURRENT, EDUCATION, SKILLS, contribution } from '../content';
import { CV_REQUEST, SITE } from '../lib/site';

// About, "Currently working on", awards, skills and education, plus the detail page for the
// research projects. All text comes from backend/knowledge/*.md.

const section = 'relative border-t border-[var(--steel)] bg-[var(--obsidian)] py-24 text-[var(--frost)] md:py-32';
const wrap = 'relative mx-auto max-w-[1400px] px-6 md:px-12 lg:pl-16 lg:pr-28';
const eyebrow = 'font-mono2 text-[11px] tracking-[0.4em] text-[var(--silver)]';
const heading = 'font-grotesk mt-6 text-[clamp(2.2rem,5vw,4rem)] font-medium uppercase leading-[0.98] tracking-tight';
const link = 'inline-flex min-h-[44px] items-center text-[13px] font-semibold text-[var(--ice)] underline-offset-4 hover:underline';

const Tags = ({ items }: { items: string[] }) => (
  <ul className="flex flex-wrap gap-2">
    {items.map((t) => (
      <li key={t} className="border border-[var(--steel)] px-3 py-1 text-[12px] text-[var(--silver)]">{t}</li>
    ))}
  </ul>
);

export default function CurrentWork() {
  return (
    <section id="now" data-testid="current-work" className={section}>
      <div className={wrap}>
        <p className={eyebrow}>NOW</p>
        <h2 className={heading}>Currently working on</h2>
        <div className="mt-12 grid gap-px border border-[var(--steel)] bg-[var(--steel)] md:grid-cols-2">
          {CURRENT.map((p) => (
            <article key={p.id} data-testid={`current-${p.id}`} className="flex flex-col gap-4 bg-[var(--obsidian)] p-6 md:p-8">
              <p className="font-mono2 text-[10px] uppercase tracking-[0.25em] text-[var(--ice)]">{p.status}</p>
              <h3 className="font-grotesk text-2xl font-medium leading-tight">{p.title}</h3>
              <p className="text-[14.5px] leading-relaxed text-[var(--silver)]">{p.summary}</p>
              <p className="text-[13.5px] leading-relaxed text-[var(--silver)]">
                <strong className="text-[var(--frost)]">My contribution: </strong>{contribution(p)}
              </p>
              <Tags items={p.tech ?? []} />
              <p className="mt-auto flex flex-wrap gap-6">
                <a className={link} href={`#/project/${p.id}`}>Read details<span className="sr-only"> about {p.title}</span> →</a>
                {p.repo && <a className={link} href={p.repo} target="_blank" rel="noopener noreferrer">Repository ↗</a>}
              </p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

export function About() {
  return (
    <section id="about" data-testid="about" className={section}>
      <div className={wrap}>
        <p className={eyebrow}>ABOUT</p>
        <h2 className={heading}>About me</h2>
        <div className="mt-10 max-w-[68ch] space-y-5 text-[15.5px] leading-relaxed text-[var(--silver)]">
          {ABOUT.summary.split('\n\n').map((t) => (
            <p key={t}>{t}</p>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Awards() {
  const lists = [
    { label: 'RECOGNITION', title: 'Awards', items: AWARDS },
    { label: 'LEARNING', title: 'Certificates', items: CERTIFICATES },
  ];
  return (
    <section id="awards" data-testid="awards" className={section}>
      <div className={`${wrap} grid gap-16 lg:grid-cols-2`}>
        {lists.map((l) => (
          <div key={l.title}>
            <p className={eyebrow}>{l.label}</p>
            <h2 className={heading}>{l.title}</h2>
            <ul className="mt-10">
              {l.items.map((a) => (
                <li key={a.id} className="border-t border-[var(--steel)] py-4">
                  <p className="font-grotesk text-[17px] font-medium">{a.title}</p>
                  <p className="mt-1 text-[14px] leading-relaxed text-[var(--silver)]">{a.summary}</p>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

export function Toolkit() {
  return (
    <section id="toolkit" data-testid="toolkit" className={section}>
      <div className={`${wrap} grid gap-16 lg:grid-cols-2`}>
        <div>
          <p className={eyebrow}>SKILLS</p>
          <h2 className={heading}>Toolkit</h2>
          <dl className="mt-10">
            {SKILLS.map((s) => (
              <div key={s.id} className="border-t border-[var(--steel)] py-4">
                <dt className="font-grotesk mb-3 text-[15px] font-medium">{s.title}</dt>
                <dd><Tags items={s.skills ?? []} /></dd>
              </div>
            ))}
          </dl>
        </div>
        <div id="education">
          <p className={eyebrow}>EDUCATION</p>
          <h2 className={heading}>Studies</h2>
          <ul className="mt-10">
            {EDUCATION.map((e) => (
              <li key={e.id} className="border-t border-[var(--steel)] py-4">
                <p className="font-grotesk text-[17px] font-medium">{e.title}</p>
                <p className="mt-1 text-[14px] leading-relaxed text-[var(--silver)]">{e.summary}</p>
              </li>
            ))}
          </ul>
          <a className={link} href={SITE.cv || CV_REQUEST}>{SITE.cv ? 'Download CV ↓' : 'Request my CV ↗'}</a>
        </div>
      </div>
    </section>
  );
}

export function WorkDetail({ id }: { id: string }) {
  const p = ALL_PROJECTS.find((x) => x.id === id)!;
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [id]);
  return (
    <main data-testid={`work-detail-${id}`} className="min-h-screen bg-[#121212] px-6 py-16 text-[#E8EBED]" style={{ fontFamily: 'Inter, system-ui, sans-serif' }}>
      <div className="mx-auto max-w-[68ch]">
        <a href="#now" className={link}>← Back</a>
        <p className="font-mono2 mt-8 text-[11px] uppercase tracking-[0.3em] text-[#B8D4E5]">{p.status}</p>
        <h1 className="font-grotesk mt-4 text-[clamp(2rem,6vw,3.5rem)] font-medium leading-[1.05]">{p.title}</h1>
        <p className="mt-5 text-[17px] leading-[1.6] text-[#C9CDD2]">{p.summary}</p>
        <div className="mt-6"><Tags items={p.tech ?? []} /></div>
        {p.details.map((d) => (
          <section key={d.title} className="mt-9 border-t border-[#35383D] pt-5">
            <h2 className="font-grotesk text-xl font-medium">{d.title}</h2>
            <p className="mt-2 text-[15px] leading-[1.65] text-[#C9CDD2]">{d.text}</p>
          </section>
        ))}
        {p.repo && (
          <p className="mt-10"><a className={link} href={p.repo} target="_blank" rel="noopener noreferrer">Repository and documentation ↗</a></p>
        )}
      </div>
    </main>
  );
}
