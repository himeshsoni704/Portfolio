import { useId } from 'react';

// ─────────────────────────────────────────────────────────────
// App icons — legally sourced first, invented only where no
// legal source exists.
//
// SOURCED (all keys except rocky / pixelator / bottle):
// KDE Oxygen icon theme, LGPL-3.0-or-later, glossy Vista-era
// artwork. Files live as separate SVGs in
// frontend/public/icons/oxygen/ and are loaded at runtime via
// <img> — never embedded in the bundle (LGPL artwork-library
// practice; see CREDITS.md + COPYING + LICENSES/ in that
// folder for attribution, source URLs, pinned upstream commit
// and the licence texts). Artwork is unmodified; upstream
// .svgz files were only decompressed to .svg.
//
// INVENTED (original artwork for this portfolio, drawn to the
// same Vista language — saturated glass gradients, hard top
// gloss, perspective, floor shadow):
//   rocky     — the Rocky character; no legal source exists.
//   pixelator — Himesh's own app identity.
//   bottle    — the water-bottle simulation.
// No Microsoft/Windows icon artwork is used anywhere: the
// WinVista repo's icon PNGs are archived Microsoft frames
// excluded from its MIT licence, so none were copied.
// ─────────────────────────────────────────────────────────────
export type IconKey =
  | 'intro'
  | 'computer'
  | 'folder'
  | 'folder-documents'
  | 'folder-downloads'
  | 'folder-development'
  | 'folder-video'
  | 'folder-favorites'
  | 'folder-activities'
  | 'folder-home'
  | 'research'
  | 'experiments'
  | 'engineering'
  | 'graphics'
  | 'photography'
  | 'pictures'
  | 'music'
  | 'about'
  | 'contact'
  | 'document'
  | 'skills'
  | 'resume'
  | 'timeline'
  | 'settings'
  | 'rocky'
  | 'media'
  | 'file'
  | 'viewer'
  | 'bottle'
  | 'pixelator'
  | 'calendar';

// IconKey -> Oxygen file in public/icons/oxygen/ (upstream
// scalable/ paths are listed in that folder's CREDITS.md).
const OXYGEN: Partial<Record<IconKey, string>> = {
  intro: 'user-identity.svg',
  computer: 'computer.svg',
  folder: 'folder.svg',
  'folder-documents': 'folder-documents.svg',
  'folder-downloads': 'folder-downloads.svg',
  'folder-development': 'folder-development.svg',
  'folder-video': 'folder-video.svg',
  'folder-favorites': 'folder-favorites.svg',
  'folder-activities': 'folder-activities.svg',
  'folder-home': 'user-home.svg',
  research: 'applications-science.svg',
  experiments: 'applications-utilities.svg',
  engineering: 'applications-engineering.svg',
  graphics: 'applications-graphics.svg',
  photography: 'camera-photo.svg',
  pictures: 'folder-image.svg',
  music: 'folder-sound.svg',
  about: 'preferences-desktop-user.svg',
  contact: 'office-address-book.svg',
  document: 'x-office-document.svg',
  skills: 'configure.svg',
  resume: 'application-vnd.oasis.opendocument.text.svg',
  timeline: 'view-calendar-timeline.svg',
  settings: 'preferences-system.svg',
  media: 'media-playback-start.svg',
  file: 'document-multiple.svg',
  viewer: 'image-x-generic.svg',
  calendar: 'office-calendar.svg',
};

const RIM = 'rgba(255,255,255,0.9)';
const EDGE = 'rgba(23,58,94,0.35)';

export function AppIcon({ name, className = 'h-12 w-12' }: { name: IconKey; className?: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const id = `${name}-${uid}`;
  const g = (n: string) => `url(#${n}-${id})`;

  const oxygen = OXYGEN[name];
  if (oxygen) {
    return (
      <img
        src={`${process.env.PUBLIC_URL || ''}/icons/oxygen/${oxygen}`}
        alt=""
        aria-hidden="true"
        draggable={false}
        className={`oxygen-icon object-contain ${className}`}
      />
    );
  }

  // ── invented glyphs only: rocky / pixelator / bottle ──
  return (
    <svg viewBox="0 0 96 96" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`glass-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#F2FAFF" />
          <stop offset="48%" stopColor="#C4E6FB" />
          <stop offset="52%" stopColor="#9AD2F5" />
          <stop offset="100%" stopColor="#6FB9EC" />
        </linearGradient>
        <linearGradient id={`blue-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#8FD8FF" />
          <stop offset="46%" stopColor="#38A8EE" />
          <stop offset="52%" stopColor="#1282C0" />
          <stop offset="100%" stopColor="#41B3E5" />
        </linearGradient>
        <linearGradient id={`deep-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#5E7E9C" />
          <stop offset="48%" stopColor="#33506E" />
          <stop offset="100%" stopColor="#16283C" />
        </linearGradient>
        <linearGradient id={`water-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#A5ECFF" />
          <stop offset="45%" stopColor="#2EB9E8" />
          <stop offset="100%" stopColor="#0B6FA8" />
        </linearGradient>
        <radialGradient id={`rock-${id}`} cx="0.35" cy="0.28" r="1.05">
          <stop offset="0%" stopColor="#F4F9FD" />
          <stop offset="42%" stopColor="#C3D5E6" />
          <stop offset="78%" stopColor="#7E9AB4" />
          <stop offset="100%" stopColor="#4E6A86" />
        </radialGradient>
        <linearGradient id={`gloss-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="rgba(255,255,255,0.95)" />
          <stop offset="100%" stopColor="rgba(255,255,255,0)" />
        </linearGradient>
        <filter id={`soft-${id}`} x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="2.2" />
        </filter>
      </defs>

      {/* soft floor shadow every Vista icon sits on */}
      <ellipse cx="48" cy="87" rx="29" ry="5" fill="rgba(4,28,58,0.32)" filter={`url(#soft-${id})`} />

      {name === 'bottle' && (
        <g strokeLinejoin="round">
          {/* cap + neck ring */}
          <rect x="40" y="8" width="16" height="10" rx="3" fill={g('blue')} stroke={EDGE} strokeWidth="1.4" />
          <path d="M42 10.5h12" stroke={g('gloss')} strokeWidth="3" strokeLinecap="round" />
          <rect x="38" y="18" width="20" height="5" rx="2.5" fill={g('deep')} stroke={RIM} strokeWidth="1.2" />
          {/* shoulders sweeping into a slightly tapered body (perspective) */}
          <path
            d="M41 23h14l3 9c6 3.4 9 8 9 15v30c0 5-3.4 8-8 8H37c-4.6 0-8-3-8-8V47c0-7 3-11.6 9-15z"
            fill={g('glass')}
            stroke={RIM}
            strokeWidth="2.4"
          />
          {/* water, wavy surface */}
          <path
            d="M31 52c5-3.4 11 1.6 17 0s11 1.6 17 0v25c0 3.6-2.6 6-6 6H37c-3.4 0-6-2.4-6-6z"
            fill={g('water')}
            opacity="0.92"
          />
          <path d="M31 52c5-3.4 11 1.6 17 0s11 1.6 17 0" fill="none" stroke="rgba(255,255,255,0.9)" strokeWidth="2" />
          {/* bubbles rising */}
          <circle cx="41" cy="72" r="3.2" fill="rgba(255,255,255,0.8)" />
          <circle cx="54" cy="64" r="2.3" fill="rgba(255,255,255,0.75)" />
          <circle cx="48" cy="78" r="1.7" fill="rgba(255,255,255,0.7)" />
          <circle cx="58" cy="75" r="1.4" fill="rgba(255,255,255,0.65)" />
          {/* label band */}
          <path d="M29.5 58h37v7h-37z" fill="rgba(255,255,255,0.34)" />
          {/* long glass gloss streak down the left shoulder */}
          <path d="M40 26l-6 12v34" fill="none" stroke={g('gloss')} strokeWidth="5.5" strokeLinecap="round" opacity="0.9" />
          <path d="M61 40v36" fill="none" stroke="rgba(255,255,255,0.4)" strokeWidth="3" strokeLinecap="round" />
        </g>
      )}

      {name === 'rocky' && (
        <g strokeLinejoin="round">
          {/* little legs under the rock body */}
          <path d="M34 78l-3 8h9l2-7zM62 78l3 8h-9l-2-7z" fill={g('deep')} stroke={EDGE} strokeWidth="1.2" />
          {/* faceted rock body */}
          <path
            d="M48 12c16-1 32 11 34 28 2 17-8 36-29 41-19 4.4-37-7-40-26C10 36 27 13 48 12z"
            fill={g('rock')}
            stroke={RIM}
            strokeWidth="2.4"
          />
          {/* facet shading */}
          <path d="M48 12c8 0 16 3 22 9L52 40 34 22c4-6 9-9.6 14-10z" fill="rgba(255,255,255,0.4)" />
          <path d="M82 40c2 17-8 36-29 41l-2-34z" fill="rgba(23,58,94,0.2)" />
          <path d="M13 55c3 19 21 30.4 40 26l-2-34z" fill="rgba(23,58,94,0.13)" />
          <path d="M34 22l18 18 18-19M51 47l2 34M51 47L13 55" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="1.4" />
          {/* hard top gloss + rim light */}
          <path d="M28 27c9-9 29-10 41-1" fill="none" stroke={g('gloss')} strokeWidth="7" strokeLinecap="round" />
          <ellipse cx="35" cy="25" rx="9" ry="4.6" fill="rgba(255,255,255,0.85)" transform="rotate(-18 35 25)" />
          {/* glossy eyes */}
          <ellipse cx="38" cy="54" rx="6.6" ry="8.4" fill="#0B132B" />
          <circle cx="40.6" cy="50.6" r="2.2" fill="#E0F2FE" />
          <circle cx="36" cy="58" r="1.1" fill="rgba(224,242,254,0.7)" />
          <ellipse cx="60" cy="54" rx="6.6" ry="8.4" fill="#0B132B" />
          <circle cx="62.6" cy="50.6" r="2.2" fill="#E0F2FE" />
          <circle cx="58" cy="58" r="1.1" fill="rgba(224,242,254,0.7)" />
        </g>
      )}

      {name === 'pixelator' && (
        <g strokeLinejoin="round">
          {/* glass panel, slight perspective tilt */}
          <g transform="rotate(-3 48 50)">
            <rect x="13" y="20" width="70" height="56" rx="8" fill={g('glass')} stroke={RIM} strokeWidth="2.4" />
            <rect x="13" y="20" width="70" height="16" rx="8" fill={g('gloss')} opacity="0.85" />
            <circle cx="22" cy="28" r="2.6" fill={g('blue')} stroke={RIM} strokeWidth="1" />
            <rect x="29" y="25.6" width="22" height="4.8" rx="2.4" fill="#14549E" opacity="0.65" />
            {/* pixel grid dissolving toward the corner */}
            {[0, 1, 2].map((r) =>
              [0, 1, 2, 3, 4].map((c) => {
                const dissolve = r === 0 && c > 2 ? 0.55 : r === 1 && c === 4 ? 0.75 : 1;
                return (
                  <rect
                    key={`${r}-${c}`}
                    x={21 + c * 11.6}
                    y={41 + r * 10.6}
                    width={9.8 * dissolve + 1.5}
                    height={8.6 * dissolve + 1.5}
                    rx="1.8"
                    fill={(r + c) % 3 === 0 ? '#1282C0' : (r + c) % 3 === 1 ? '#38BDF8' : '#34D399'}
                    stroke="rgba(255,255,255,0.8)"
                    strokeWidth="1"
                    opacity={0.45 + dissolve * 0.55}
                  />
                );
              })
            )}
            {/* diagonal glass sheen */}
            <path d="M20 76L52 20h13L33 76z" fill="rgba(255,255,255,0.22)" />
          </g>
          {/* pixels lifting off the panel */}
          <rect x="74" y="12" width="9" height="9" rx="2" fill="#34D399" stroke={RIM} strokeWidth="1.4" transform="rotate(14 78 16)" />
          <rect x="84" y="26" width="6.4" height="6.4" rx="1.6" fill="#38BDF8" stroke={RIM} strokeWidth="1.2" transform="rotate(-10 87 29)" />
          <rect x="66" y="6" width="5.4" height="5.4" rx="1.4" fill="#1282C0" stroke={RIM} strokeWidth="1" transform="rotate(22 69 9)" />
        </g>
      )}
    </svg>
  );
}
