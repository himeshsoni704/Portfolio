import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sun, Moon, Volume2, VolumeX, Wifi, LogOut, Search, Settings as SettingsIcon, Monitor, Power, Lock } from 'lucide-react';
import { WinManagerProvider, useWinMgr } from './WinManager';
import { isSoundOn, setSoundOn, playStartup, playLogout } from '../win/sounds';
import Explorer, { ProjectFileApp, ResearchLab, ExperimentApp, PhotoViewerApp, MediaPlayerApp } from './Explorer';
import { TimelineApp, SkillsApp, SettingsApp } from './apps';
import { ResumeApp, ContactApp } from './apps';
import { AppIcon, type IconKey } from '../win/icons';
import RockyChat from '../win/RockyChat';
import BootScreen, { LoginScreen } from '../BootLogin';
import { PHOTOS, FILM } from '../data/photography';
import PixelatorApp from '../sections/PixelatorApp';
import InteractiveGrass from '../components/InteractiveGrass';
import PhotoGalleryApp from './PhotoGalleryApp';
import './aero.css';

// ─────────────────────────────────────────────────────────────
// WORLD 2 — Himesh's computer. A Windows 7 / Frutiger Aero
// desktop entered through a cinematic transition. Day / Night
// modes, working taskbar + start menu, real file system.
// ─────────────────────────────────────────────────────────────

type Phase = 'boot' | 'login' | 'desktop' | 'logout';

export default function World2({ onExit }: { onExit: () => void }) {
  const [night, setNight] = useState(() => sessionStorage.getItem('himeshos-night') === '1');
  const [phase, setPhase] = useState<Phase>('boot');

  useEffect(() => {
    playStartup(); // Vista-style startup chime (respects the sound toggle)
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  useEffect(() => {
    sessionStorage.setItem('himeshos-night', night ? '1' : '0');
  }, [night]);

  // Back to Portfolio: show the Vista logout screen first, then return to
  // the world's end — Himesh's real contact details. The jump is instant
  // so the scroll never re-crosses the space act (no auto re-entry).
  const exit = () => {
    if (phase === 'logout') return;
    playLogout(); // Vista-style logout chime (respects the sound toggle)
    setPhase('logout');
    window.setTimeout(() => {
      onExit();
      window.setTimeout(() => document.getElementById('site-end')?.scrollIntoView({ behavior: 'auto' }), 60);
    }, 2000);
  };

  return (
    <div
      className={`fixed inset-0 z-[300] ${night ? 'night' : ''}`}
      data-testid="world2"
      data-mode={night ? 'night' : 'day'}
      data-phase={phase}
    >
      {phase === 'boot' && <BootScreen onDone={() => setPhase('login')} />}
      {phase === 'login' && <LoginScreen onEnter={() => setPhase('desktop')} />}
      {phase === 'desktop' && (
        <WinManagerProvider night={night} setNight={setNight} exitToPortfolio={exit}>
          <Desktop night={night} setNight={setNight} onExit={exit} />
        </WinManagerProvider>
      )}
      {phase === 'logout' && <LoggingOutScreen />}
    </div>
  );
}

/* ── desktop ─────────────────────────────────────────────── */

const DESKTOP_ICONS: Array<{ id: string; label: string; icon: IconKey }> = [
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

const PORTFOLIO_TABS: Array<{ id: string; label: string; filter?: string[] }> = [
  { id: 'all', label: '✦ All Work' },
  { id: 'built', label: '🚀 Built Projects', filter: ['computer', 'built', 'pixelator', 'experiments'] },
  { id: 'research', label: '🔬 Research & Lab', filter: ['investigating', 'computer'] },
  { id: 'career', label: '💼 Career & Skills', filter: ['timeline', 'skills', 'resume', 'contact'] },
  { id: 'media', label: '🎨 Media & Art', filter: ['pictures', 'music'] },
];

// Important icons sit in the centre, bigger. The rest form a
// second centred row underneath. Vista look otherwise unchanged.
const IMPORTANT_ORDER = ['built', 'investigating', 'resume', 'pictures', 'contact'];
const IMPORTANT_ICONS = new Set(IMPORTANT_ORDER);

function Desktop({
  night,
  setNight,
  onExit,
}: {
  night: boolean;
  setNight: (b: boolean) => void;
  onExit: () => void;
}) {
  const mgr = useWinMgr();
  const [startOpen, setStartOpen] = useState(false);
  const [ctx, setCtx] = useState<{ x: number; y: number } | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<string>('all');
  const [sound, setSound] = useState<boolean>(isSoundOn());
  const desktopRef = useRef<HTMLDivElement>(null);
  const [viewport, setViewport] = useState(() => ({
    w: typeof window !== 'undefined' ? window.innerWidth : 1440,
    h: typeof window !== 'undefined' ? window.innerHeight : 900,
  }));
  const mobile = viewport.w < 768;

  useEffect(() => {
    const onResize = () => setViewport({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const visibleIcons = useMemo(() => {
    const tab = PORTFOLIO_TABS.find((t) => t.id === activeTab);
    const list = !tab || !tab.filter ? DESKTOP_ICONS : DESKTOP_ICONS.filter((i) => tab.filter!.includes(i.id));
    const rank = (id: string) => {
      const i = IMPORTANT_ORDER.indexOf(id);
      return i === -1 ? IMPORTANT_ORDER.length : i;
    };
    return [...list].sort((a, b) => rank(a.id) - rank(b.id));
  }, [activeTab]);

  // Centred layout: important icons in a big row at the centre of
  // the usable desktop (sidebar + taskbar excluded), the rest in a
  // centred row below. On small screens, a centred grid instead.
  const iconPos = (d: { id: string }, idx: number) => {
    const important = IMPORTANT_ICONS.has(d.id);
    const sidebar = viewport.w >= 1024 ? 188 : 0;
    const usableW = viewport.w - sidebar;
    const usableH = viewport.h - 48; // taskbar
    if (viewport.w < 1024) {
      const cols = viewport.w < 560 ? 3 : 4;
      const cellW = Math.min(132, usableW / cols);
      const cellH = important ? 132 : 118;
      const row = Math.floor(idx / cols);
      const inRow = Math.min(cols, visibleIcons.length - row * cols);
      const startX = (usableW - inRow * cellW) / 2;
      return { x: startX + (idx % cols) * cellW, y: 64 + row * cellH, cellW };
    }
    const imp = visibleIcons.filter((i) => IMPORTANT_ICONS.has(i.id));
    const rest = visibleIcons.filter((i) => !IMPORTANT_ICONS.has(i.id));
    if (important) {
      const cellW = 152;
      const i = imp.findIndex((x) => x.id === d.id);
      return { x: (usableW - imp.length * cellW) / 2 + i * cellW, y: usableH * 0.3, cellW };
    }
    const cellW = 132;
    const i = rest.findIndex((x) => x.id === d.id);
    return { x: (usableW - rest.length * cellW) / 2 + i * cellW, y: usableH * 0.3 + 168, cellW };
  };

  useEffect(() => {
    const sync = () => setSound(isSoundOn());
    window.addEventListener('himeshos-sound-change', sync);
    return () => window.removeEventListener('himeshos-sound-change', sync);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setStartOpen(false);
        setCtx(null);
      }
      if ((e.key === 'n' || e.key === 'N') && !e.repeat && !(e.target instanceof HTMLInputElement) && !(e.target instanceof HTMLTextAreaElement)) {
        setNight(!night);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [night, setNight]);

  // Rocky can ask for one of a fixed set of apps (the chat validates the action).
  const openRef = useRef<(id: string) => void>(() => {});
  useEffect(() => {
    const onOpen = (e: Event) => openRef.current((e as CustomEvent<string>).detail);
    window.addEventListener('himeshos-open', onOpen);
    return () => window.removeEventListener('himeshos-open', onOpen);
  }, []);

  const openIcon = (id: string) => {
    if (id === 'pixelator') return mgr.open({ id: 'pixelator', title: 'Pixelator', icon: 'pixelator', w: 760, h: 640, render: () => <PixelatorApp /> });
    if (id === 'resume') return mgr.open({ id: 'resume', title: 'CV — Himesh Soni', icon: 'resume', w: 680, h: 600, render: () => <ResumeApp /> });
    if (id === 'contact') return mgr.open({ id: 'contact-app', title: 'Contact', icon: 'contact', w: 620, h: 560, render: () => <ContactApp /> });
    if (id === 'timeline') return mgr.open({ id: 'timeline', title: 'Himesh Timeline', icon: 'timeline', w: 560, h: 560, render: () => <TimelineApp /> });
    if (id === 'skills') return mgr.open({ id: 'skills', title: 'Skills', icon: 'skills', w: 640, h: 480, render: () => <SkillsApp /> });
    if (id === 'settings') return mgr.open({ id: 'settings', title: 'Settings', icon: 'settings', w: 560, h: 540, render: () => <SettingsApp /> });
    if (id === 'computer') return mgr.open({ id: 'computer', title: "Himesh's Computer", icon: 'computer', w: 780, h: 540, render: () => <Explorer startNodeId="computer" /> });
    if (id === 'pictures')
      return mgr.open({
        id: 'pictures',
        title: 'Windows Photo Gallery',
        icon: 'pictures',
        w: 980,
        h: 640,
        render: () => <PhotoGalleryApp />,
      });
    return mgr.open({ id, title: DESKTOP_ICONS.find((d) => d.id === id)?.label ?? id, icon: DESKTOP_ICONS.find((d) => d.id === id)?.icon ?? 'folder', w: 780, h: 540, render: () => <Explorer startNodeId={id} /> });
  };

  openRef.current = openIcon;

  return (
    <div
      ref={desktopRef}
      className={`aero-desktop absolute inset-0 overflow-hidden ${night ? 'aero-night' : ''}`}
      onContextMenu={(e) => {
        e.preventDefault();
        setCtx({ x: e.clientX, y: e.clientY });
      }}
      onClick={() => {
        setStartOpen(false);
        setCtx(null);
        setSelected(null);
      }}
    >
      {/* wallpaper — Windfall photo-real grass (Himesh's own
          AI-generated meadow, WebGL-displaced; see
          InteractiveGrass.tsx). CSS aurora sky stays behind it
          as the loading/fallback backdrop. */}
      <div className="absolute inset-0" aria-hidden="true">
        <div
          className="aero-sky aero-aurora absolute inset-0 transition-opacity duration-1000"
          style={{ opacity: night ? 0 : 1 }}
          data-testid="wallpaper-day"
        />
        <div
          className="aero-sky-night aero-aurora absolute inset-0 transition-opacity duration-1000"
          style={{ opacity: night ? 1 : 0 }}
          data-testid="wallpaper-night"
        />
        {night && (
          <>
            <div className="starfield-dark pointer-events-none absolute inset-0" aria-hidden="true" />
            <div
              className="pointer-events-none absolute right-[12%] top-[10%] h-24 w-24 rounded-full"
              style={{ background: 'radial-gradient(circle at 40% 40%, rgba(230,240,255,0.9), rgba(180,200,235,0.25) 60%, transparent 75%)', boxShadow: '0 0 60px rgba(190,215,255,0.5)' }}
              aria-hidden="true"
            />
          </>
        )}
        <InteractiveGrass
          night={night}
          className="absolute inset-0 h-full w-full"
          testId="desktop-grass"
        />
      </div>

      {/* Vista Sidebar (desktop): translucent gadget column on the
          right edge, like the real Windows Sidebar — clock gadget,
          Portfolio filter gadget, hint gadget. Below lg it collapses
          to ONE scrollable row at the top (never wraps to two rows
          over the desktop icons). */}
      <div
        className="aero-sidebar pointer-events-auto absolute right-3 top-3 z-20 hidden w-[172px] flex-col gap-3 lg:flex"
        data-testid="world2-sidebar"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="aero-gadget flex flex-col items-center rounded-[7px] px-3 py-3">
          <SidebarClock night={night} />
        </div>
        <div className="aero-gadget rounded-[7px] p-2">
          <p className="px-1.5 pb-1.5 text-[11.5px] font-semibold text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.8)]">
            Portfolio
          </p>
          <div className="flex flex-col gap-1">
            {PORTFOLIO_TABS.map((t) => {
              const active = activeTab === t.id;
              const count = t.filter
                ? DESKTOP_ICONS.filter((i) => t.filter!.includes(i.id)).length
                : DESKTOP_ICONS.length;
              return (
                <button
                  key={t.id}
                  data-testid={`portfolio-tab-${t.id}`}
                  onClick={() => {
                    setActiveTab(t.id);
                    setSelected(null);
                  }}
                  className={`flex items-center justify-between gap-1.5 rounded-[5px] px-2.5 py-1.5 text-left text-[11.5px] font-medium transition-all ${
                    active
                      ? 'border border-cyan-300/90 bg-gradient-to-b from-[#7FD4F2] to-[#2E9BD6] text-white shadow-[0_0_14px_rgba(33,150,243,0.7),inset_0_1px_0_rgba(255,255,255,0.8)]'
                      : 'border border-transparent text-white/85 hover:border-white/50 hover:bg-white/20 hover:text-white'
                  }`}
                >
                  <span className="drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">{t.label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.2 text-[9px] font-bold ${
                      active ? 'bg-white/30 text-white' : 'bg-black/35 text-white/80'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
        <div className="aero-gadget rounded-[7px] px-3 py-2 text-[11px] font-medium leading-relaxed text-white/90">
          Drag icons anywhere · double-click to open · press N for night
        </div>
        <a
          href={`${process.env.PUBLIC_URL || ''}/icons/oxygen/CREDITS.md`}
          target="_blank"
          rel="noopener noreferrer"
          className="px-1 text-center text-[9.5px] font-medium text-white/70 drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)] underline-offset-2 hover:text-white hover:underline"
        >
          Icons: KDE Oxygen (LGPL)
        </a>
      </div>

      {/* Mobile / tablet: single-row tab strip, horizontally
          scrollable, no wrap crowding the icons below. */}
      <div
        className="pointer-events-auto absolute left-2 right-2 top-2 z-20 lg:hidden"
        data-testid="world2-portfolio-tabs-mobile"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="aero-gadget aero-tab-strip flex flex-nowrap items-center gap-1 overflow-x-auto rounded-[7px] p-1">
          {PORTFOLIO_TABS.map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                data-testid={`portfolio-tab-mobile-${t.id}`}
                onClick={() => {
                  setActiveTab(t.id);
                  setSelected(null);
                }}
                className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[5px] px-2.5 py-1.5 text-[11.5px] font-medium transition-all ${
                  active
                    ? 'border border-cyan-300/90 bg-gradient-to-b from-[#7FD4F2] to-[#2E9BD6] text-white shadow-[0_0_14px_rgba(33,150,243,0.7),inset_0_1px_0_rgba(255,255,255,0.8)]'
                    : 'border border-transparent text-white/85 hover:border-white/50 hover:bg-white/20 hover:text-white'
                }`}
              >
                <span className="drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Windows Vista Movable & Bigger Desktop Icons Arranged by Portfolio Tab */}
      <div className="pointer-events-auto absolute inset-0 z-[2]" data-testid="world2-icons">
        <AnimatePresence>
          {visibleIcons.map((d, idx) => {
            const initPos = iconPos(d, idx);
            const important = IMPORTANT_ICONS.has(d.id);
            const iconPx = viewport.w < 1024 ? (important ? 72 : 60) : important ? 96 : 72;

            return (
              <motion.div
                key={`${activeTab}-${d.id}-${viewport.w < 1024 ? 's' : 'l'}`}
                initial={{ opacity: 0, scale: 0.88, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.88 }}
                transition={{ duration: 0.2 }}
                drag={!mobile}
                dragMomentum={false}
                dragElastic={0.06}
                dragConstraints={desktopRef}
                whileDrag={{ scale: 1.08, zIndex: 120, filter: 'drop-shadow(0 18px 25px rgba(0,0,0,0.7))' }}
                style={{
                  position: 'absolute',
                  left: initPos.x,
                  top: initPos.y,
                  width: initPos.cellW,
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  setSelected(d.id);
                  if (mobile) openIcon(d.id);
                }}
                onDoubleClick={(e) => {
                  e.stopPropagation();
                  if (!mobile) openIcon(d.id);
                }}
                data-testid={`world2-icon-${d.id}`}
                aria-label={`Open ${d.label}`}
                className={`aero-desktop-icon group flex min-h-[44px] cursor-pointer flex-col items-center gap-1.5 p-2.5 text-center select-none ${
                  selected === d.id ? 'is-selected' : ''
                }`}
              >
                <span
                  className="drop-shadow-[0_8px_16px_rgba(0,0,0,0.65)] transition-transform group-hover:scale-105 [&>svg]:h-full [&>svg]:w-full [&>img]:h-full [&>img]:w-full"
                  style={{ width: iconPx, height: iconPx }}
                >
                  <AppIcon name={d.icon} className="h-full w-full" />
                </span>
                <span className={`aero-icon-label font-semibold text-white line-clamp-2 leading-tight ${important ? 'text-[14px]' : 'text-[12.5px]'}`}>
                  {d.label}
                </span>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* context menu */}
      <AnimatePresence>
        {ctx && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="aero-context-menu absolute z-[2400] w-56"
            style={{ left: Math.min(ctx.x, window.innerWidth - 240), top: Math.min(ctx.y, window.innerHeight - 220) }}
            data-testid="desktop-context-menu"
          >
            {[
              { label: "Open Computer", fn: () => openIcon('computer') },
              { label: night ? 'Switch to Day mode' : 'Switch to Night mode', fn: () => setNight(!night) },
              { label: 'Open Rocky AI', fn: () => document.querySelector('[data-testid=rocky-chat-trigger]')?.dispatchEvent(new MouseEvent('click', { bubbles: true })) },
              { label: 'Back to Portfolio', fn: onExit },
            ].map((m) => (
              <button
                key={m.label}
                onClick={(e) => {
                  e.stopPropagation();
                  m.fn();
                  setCtx(null);
                }}
                className="aero-context-item block w-full py-[5px] pl-9 pr-3 text-left text-[12.5px] text-[#25384C]"
              >
                {m.label}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Windows Vista 2-Pane Start Menu */}
      <AnimatePresence>
        {startOpen && (
          <VistaStartMenu
            night={night}
            onClose={() => setStartOpen(false)}
            onOpenIcon={openIcon}
            onExit={onExit}
          />
        )}
      </AnimatePresence>

      {/* Windows Vista Aero Taskbar */}
      <motion.div
        initial={{ y: 60 }}
        animate={{ y: 0 }}
        transition={{ delay: 0.5, duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="aero-taskbar absolute inset-x-0 bottom-0 z-[1700] flex h-[48px] items-center gap-2 px-2"
        data-testid="world2-taskbar"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top 1px Vista Specular Highlight Line */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-transparent via-white/50 to-transparent" aria-hidden="true" />

        {/* Iconic Windows Vista 3D Start Orb (protrudes above taskbar) */}
        <VistaStartOrb
          isOpen={startOpen}
          onClick={(e) => {
            e.stopPropagation();
            setStartOpen((s) => !s);
          }}
        />

        <div className="mx-1 h-7 w-px bg-white/20" aria-hidden="true" />

        {/* Windows Vista Running Taskbar Tabs */}
        <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto" data-testid="world2-taskbar-apps">
          {mgr.windows.map((w) => {
            const active = w.key === mgr.activeKey && !w.min;
            return (
              <button
                key={w.key}
                data-testid={`taskbar-app-${w.id}`}
                onClick={() => mgr.toggleFromTaskbar(w.key)}
                className={`aero-task-btn group relative flex h-[36px] max-w-[190px] shrink-0 items-center gap-2 px-2.5 text-left ${active ? 'is-active' : ''} ${w.min ? 'is-min' : ''}`}
              >
                {/* Top specular highlight on tab */}
                <span aria-hidden="true" className="pointer-events-none absolute inset-x-1 top-0 h-[8px] rounded-t-[4px] bg-gradient-to-b from-white/60 to-transparent" />
                <span className="relative z-10 h-4.5 w-4.5 shrink-0 drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)] [&>svg]:h-[18px] [&>svg]:w-[18px] [&>img]:h-[18px] [&>img]:w-[18px]">
                  <AppIcon name={w.icon} />
                </span>
                {!mobile && (
                  <span className="relative z-10 truncate text-[12px] font-medium text-white/95 drop-shadow-[0_1px_2px_rgba(0,0,0,0.7)]">
                    {w.title}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Windows Vista System Tray */}
        <div className="aero-tray flex shrink-0 items-center gap-2.5 self-stretch pl-2.5 pr-1.5" data-testid="world2-tray">
          <button
            data-testid="sound-toggle"
            aria-label={sound ? 'Mute system sounds' : 'Unmute system sounds'}
            title={sound ? 'Mute system sounds' : 'Unmute system sounds'}
            onClick={(e) => {
              e.stopPropagation();
              const n = !sound;
              setSound(n);
              setSoundOn(n);
            }}
            className={`grid h-7 w-7 place-items-center rounded-md border transition-all active:scale-90 ${
              sound ? 'border-white/40 bg-white/15 text-white hover:bg-white/25' : 'border-[#E8A9A0]/60 bg-[#3A1D1D]/60 text-[#F0B5AC]'
            }`}
          >
            {sound ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
          </button>
          
          <Wifi className="h-3.5 w-3.5 text-white/85" aria-label="Network" />
          
          <button
            data-testid="night-toggle"
            aria-label={night ? 'Switch to day mode' : 'Switch to night mode'}
            onClick={(e) => {
              e.stopPropagation();
              setNight(!night);
            }}
            className={`grid h-7 w-7 place-items-center rounded-md border transition-all active:scale-90 ${
              night ? 'border-[#67C3EA]/40 bg-[#16304F]/80 text-[#BBDFF7]' : 'border-white/40 bg-white/15 text-white hover:bg-white/25'
            }`}
          >
            {night ? <Moon className="h-3 w-3" /> : <Sun className="h-3 w-3" />}
          </button>
          
          <Clock2 night={night} />

          <button
            onClick={onExit}
            aria-label="Back to portfolio"
            title="Log off & Back to Portfolio"
            data-testid="world2-exit"
            className="grid h-7 w-7 place-items-center rounded-md border border-white/30 bg-white/10 text-white transition-all hover:bg-white/25 active:scale-95"
          >
            <LogOut className="h-3.5 w-3.5" />
          </button>

          {/* Vista Show Desktop vertical bar at far right */}
          <div
            title="Show Desktop"
            onClick={() => {
              mgr.windows.forEach((w) => {
                if (!w.min) mgr.minimize(w.key);
              });
            }}
            className="ml-1 h-8 w-2 cursor-pointer rounded-r-sm border-l border-white/40 bg-white/15 hover:bg-white/35"
          />
        </div>
      </motion.div>

      {/* Rocky — floating above the desktop, bottom-right */}
      <RockyChat desktop />
    </div>
  );
}

// ── Windows Vista 3D Start Orb ──────────────────────────────

function VistaStartOrb({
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




// ── logout screen ───────────────────────────────────────────

function LoggingOutScreen() {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 z-[200] flex flex-col items-center justify-center bg-[#020a12]"
      data-testid="logout-screen"
    >
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 45%, rgba(14, 55, 95, 0.6) 0%, rgba(2, 10, 18, 0.98) 75%)',
        }}
      />
      <div className="relative z-10 flex flex-col items-center">
        <div className="h-14 w-14 animate-spin rounded-full border-4 border-cyan-400/20 border-t-cyan-400" />
        <p className="mt-6 font-display text-2xl font-light tracking-wide text-white">Logging off...</p>
        <p className="mt-2 text-sm text-[#7BA6CC]">Returning to portfolio</p>
      </div>
    </motion.div>
  );
}


// Vista Sidebar clock gadget — glass analog face, live hands.
function SidebarClock({ night }: { night: boolean }) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const iv = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(iv);
  }, []);
  const s = now.getSeconds() + now.getMilliseconds() / 1000;
  const m = now.getMinutes() + s / 60;
  const h = (now.getHours() % 12) + m / 60;
  const hand = (deg: number, len: number, w: number, color: string) => (
    <span
      aria-hidden="true"
      className="absolute rounded-full"
      style={{
        left: `calc(50% - ${w / 2}px)`,
        bottom: '50%',
        width: w,
        height: len,
        background: color,
        transform: `rotate(${deg}deg)`,
        transformOrigin: '50% 100%',
      }}
    />
  );
  return (
    <>
      <div
        className="relative h-[104px] w-[104px] rounded-full border border-white/70 shadow-[inset_0_2px_10px_rgba(255,255,255,0.65),inset_0_-8px_16px_rgba(10,50,90,0.35),0_8px_20px_rgba(2,24,52,0.45)]"
        style={{
          background: night
            ? 'radial-gradient(circle at 38% 30%, rgba(120,180,235,0.55), rgba(14,42,78,0.85) 72%)'
            : 'radial-gradient(circle at 38% 30%, rgba(255,255,255,0.95), rgba(180,222,250,0.75) 72%)',
        }}
        aria-hidden="true"
      >
        {Array.from({ length: 12 }).map((_, i) => (
          <span
            key={i}
            className="absolute left-1/2 top-1/2 h-[7px] w-[2px] rounded-full bg-[#173A5E]/70"
            style={{ transform: `translate(-50%,-50%) rotate(${i * 30}deg) translateY(-44px)` }}
          />
        ))}
        {hand(h * 30, 28, 4.5, '#173A5E')}
        {hand(m * 6, 40, 3, '#1E5B96')}
        {hand(s * 6, 44, 1.4, '#D23D14')}
        <span className="absolute left-1/2 top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/80 bg-gradient-to-b from-[#7FD4F2] to-[#1282C0]" />
        <span className="pointer-events-none absolute inset-x-3 top-1 h-8 rounded-full bg-gradient-to-b from-white/70 to-transparent" />
      </div>
      <p className="mt-2 text-[12px] font-semibold tabular-nums text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.8)]">
        {now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
      </p>
      <p className="text-[10px] font-medium text-white/80 drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
        {now.toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long' })}
      </p>
    </>
  );
}

function Clock2({ night }: { night: boolean }) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const iv = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(iv);
  }, []);
  return (
    <div className="flex flex-col items-end leading-tight select-none">
      <span className="text-[12px] font-semibold tabular-nums text-white/95 drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
        {now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
      </span>
      <span className="text-[9px] tabular-nums text-white/70">
        {now.toLocaleDateString([], { day: '2-digit', month: '2-digit', year: 'numeric' })}
      </span>
    </div>
  );
}

/* ── Windows Vista 2-Pane Start Menu ─────────────────────── */

const START_APPS: Array<{ id: string; label: string; icon: IconKey }> = [
  { id: 'computer', label: "Himesh's Computer", icon: 'computer' },
  { id: 'built', label: 'Projects', icon: 'folder-development' },
  { id: 'investigating', label: 'Research', icon: 'research' },
  { id: 'experiments', label: 'Experiments', icon: 'experiments' },
  { id: 'pixelator', label: 'Pixelator', icon: 'pixelator' },
  { id: 'pictures', label: 'Pictures', icon: 'pictures' },
  { id: 'music', label: 'Music', icon: 'music' },
  { id: 'timeline', label: 'Himesh Timeline', icon: 'timeline' },
  { id: 'skills', label: 'Skills', icon: 'skills' },
  { id: 'resume', label: 'CV', icon: 'resume' },
  { id: 'contact', label: 'Contact', icon: 'contact' },
];

function VistaStartMenu({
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
