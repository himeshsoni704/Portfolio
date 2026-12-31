import type { IconKey } from '../win/icons';

export const DESKTOP_ICONS: Array<{ id: string; label: string; icon: IconKey }> = [
  { id: 'computer', label: 'Computer', icon: 'computer' },
  { id: 'built', label: 'Projects', icon: 'folder-development' },
  { id: 'investigating', label: 'Research', icon: 'research' },
  { id: 'experiments', label: 'Experiments', icon: 'experiments' },
  { id: 'pixelator', label: 'Pixelator', icon: 'pixelator' },
  { id: 'pictures', label: 'Pictures', icon: 'pictures' },
  { id: 'music', label: 'Music', icon: 'music' },
  { id: 'timeline', label: 'Timeline', icon: 'timeline' },
  { id: 'skills', label: 'Skills', icon: 'skills' },
  { id: 'resume', label: 'CV', icon: 'resume' },
  { id: 'contact', label: 'Contact', icon: 'contact' },
];

// Important icons sit in the centre, bigger. The rest form a
// second centred row underneath.
export const IMPORTANT_ORDER = ['built', 'investigating', 'resume', 'pictures', 'contact'];
