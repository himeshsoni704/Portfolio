// ───────────────────────────────────────────────────────────
// SKILLS — an interactive collection. No percentage bars,
// no fake proficiency. Just what is actually in the toolkit.
// ───────────────────────────────────────────────────────────

export type SkillCategory = {
  id: string;
  title: string;
  blurb: string;
  skills: string[];
};

export const SKILL_CATEGORIES: SkillCategory[] = [
  {
    id: 'programming',
    title: 'Programming',
    blurb: 'Languages I use most',
    skills: ['Python', 'Java', 'C / C++', 'JavaScript / TypeScript'],
  },
  {
    id: 'aiml',
    title: 'AI / ML',
    blurb: 'Most of my research sits here',
    skills: ['Machine Learning', 'Deep Learning', 'Computer Vision', 'LLMs', 'RAG'],
  },
  {
    id: 'software',
    title: 'Software',
    blurb: 'Tools I build with',
    skills: ['React', 'FastAPI', 'Flask', 'MySQL', 'Git', 'Linux'],
  },
  {
    id: 'quantum',
    title: 'Quantum',
    blurb: 'Quantum tools and QKD',
    skills: ['Qiskit', 'Quantum Simulation', 'QKD'],
  },
  {
    id: 'creative',
    title: 'Creative',
    blurb: 'Photo, film and creative coding',
    skills: ['Photography', 'Filmmaking', 'DaVinci Resolve', 'Spline', 'Creative Coding'],
  },
];
