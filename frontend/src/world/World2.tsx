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
import AuroraWallpaper from '../components/AuroraWallpaper';
import ClockGadget, { useNow } from './ClockGadget';
import { VistaStartMenu, VistaStartOrb } from './StartMenu';
import { DESKTOP_ICONS, IMPORTANT_ORDER } from './desktopApps';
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
    const rank = (id: string) => {
      const i = IMPORTANT_ORDER.indexOf(id);
      return i === -1 ? IMPORTANT_ORDER.length : i;
    };
    return [...DESKTOP_ICONS].sort((a, b) => rank(a.id) - rank(b.id));
  }, []);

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
      {/* wallpaper — animated aurora, with stars and a moon at night */}
      <div className="absolute inset-0" aria-hidden="true">
        <AuroraWallpaper night={night} />
        {night && (
          <>
            <div className="starfield-dark pointer-events-none absolute inset-0" />
            <div
              className="pointer-events-none absolute right-[12%] top-[10%] h-24 w-24 rounded-full"
              style={{ background: 'radial-gradient(circle at 40% 40%, rgba(230,240,255,0.9), rgba(180,200,235,0.25) 60%, transparent 75%)', boxShadow: '0 0 60px rgba(190,215,255,0.5)' }}
            />
          </>
        )}
      </div>

      {/* Vista Sidebar: the clock widget, on wide screens */}
      <div
        className="pointer-events-auto absolute right-3 top-3 z-20 hidden w-[172px] lg:block"
        data-testid="world2-sidebar"
        onClick={(e) => e.stopPropagation()}
      >
        <ClockGadget />
      </div>

      {/* Windows Vista Movable & Bigger Desktop Icons Arranged */}
      <div className="pointer-events-auto absolute inset-0 z-[2]" data-testid="world2-icons">
        <AnimatePresence>
          {visibleIcons.map((d, idx) => {
            const initPos = iconPos(d, idx);
            const important = IMPORTANT_ICONS.has(d.id);
            const iconPx = viewport.w < 1024 ? (important ? 72 : 60) : important ? 96 : 72;

            return (
              <motion.div
                key={`${d.id}-${viewport.w < 1024 ? 's' : 'l'}`}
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
          
          <TaskbarClock />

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


function TaskbarClock() {
  const now = useNow();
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
