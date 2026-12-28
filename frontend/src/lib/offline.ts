// Answers from the portfolio content with no AI and no server.
// Same rules as backend/offline.py (both read the same intents).
import { INTENTS, SECTIONS, type Section } from '../content';

export type Offline = { answer: string; sources: string[]; navigation: string | null };

const words = (t: string) => ` ${(t.toLowerCase().match(/[a-z0-9+#]+/g) ?? []).join(' ')} `;
const has = (message: string, phrase: string) => message.includes(words(phrase));
const same = (message: string, list: string[]) => list.some((p) => words(p) === message);

const describe = (s: Section) => {
  const extra = [s.degree, s.period, s.headline].filter(Boolean).join(' ');
  return `${s.title}. ${extra ? `${extra}. ` : ''}${s.summary}${s.status ? ` Status: ${s.status}.` : ''}`.trim();
};

export function offlineAnswer(message: string, lastTitle?: string): Offline {
  const text = words(message);
  const navigation =
    Object.entries(INTENTS.navigation as Record<string, string[]>).find(([, ps]) => ps.some((p) => has(text, p)))?.[0] ?? null;
  const reply = (found: Section[], answer: string): Offline => ({ answer, sources: found.map((s) => s.title), navigation });

  if (same(text, INTENTS.greeting))
    return reply([], "Hello. I am Rocky. Ask me about Himesh's current work, research, projects, skills or how to reach him.");

  const specific = SECTIONS.filter((s) => s.keywords?.some((k) => has(text, k))).slice(0, 2);
  if (specific.length) return reply(specific, specific.map(describe).join('\n\n'));

  if (same(text, INTENTS.vague)) {
    const prev = SECTIONS.find((s) => s.title === lastTitle);
    if (prev) return reply([prev], `${describe(prev)} ${prev.details.slice(0, 4).map((d) => `${d.title}: ${d.text}`).join(' ')}`.trim());
    return reply([], 'What are you referring to? Name a project or topic, for example the QKD research or the retinopathy project.');
  }

  for (const intent of INTENTS.intents) {
    if (!intent.phrases.some((p) => has(text, p))) continue;
    const [kind, value] = intent.answer.split(':');
    if (kind === 'section') {
      const found = SECTIONS.filter((s) => s.id === value);
      return reply(found, found.map(describe).join('\n\n'));
    }
    const found = SECTIONS.filter((s) => (kind === 'group' ? s.group : s.category) === value);
    const lines =
      kind === 'group'
        ? [value === 'current' ? 'Current work:' : 'Selected projects:', ...found.map((s) => `• ${s.title} (${s.status ?? ''})`)]
        : found.map((s) => `• ${s.title}: ${(s.skills ?? s.topics ?? []).join(', ') || s.summary}`);
    return reply(found, lines.join('\n'));
  }
  return reply([], "I don't have that in Himesh's portfolio notes. Try asking about his current work, a project, his skills, education or contact details.");
}
