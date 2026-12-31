import { useState } from 'react';
import { motion } from 'framer-motion';
import { Search, Power, Lock } from 'lucide-react';
import { AppIcon } from '../win/icons';
import { DESKTOP_ICONS } from './desktopApps';

// ── Windows Vista 3D Start Orb ──────────────────────────────

export function VistaStartOrb({
  isOpen,
  onClick,
}: {
  isOpen: boolean;
  onClick: (e: React.MouseEvent) => void;
}) {
  return (
    <button
      data-testid="world2-start-button"
      aria-label="Start"
      onClick={onClick}
      className={`aero-start-orb group relative -top-2 ml-0.5 h-[50px] w-[50px] shrink-0 rounded-full active:scale-95 ${isOpen ? 'is-open' : ''}`}
    >
      {/* 3D Glass Specular Highlight top hemisphere */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-1.5 top-0.5 h-[21px] rounded-full bg-gradient-to-b from-white/90 via-white/25 to-transparent"
      />

      {/* Windows Vista 4-colored glass pearl emblem */}
      <div className="relative mx-auto flex h-5 w-5 -skew-y-6 flex-wrap items-center justify-center gap-[2.5px] drop-shadow-[0_1px_3px_rgba(0,0,0,0.7)]">
        {/* Red: top-left */}
        <span className="h-[8.5px] w-[8.5px] rounded-tl-[4px] rounded-br-[1px] bg-gradient-to-br from-[#F2A65A] to-[#D97B29] shadow-[inset_0_1px_1px_rgba(255,255,255,0.8)]" />
        {/* Green: top-right */}
        <span className="h-[8.5px] w-[8.5px] rounded-tr-[4px] rounded-bl-[1px] bg-gradient-to-br from-[#9BD97B] to-[#4E9E3F] shadow-[inset_0_1px_1px_rgba(255,255,255,0.8)]" />
        {/* Blue: bottom-left */}
        <span className="h-[8.5px] w-[8.5px] rounded-bl-[4px] rounded-tr-[1px] bg-gradient-to-br from-[#64B5F6] to-[#1976D2] shadow-[inset_0_1px_1px_rgba(255,255,255,0.8)]" />
        {/* Yellow: bottom-right */}
        <span className="h-[8.5px] w-[8.5px] rounded-br-[4px] rounded-tl-[1px] bg-gradient-to-br from-[#F6E27A] to-[#D9B83A] shadow-[inset_0_1px_1px_rgba(255,255,255,0.8)]" />
      </div>

      {/* Bottom rim reflection */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-2.5 bottom-1 h-1.5 rounded-full bg-gradient-to-t from-white/40 to-transparent blur-[1px]"
      />
    </button>
  );
}

/* ── Windows Vista 2-Pane Start Menu ─────────────────────── */

const LONG_LABELS: Record<string, string> = { computer: "Himesh's Computer", timeline: 'Himesh Timeline' };
const START_APPS = DESKTOP_ICONS.map((a) => ({ ...a, label: LONG_LABELS[a.id] ?? a.label }));

export function VistaStartMenu({
  night,
  onClose,
  onOpenIcon,
  onExit,
}: {
  night: boolean;
  onClose: () => void;
  onOpenIcon: (id: string) => void;
  onExit: () => void;
}) {
  const [q, setQ] = useState('');
  const apps = START_APPS.filter((a) => a.label.toLowerCase().includes(q.toLowerCase()));

  const launch = (id: string) => {
    onOpenIcon(id);
    onClose();
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      exit={{ opacity: 0, y: 16, scale: 0.98 }}
      transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
      className="aero-start-menu absolute bottom-[54px] left-2 z-[1800] flex w-[min(94vw,440px)] origin-bottom-left overflow-hidden p-[7px] gap-[7px]"
      data-testid="world2-start-menu"
      onClick={(e) => e.stopPropagation()}
    >
      {/* LEFT PANE: White/Pearl with Pinned Applications & Search Bar */}
      <div className="aero-start-left flex flex-1 flex-col justify-between overflow-hidden">
        <div className="max-h-[380px] overflow-y-auto p-1">
          {apps.map((a) => (
            <button
              key={a.id}
              data-testid={`world2-start-${a.id}`}
              onClick={() => launch(a.id)}
              className="aero-start-item group flex w-full items-center gap-3 px-2.5 py-2 text-left"
            >
              <span className="h-8 w-8 shrink-0 transition-transform group-hover:scale-110 drop-shadow-[0_2px_4px_rgba(0,0,0,0.25)] [&>svg]:h-8 [&>svg]:w-8 [&>img]:h-8 [&>img]:w-8">
                <AppIcon name={a.icon} />
              </span>
              <span className="text-[13px] font-semibold text-[#183B5E]">{a.label}</span>
            </button>
          ))}
          {apps.length === 0 && (
            <p className="px-4 py-8 text-center text-[12px] text-slate-500">No programs found.</p>
          )}
        </div>

        {/* Windows Vista Iconic Search Box with Round Blue Magnifier */}
        <div className="aero-start-search mt-2 p-2">
          <div className="aero-start-search-box flex items-center gap-2 px-2 py-1">
            <input
              data-testid="world2-start-search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && apps[0]) launch(apps[0].id);
              }}
              placeholder="Start Search"
              aria-label="Start Search"
              className="w-full bg-transparent text-[12.5px] italic text-[#183B5E] placeholder:text-slate-400 outline-none"
            />
            <button
              className="grid h-5 w-5 place-items-center rounded-full bg-gradient-to-br from-[#38BDF8] to-[#0284C7] text-white shadow-sm"
              aria-label="Search"
            >
              <Search className="h-3 w-3" strokeWidth={2.5} />
            </button>
          </div>
        </div>
      </div>

      {/* RIGHT PANE: Dark Vista Aero Glass with User Profile & System Shortcuts */}
      <div
        className="aero-start-right flex w-[160px] shrink-0 flex-col justify-between p-3 text-white"
      >
        <div>
          {/* User Profile Picture Box */}
          <div className="flex flex-col items-center border-b border-white/15 pb-3">
            <div className="aero-start-user-picture relative grid h-14 w-14 place-items-center">
              <span className="text-xl font-bold text-white drop-shadow">H</span>
            </div>
            <p className="mt-2 text-xs font-bold text-white drop-shadow">Himesh Soni</p>
            <p className="font-mono text-[8px] text-cyan-200 tracking-wider">VISTA EDITION</p>
          </div>

          {/* Quick Folder Links */}
          <div className="mt-2.5 flex flex-col gap-1 text-[11.5px] text-white/90">
            {[
              { id: 'computer', label: 'Computer' },
              { id: 'built', label: 'Documents' },
              { id: 'pictures', label: 'Pictures' },
              { id: 'music', label: 'Music' },
              { id: 'settings', label: 'Control Panel' },
            ].map((link) => (
              <button
                key={link.id}
                onClick={() => launch(link.id)}
                className="aero-start-link w-full rounded px-2 py-1.5 text-left font-medium"
              >
                {link.label}
              </button>
            ))}
          </div>
        </div>

        {/* Bottom Shut Down & Lock Buttons */}
        <div className="mt-4 flex items-center justify-between border-t border-white/15 pt-2.5">
          <button
            data-testid="world2-back-to-portfolio"
            onClick={onExit}
            title="Shut Down / Back to Portfolio"
            className="flex items-center gap-1.5 rounded-md border border-red-400/50 bg-gradient-to-b from-red-500/80 to-red-700/90 px-2.5 py-1 text-[11px] font-semibold text-white shadow transition-all hover:brightness-110 active:scale-95"
          >
            <Power className="h-3 w-3" strokeWidth={2.5} />
            Shut Down
          </button>
          <button
            onClick={onClose}
            title="Lock"
            className="grid h-7 w-7 place-items-center rounded-md border border-white/30 bg-white/15 text-white transition-all hover:bg-white/25 active:scale-95"
          >
            <Lock className="h-3 w-3" strokeWidth={2.5} />
          </button>
        </div>
      </div>
    </motion.div>
  );
}
