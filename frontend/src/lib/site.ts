// ───────────────────────────────────────────────────────────
// SITE-WIDE LINKS & FACTS
// Replace any of these later — everything reads from here.
// ───────────────────────────────────────────────────────────

export const SITE = {
  name: 'Himesh Soni',
  shortName: 'HIMESH',
  role: 'Third-year Computer Science student at BITS Pilani Dubai',
  tagline: "I build things I'm curious about.",
  email: 'himeshsoni704@gmail.com',
  github: 'https://github.com/himeshsoni704',
  linkedin: 'https://ae.linkedin.com/in/himesh-soni-994326310',
  instagram: 'https://www.instagram.com/hx.cr3',
  cv: '', // path of a PDF in public/ (e.g. '/cv.pdf'); empty until one exists
  photo: '', // login picture in public/ (e.g. '/me.jpg'); empty shows a placeholder
  location: 'Dubai, UAE',
};

export const CV_REQUEST = `mailto:${SITE.email}?subject=${encodeURIComponent('CV request')}`;
