import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Minus, Maximize2, Copy, X } from 'lucide-react';
import { AppIcon, type IconKey } from '../win/icons';

// ─────────────────────────────────────────────────────────────
// WORLD 2 WINDOW MANAGER — draggable, minimizable, maximizable
// Aero windows with focus/z-order + taskbar integration.
// ─────────────────────────────────────────────────────────────

export type WinInstance = {
  key: number;
  id: string;
  title: string;
  icon: IconKey;
  w: number;
  h: number;
  x: number;
  y: number;
  min: boolean;
  max: boolean;
  z: number;
  render: () => ReactNode;
};

type WinMgr = {
  windows: WinInstance[];
  activeKey: number | null;
  open: (w: { id: string; title: string; icon: IconKey; w?: number; h?: number; render: () => ReactNode }) => void;
  close: (key: number) => void;
  minimize: (key: number) => void;
  toggleMax: (key: number) => void;
  focus: (key: number) => void;
  toggleFromTaskbar: (key: number) => void;
  night: boolean;
  setNight: (b: boolean) => void;
  exitToPortfolio: () => void;
};

const Ctx = createContext<WinMgr | null>(null);
export function useWinMgr(): WinMgr {
  const c = useContext(Ctx);
  if (!c) throw new Error('useWinMgr outside World2');
  return c;
}

export function WinManagerProvider({
  children,
  night,
  setNight,
  exitToPortfolio,
}: {
  children: ReactNode;
  night: boolean;
  setNight: (b: boolean) => void;
  exitToPortfolio: () => void;
}) {
  const [windows, setWindows] = useState<WinInstance[]>([]);
  const zCounter = useRef(100);
  const cascade = useRef(0);

  const focus = useCallback((key: number) => {
    zCounter.current += 1;
    const z = zCounter.current;
    setWindows((ws) => ws.map((w) => (w.key === key ? { ...w, z, min: false } : w)));
  }, []);

  const open: WinMgr['open'] = useCallback(
    (w) => {
      setWindows((ws) => {
        const existing = ws.find((x) => x.id === w.id);
        zCounter.current += 1;
        const z = zCounter.current;
        if (existing) return ws.map((x) => (x.key === existing.key ? { ...x, min: false, z } : x));
        const n = cascade.current++ % 6;
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const ww = Math.min(w.w ?? 760, vw - 30);
        const wh = Math.min(w.h ?? 540, vh - 130);
        return [
          ...ws,
          {
            key: z,
            id: w.id,
            title: w.title,
            icon: w.icon,
            w: ww,
            h: wh,
            x: Math.max(14, Math.min(70 + n * 38, vw - ww - 20)),
            y: Math.max(12, Math.min(40 + n * 30, vh - wh - 90)),
            min: false,
            max: false,
            z,
            render: w.render,
          },
        ];
      });
    },
    []
  );

  const close = useCallback((key: number) => setWindows((ws) => ws.filter((w) => w.key !== key)), []);
  const minimize = useCallback((key: number) => setWindows((ws) => ws.map((w) => (w.key === key ? { ...w, min: true } : w))), []);
  const toggleMax = useCallback((key: number) => setWindows((ws) => ws.map((w) => (w.key === key ? { ...w, max: !w.max } : w))), []);

  const toggleFromTaskbar = useCallback(
    (key: number) => {
      setWindows((ws) => {
        const win = ws.find((w) => w.key === key);
        if (!win) return ws;
        const topZ = Math.max(...ws.map((w) => w.z));
        if (win.min) {
          zCounter.current += 1;
          return ws.map((w) => (w.key === key ? { ...w, min: false, z: zCounter.current } : w));
        }
        if (win.z === topZ) return ws.map((w) => (w.key === key ? { ...w, min: true } : w));
        zCounter.current += 1;
        return ws.map((w) => (w.key === key ? { ...w, z: zCounter.current } : w));
      });
    },
    []
  );

  const activeKey = windows.length
    ? windows.reduce((a, b) => (!b.min && b.z > a.z ? b : a), windows[0]).key
    : null;

  return (
    <Ctx.Provider value={{ windows, activeKey, open, close, minimize, toggleMax, focus, toggleFromTaskbar, night, setNight, exitToPortfolio }}>
      {children}
      <AnimatePresence>
        {windows.map((w) => (
          <AeroAppWindow key={w.key} win={w} isActive={w.key === activeKey && !w.min} />
        ))}
      </AnimatePresence>
    </Ctx.Provider>
  );
}

function AeroAppWindow({ win, isActive }: { win: WinInstance; isActive: boolean }) {
  const { focus, close, minimize, toggleMax, night } = useWinMgr();
  const reduced = useReducedMotion();
  const [pos, setPos] = useState({ x: win.x, y: win.y });
  const mobile = window.innerWidth < 768;
  const full = mobile || win.max;
  const [size, setSize] = useState({ w: win.w + 14, h: win.h + 14 });

  return (
    <motion.div
      initial={reduced ? false : { opacity: 0, scale: 0.92, y: 26 }}
      animate={
        win.min
          ? { opacity: 0, scale: 0.78, y: 150 }
          : { opacity: 1, scale: 1, y: 0 }
      }
      exit={reduced ? undefined : { opacity: 0, scale: 0.94, y: 14 }}
      transition={{ duration: reduced ? 0 : 0.26, ease: [0.22, 1, 0.36, 1] }}
      className={`aero-frame ${isActive ? '' : 'aero-frame-inactive'} absolute flex flex-col overflow-hidden rounded-t-[8px] rounded-b-[5px] ${
        win.min ? 'pointer-events-none' : 'pointer-events-auto'
      }`}
      style={
        full
          ? { left: 8, top: 8, right: 8, bottom: 62, zIndex: win.z, visibility: win.min ? 'hidden' : 'visible', transition: `visibility 0s linear ${win.min ? '0.28s' : '0s'}` }
          : { left: pos.x, top: pos.y, width: size.w, height: size.h, zIndex: win.z, visibility: win.min ? 'hidden' : 'visible', transition: `visibility 0s linear ${win.min ? '0.28s' : '0s'}` }
      }
      onPointerDown={() => focus(win.key)}
      role="dialog"
      aria-label={win.title}
      data-testid={`win2-${win.id}`}
    >
      {/* Vista diagonal Aero reflection sheen */}
      <div
        aria-hidden="true"
        className="aero-sheen pointer-events-none absolute inset-0 z-0 opacity-50"
      />

      {/* Windows Vista Aero Titlebar */}
      <div
        className="aero-titlebar relative z-10 flex h-9 shrink-0 items-center justify-between px-2 select-none"
        style={{ cursor: full ? 'default' : 'grab' }}
        onPointerDown={startDrag}
        onDoubleClick={() => !mobile && toggleMax(win.key)}
      >
        {/* Vista specular top light glare */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[14px] bg-gradient-to-b from-white/70 to-transparent opacity-80" aria-hidden="true" />
        
        <div className="relative flex items-center gap-2 pl-1">
          <span className="h-4.5 w-4.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)] [&>svg]:h-4.5 [&>svg]:w-4.5">
            <AppIcon name={win.icon} />
          </span>
          <span className="aero-title-text max-w-[50vw] truncate text-[12.5px] font-semibold tracking-wide">
            {win.title}
          </span>
        </div>

        {/* Windows Vista Window Controls Cluster */}
        <div className="aero-caption-cluster relative">
          <WinBtn label="Minimize window" testid={`win2-${win.id}-min`} night={night} onClick={() => minimize(win.key)}>
            <Minus className="h-3.5 w-3.5" strokeWidth={2.5} />
          </WinBtn>
          <WinBtn label={win.max ? 'Restore window' : 'Maximize window'} testid={`win2-${win.id}-max`} night={night} onClick={() => !mobile && toggleMax(win.key)}>
            {win.max ? <Copy className="h-3 w-3" strokeWidth={2.5} /> : <Maximize2 className="h-3 w-3" strokeWidth={2.5} />}
          </WinBtn>
          
          {/* Iconic Windows Vista Glowing Red Close Button */}
          <button
            data-testid={`win2-${win.id}-close`}
            aria-label="Close window"
            onClick={(e) => {
              e.stopPropagation();
              close(win.key);
            }}
            className="aero-close-btn"
          >
            <X className="relative z-10 h-3.5 w-3.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]" strokeWidth={2.8} />
          </button>
        </div>
      </div>

      <div
        className={`aero-body relative z-10 mx-1.5 mb-1.5 min-h-0 flex-1 overflow-y-auto overflow-x-hidden rounded-[6px] border ${
          night ? 'aero-body-night border-[#67C3EA]/25' : 'border-white/85 bg-[#F7FBFF] text-[#25384C]'
        }`}
      >
        {win.render()}
      </div>
      {!full &&
        ['e', 's', 'se'].map((dir) => (
          <span key={dir} aria-hidden="true" className={`resize-handle resize-${dir}`} data-testid={`win2-${win.id}-resize-${dir}`} onPointerDown={(e) => startResize(e, dir)} />
        ))}
    </motion.div>
  );

  function startResize(e: React.PointerEvent, dir: string) {
    e.preventDefault();
    e.stopPropagation();
    focus(win.key);
    const sx = e.clientX;
    const sy = e.clientY;
    const start = size;
    const onMove = (ev: PointerEvent) =>
      setSize({
        w: dir.includes('e') ? Math.max(340, Math.min(start.w + ev.clientX - sx, window.innerWidth)) : start.w,
        h: dir.includes('s') ? Math.max(240, Math.min(start.h + ev.clientY - sy, window.innerHeight - 60)) : start.h,
      });
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  }

  function startDrag(e: React.PointerEvent) {
    if (full) return;
    e.preventDefault();
    focus(win.key);
    const sx = e.clientX;
    const sy = e.clientY;
    const ox = pos.x;
    const oy = pos.y;
    const onMove = (ev: PointerEvent) => {
      setPos({
        x: Math.min(Math.max(ox + ev.clientX - sx, -win.w + 140), window.innerWidth - 80),
        y: Math.min(Math.max(oy + ev.clientY - sy, 0), window.innerHeight - 120),
      });
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  }
}

function WinBtn({
  children,
  label,
  testid,
  night,
  onClick,
}: {
  children: ReactNode;
  label: string;
  testid: string;
  night: boolean;
  onClick: () => void;
}) {
  return (
    <button
      data-testid={testid}
      aria-label={label}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      className="aero-caption-btn"
    >
      <span className="relative z-10">{children}</span>
    </button>
  );
}
