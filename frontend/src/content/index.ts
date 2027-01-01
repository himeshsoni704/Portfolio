// Typed access to the generated content. Edit backend/knowledge/*.md, then run
// `python knowledge.py` in backend/. Never edit portfolio.json by hand.
import data from './portfolio.json';

export type Detail = { title: string; text: string };
export type Section = {
  id: string; file: string; title: string; summary: string; category: string; details: Detail[];
  group?: string; lab?: string; status?: string; tech?: string[]; repo?: string; keywords?: string[];
  skills?: string[]; topics?: string[]; degree?: string; period?: string; headline?: string;
  currently?: string; motto?: string; location?: string; email?: string; github?: string;
  linkedin?: string; instagram?: string; cv?: string;
};

export const SECTIONS = data.sections as unknown as Section[];
export const INTENTS = data.intents;

export const byId = (id: string) => SECTIONS.find((s) => s.id === id)!;
const inFile = (file: string) => SECTIONS.filter((s) => s.file === file);
export const contribution = (s: Section) => s.details.find((d) => d.title === 'Contribution')?.text ?? '';

export const PROFILE = byId('profile');
export const ABOUT = byId('about');
export const COMMUNITY = byId('community');
export const CONTACT = byId('contact');
export const CREATIVE = byId('photography');
export const EDUCATION = inFile('education.md');
export const INTERESTS = inFile('research.md');
export const SKILLS = inFile('skills.md');
export const AWARDS = inFile('achievements.md').filter((s) => s.group === 'award');
export const CERTIFICATES = inFile('achievements.md').filter((s) => s.group === 'certificate');
export const ALL_PROJECTS = [...inFile('active_projects.md'), ...inFile('completed_projects.md')];
export const CURRENT = ALL_PROJECTS.filter((p) => p.group === 'current');
export const SELECTED = ALL_PROJECTS.filter((p) => p.group === 'selected');
export const PROTOTYPES = ALL_PROJECTS.filter((p) => p.group === 'prototype');
export const LAB = ALL_PROJECTS.filter((p) => p.lab === 'yes');
