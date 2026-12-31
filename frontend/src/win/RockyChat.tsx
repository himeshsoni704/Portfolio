import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Send, X } from 'lucide-react';
import { useRocky } from '../lib/useRocky';
import TypedText from './TypedText';
import type { Mood } from './RockyStage';

const RockyStage = lazy(() => import('./RockyStage'));

const SUGGESTIONS = [
  'Who is Himesh?',
  'What is he researching?',
  'Tell me about his QKD project',
  'What has he built?',
  "What's Pixelator?",
  'What is currently ongoing?',
];

const GREETING = "Amaze. You're looking around. I'm Rocky. I live on this site and I know a few things about Himesh. Ask me.";

// Portrait = the real-model ball sprite, same Rocky as everywhere else.
// Animated: the ball rolls/bobs continuously (CSS in index.css) and
// crossfades to the wave sprite; `merge` (0..1) is how far the big
// scroll Rocky has merged into this portrait at the page bottom —
// the portrait swells slightly to take him in, then pulses + waves.
function Portrait({
  size,
  waving,
  merge = 0,
  pulseKey = 0,
  target,
  mood,
}: {
  size: number;
  waving?: boolean;
  merge?: number;
  pulseKey?: number;
  target?: boolean;
  mood?: Mood; // set on the circles that show the live model
}) {
  const [live, setLive] = useState(false);
  useEffect(() => {
    if (!mood) setLive(false);
  }, [mood]);
  return (
    <span
      aria-hidden="true"
      {...(target ? { 'data-rocky-chat-portrait': true, 'data-merge': merge.toFixed(2) } : {})}
      className="relative block shrink-0"
      style={{
        width: size,
        height: size,
        transform: `scale(${(1 + merge * 0.14).toFixed(3)})`,
        transition: 'transform 120ms linear',
      }}
    >
      <span
        key={pulseKey}
        className={`relative block h-full w-full overflow-hidden rounded-full ${pulseKey > 0 ? 'rocky-merge-pulse' : ''}`}
        style={{
          border: `1px solid ${merge > 0.02 ? 'var(--ice, #B8D4E5)' : 'var(--steel, #35383D)'}`,
          background: live ? 'radial-gradient(circle at 40% 30%, #ffffff, #c3c9cf 90%)' : 'var(--graphite, #151719)',
        }}
      >
        <img
          src="/rocky/rocky-ball-idle.webp"
          alt=""
          draggable={false}
          className="absolute inset-0 h-full w-full object-cover transition-opacity duration-300"
          style={{ opacity: live || waving ? 0 : 1 }}
        />
        <img
          src="/rocky/rocky-ball-wave.webp"
          alt=""
          draggable={false}
          className="absolute inset-0 h-full w-full object-cover transition-opacity duration-300"
          style={{ opacity: !live && waving ? 1 : 0 }}
        />
        {mood && (
          <span className="absolute inset-0">
            <Suspense fallback={null}>
              <RockyStage mood={mood} onReady={() => setLive(true)} />
            </Suspense>
          </span>
        )}
      </span>
    </span>
  );
}

// ─────────────────────────────────────────────────────────────
// ROCKY AI — editorial v2. Small circular portrait bottom-
// right with a typewriter teaser (no online pill), dark-glass
// sharp-corner panel. Knowledge/functionality unchanged:
// backend /api/rocky with local demo fallback; never invents
// information about Himesh.
// ─────────────────────────────────────────────────────────────

export default function RockyChat({ desktop = false }: { desktop?: boolean }) {
  const [open, setOpen] = useState(false);
  const { messages, typing, send: ask, clear, cancel, fromNotes, remember, toggleRemember } = useRocky(desktop, GREETING);
  const [input, setInput] = useState('');
  const [wave, setWave] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  // chosen panel size (tablet and desktop); null = the default 380×540
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const resizeTo = (w: number, h: number) =>
    setSize({
      w: Math.round(Math.max(320, Math.min(w, window.innerWidth - 40))),
      h: Math.round(Math.max(380, Math.min(h, window.innerHeight - 40))),
    });
  // the panel is pinned bottom-right, so its top-left corner is the handle
  const startResize = (e: React.PointerEvent) => {
    const box = panelRef.current;
    if (!box || e.button !== 0) return;
    e.preventDefault();
    const from = { x: e.clientX, y: e.clientY, w: box.offsetWidth, h: box.offsetHeight };
    const move = (ev: PointerEvent) => resizeTo(from.w + from.x - ev.clientX, from.h + from.y - ev.clientY);
    const stop = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', stop);
      window.removeEventListener('pointercancel', stop);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', stop);
    window.addEventListener('pointercancel', stop);
  };
  const resizeByKey = (e: React.KeyboardEvent) => {
    const box = panelRef.current;
    const step: Record<string, [number, number]> = { ArrowLeft: [24, 0], ArrowRight: [-24, 0], ArrowUp: [0, 24], ArrowDown: [0, -24] };
    if (!box || !step[e.key]) return;
    e.preventDefault();
    resizeTo(box.offsetWidth + step[e.key][0], box.offsetHeight + step[e.key][1]);
  };
  const inputRef = useRef<HTMLInputElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  // what Rocky at the laptop is doing
  const [userTyping, setUserTyping] = useState(false);
  const [revealing, setRevealing] = useState(false);
  const [greetWave, setGreetWave] = useState(false);
  const typingTimer = useRef<number>();
  const waveTimers = useRef<number[]>([]);
  const lastReply = useRef<object>();
  const pauseThenWave = () => {
    waveTimers.current.forEach(window.clearTimeout);
    setGreetWave(false);
    waveTimers.current = [window.setTimeout(() => setGreetWave(true), 600), window.setTimeout(() => setGreetWave(false), 2700)];
  };
  const onType = (value: string) => {
    setInput(value);
    waveTimers.current.forEach(window.clearTimeout);
    setGreetWave(false);
    setUserTyping(true);
    window.clearTimeout(typingTimer.current);
    typingTimer.current = window.setTimeout(() => setUserTyping(false), 900);
  };
  const mood: Mood = typing ? 'think' : revealing || userTyping ? 'type' : greetWave ? 'wave' : 'idle';

  // wave on opening, and now and then while nothing is happening
  useEffect(() => {
    if (!open) {
      setRevealing(false);
      return;
    }
    pauseThenWave();
    const again = window.setInterval(pauseThenWave, 12000);
    return () => {
      window.clearInterval(again);
      waveTimers.current.forEach(window.clearTimeout);
    };
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  // a new reply from Rocky starts typing itself out
  const newest = messages[messages.length - 1];
  useEffect(() => {
    if (messages.length > 1 && newest.role === 'rocky' && lastReply.current !== newest) {
      lastReply.current = newest;
      setRevealing(!window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    }
  }, [newest, messages.length]);
  const followText = () => {
    const box = scrollRef.current;
    if (box) box.scrollTop = box.scrollHeight;
  };

  const send = (text: string) => {
    if (!text.trim() || typing) return;
    setInput('');
    setUserTyping(false);
    ask(text);
  };

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, typing]);

  useEffect(() => {
    if (!open) return;
    setWave(true);
    const t = setTimeout(() => setWave(false), 1600);
    inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => { clearTimeout(t); window.removeEventListener('keydown', onKey); };
  }, [open]);

  const [hoverLauncher, setHoverLauncher] = useState(false);

  // Launcher typewriter teaser, cycling through suggestions.
  const [typed, setTyped] = useState('');
  useEffect(() => {
    if (open) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setTyped('Ask Rocky anything…');
      return;
    }
    const prompts = ['Ask Rocky anything…', ...SUGGESTIONS];
    let pi = 0;
    let ci = 0;
    let deleting = false;
    let timer: ReturnType<typeof setTimeout>;
    const step = () => {
      const full = prompts[pi % prompts.length];
      if (!deleting) {
        ci += 1;
        setTyped(full.slice(0, ci));
        if (ci >= full.length) {
          deleting = true;
          timer = setTimeout(step, 2100);
          return;
        }
        timer = setTimeout(step, 52);
      } else {
        ci -= 1;
        setTyped(full.slice(0, ci));
        if (ci <= 0) {
          deleting = false;
          pi += 1;
          timer = setTimeout(step, 380);
          return;
        }
        timer = setTimeout(step, 24);
      }
    };
    timer = setTimeout(step, 900);
    return () => clearTimeout(timer);
  }, [open]);

  // periodic wave so the portrait keeps a little life
  const [launcherWave, setLauncherWave] = useState(false);
  useEffect(() => {
    if (open) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const cycle = setInterval(() => {
      setLauncherWave(true);
      setTimeout(() => setLauncherWave(false), 1800);
    }, 5200);
    return () => clearInterval(cycle);
  }, [open]);

  // Big Rocky merging in at the page bottom (see XenoniteRocky):
  // swell as he lands, then pulse + wave once he's fully in.
  const [mergeAmt, setMergeAmt] = useState(0);
  const [mergePulse, setMergePulse] = useState(0);
  const mergedRef = useRef(false);
  useEffect(() => {
    const onMerge = (e: Event) => {
      const m = (e as CustomEvent<{ merge: number }>).detail?.merge ?? 0;
      setMergeAmt(m);
      if (m >= 0.98 && !mergedRef.current) {
        mergedRef.current = true;
        setMergePulse((k) => k + 1);
        setLauncherWave(true);
        setTimeout(() => setLauncherWave(false), 2000);
      } else if (m < 0.9) {
        mergedRef.current = false;
      }
    };
    window.addEventListener('rocky-merge', onMerge);
    return () => window.removeEventListener('rocky-merge', onMerge);
  }, []);


  return (
    <>
      {/* floating launcher — circular portrait + typewriter teaser */}
      <motion.button
        ref={triggerRef}
        type="button"
        data-testid="rocky-chat-trigger"
        onClick={() => setOpen(true)}
        onMouseEnter={() => setHoverLauncher(true)}
        onMouseLeave={() => setHoverLauncher(false)}
        aria-label="Open Rocky AI chat"
        aria-haspopup="dialog"
        aria-expanded={open}
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: open ? 0 : 1, y: open ? 16 : 0, pointerEvents: open ? 'none' : 'auto' }}
        transition={{ delay: open ? 0 : 0.9, duration: 0.45 }}
        className={`fixed ${desktop ? 'bottom-[60px]' : 'bottom-5'} right-5 z-[150] flex items-center gap-3 text-left`}
        style={{ filter: 'drop-shadow(0 10px 28px rgba(0,0,0,0.55))' }}
      >
        <span
          className={`font-mono2 hidden max-w-[210px] text-right text-[11px] leading-snug ${desktop ? '' : 'sm:block'}`}
          style={{ color: 'var(--silver, #A2A7AD)', textShadow: '0 1px 10px rgba(11,12,14,0.9)' }}
          data-testid="rocky-typing-prompt"
          aria-hidden="true"
        >
          {typed}
          <span
            className="ml-0.5 inline-block h-[11px] w-[6px] translate-y-[1px] animate-pulse"
            style={{ background: 'var(--ice, #B8D4E5)' }}
          />
        </span>
        <Portrait
          size={desktop ? 56 : 72}
          mood={open ? undefined : hoverLauncher || launcherWave ? 'wave' : 'idle'}
          waving={hoverLauncher || launcherWave}
          merge={mergeAmt}
          pulseKey={mergePulse}
          target
        />
      </motion.button>

      <AnimatePresence>
        {open && (
          <motion.div
            ref={panelRef}
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 18 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className="fixed inset-x-3 bottom-4 z-[155] flex h-[68dvh] flex-col overflow-hidden sm:inset-x-auto sm:bottom-5 sm:right-5 sm:h-[var(--chat-h,540px)] sm:max-h-[var(--chat-max,76dvh)] sm:w-[var(--chat-w,380px)]"
            style={{
              background: 'linear-gradient(165deg, rgba(21,23,25,0.92), rgba(11,12,14,0.94))',
              backdropFilter: 'blur(22px) saturate(1.2)',
              WebkitBackdropFilter: 'blur(22px) saturate(1.2)',
              border: '1px solid var(--steel, #35383D)',
              boxShadow: '0 40px 90px rgba(0,0,0,0.65)',
              color: 'var(--frost, #E8EBED)',
              ...(size && ({ '--chat-w': `${size.w}px`, '--chat-h': `${size.h}px`, '--chat-max': 'calc(100dvh - 40px)' } as Record<string, string>)),
            }}
            role="dialog"
            aria-modal="false"
            aria-label="Rocky AI chat"
            data-testid="rocky-chat-window"
          >
            <button
              type="button"
              data-testid="rocky-chat-resize"
              onPointerDown={startResize}
              onKeyDown={resizeByKey}
              aria-label="Resize chat (drag, or use the arrow keys)"
              className="absolute left-0 top-0 z-10 hidden h-6 w-6 cursor-nwse-resize touch-none sm:block"
            >
              <span aria-hidden="true" className="absolute left-1 top-1 h-2.5 w-2.5 border-l-2 border-t-2 border-[var(--silver,#A2A7AD)]" />
            </button>
            {/* header */}
            <div
              className="flex shrink-0 items-center justify-between px-4 py-3"
              style={{ borderBottom: '1px solid var(--steel, #35383D)' }}
            >
              <div className="flex items-center gap-3">
                <Portrait size={64} mood={mood} waving={wave} />
                <span>
                  <span className="font-grotesk block text-[14px] font-medium leading-none">Rocky</span>
                  <span
                    className="font-mono2 mt-1 block text-[9px] uppercase tracking-[0.26em]"
                    style={{ color: 'var(--silver, #A2A7AD)' }}
                  >
                    AI companion
                  </span>
                </span>
              </div>
              <button
                type="button"
                data-testid="rocky-chat-clear"
                onClick={() => { clear(); setRevealing(false); pauseThenWave(); }}
                className="font-mono2 ml-auto mr-2 h-8 px-2 text-[9px] uppercase tracking-[0.2em] hover:bg-white/[0.07]"
                style={{ border: '1px solid var(--steel, #35383D)', color: 'var(--silver, #A2A7AD)' }}
              >
                Clear
              </button>
              <button
                type="button"
                data-testid="rocky-chat-close"
                onClick={() => { setOpen(false); triggerRef.current?.focus(); }}
                aria-label="Close Rocky chat"
                className="grid h-8 w-8 place-items-center transition-colors hover:bg-white/[0.07]"
                style={{ border: '1px solid var(--steel, #35383D)', color: 'var(--frost, #E8EBED)' }}
              >
                <X className="h-3.5 w-3.5" strokeWidth={2.5} />
              </button>
            </div>

            {/* messages */}
            <div
              ref={scrollRef}
              className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-4"
              data-testid="rocky-messages"
              aria-live="polite"
            >
              {messages.map((m, i) => (
                <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'items-end gap-2'}`}>
                  {m.role === 'rocky' && <Portrait size={26} />}
                  <div
                    className="max-w-[82%] px-3.5 py-2.5 text-[13px] leading-relaxed"
                    style={
                      m.role === 'user'
                        ? { background: 'var(--frost, #E8EBED)', color: 'var(--obsidian, #0B0C0E)' }
                        : {
                            background: 'rgba(232,235,237,0.05)',
                            border: '1px solid var(--steel, #35383D)',
                            color: 'var(--frost, #E8EBED)',
                          }
                    }
                  >
                    <span className="whitespace-pre-line break-words">
                      {m.role === 'rocky' && i > 0 && i === messages.length - 1 ? (
                        <TypedText key={m.text} text={m.text} onStep={followText} onDone={() => { setRevealing(false); pauseThenWave(); }} />
                      ) : (
                        m.text
                      )}
                    </span>
                    {!!m.sources?.length && (
                      <span className="mt-1.5 block text-[11px] opacity-70" data-testid="rocky-sources">Source: {m.sources.join('; ')}</span>
                    )}
                    {m.notice && <span className="mt-1.5 block text-[11px] italic opacity-70">{m.notice}</span>}
                    {m.label && (
                      <span className="font-mono2 mt-1.5 block text-[8px] uppercase tracking-[0.26em] opacity-70">{m.label}</span>
                    )}
                    {m.retry && i === messages.length - 1 && !typing && (
                      <span className="mt-2 flex gap-4 text-[12px] font-semibold underline">
                        <button type="button" onClick={() => send(m.retry!)}>Retry</button>
                        <button type="button" onClick={() => fromNotes(m.retry!)}>Answer from portfolio notes</button>
                      </span>
                    )}
                  </div>
                </div>
              ))}
              {typing && (
                <div className="flex items-end gap-2" role="status" aria-label="Rocky is typing">
                  <Portrait size={26} />
                  <div
                    className="px-4 py-3"
                    style={{ background: 'rgba(232,235,237,0.05)', border: '1px solid var(--steel, #35383D)' }}
                  >
                    <div className="flex gap-1.5">
                      {[0, 1, 2].map((d) => (
                        <span
                          key={d}
                          className="h-1.5 w-1.5 animate-pulse rounded-full"
                          style={{ background: 'var(--ice, #B8D4E5)', animationDelay: `${d * 0.2}s` }}
                        />
                      ))}
                    </div>
                  </div>
                  <button type="button" data-testid="rocky-chat-cancel" onClick={cancel} className="text-[12px] underline opacity-80">Cancel</button>
                </div>
              )}
            </div>

            {/* suggestions */}
            {messages.length <= 1 && !typing && (
              <div className="flex flex-wrap gap-1.5 px-4 pb-3" data-testid="rocky-suggestions">
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    data-testid={`rocky-chip-${s.slice(0, 14).toLowerCase().replace(/[^a-z]+/g, '-')}`}
                    onClick={() => send(s)}
                    className="font-mono2 px-2.5 py-1.5 text-[10px] uppercase tracking-[0.14em] transition-colors hover:border-[var(--ice,#B8D4E5)] hover:text-[var(--ice,#B8D4E5)]"
                    style={{ border: '1px solid var(--steel, #35383D)', color: 'var(--silver, #A2A7AD)' }}
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}

            {/* input */}
            <form
              className="flex items-center gap-2 p-3"
              style={{ borderTop: '1px solid var(--steel, #35383D)' }}
              onSubmit={(e) => {
                e.preventDefault();
                send(input);
              }}
            >
              <input
                ref={inputRef}
                data-testid="rocky-chat-input"
                value={input}
                onChange={(e) => onType(e.target.value)}
                placeholder="Ask Rocky something…"
                aria-label="Ask Rocky"
                className="min-w-0 flex-1 bg-transparent px-3.5 py-2.5 text-[13px] outline-none placeholder:opacity-40 focus:border-[var(--ice,#B8D4E5)]"
                style={{
                  border: '1px solid var(--steel, #35383D)',
                  color: 'var(--frost, #E8EBED)',
                }}
              />
              <button
                type="submit"
                data-testid="rocky-chat-submit"
                aria-label="Send message to Rocky"
                disabled={typing || !input.trim()}
                className="grid h-10 w-10 shrink-0 place-items-center transition-opacity disabled:opacity-35"
                style={{ background: 'var(--frost, #E8EBED)', color: 'var(--obsidian, #0B0C0E)' }}
              >
                <Send className="h-4 w-4" />
              </button>
            </form>
            <div className="px-3 pb-2.5 text-[10px] leading-snug" style={{ color: 'var(--silver, #A2A7AD)' }} data-testid="rocky-privacy">
              <p>Messages may be processed by Google Gemini and a separate safety model. The server keeps recent messages in memory for up to an hour and does not save the conversation. Please do not share personal details.</p>
              <label className="mt-1 flex cursor-pointer items-center gap-2">
                <input type="checkbox" checked={remember} onChange={(e) => toggleRemember(e.target.checked)} />
                Remember topics and answer length for 30 days
              </label>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
