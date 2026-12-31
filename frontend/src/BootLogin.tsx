import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, User } from 'lucide-react';
import { toast } from 'sonner';
import AuroraWallpaper from './components/AuroraWallpaper';
import { SITE } from './lib/site';

// ─────────────────────────────────────────────────────────────
// BOOT — Vista-inspired startup. Dark screen, subtle glow,
// tiny progress bar. Short and skippable.
// ─────────────────────────────────────────────────────────────

export default function BootScreen({ onDone }: { onDone: () => void }) {
  const [p, setP] = useState(0);
  const reduced =
    typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  useEffect(() => {
    if (reduced) {
      const t = setTimeout(onDone, 400);
      return () => clearTimeout(t);
    }
    const iv = setInterval(() => setP((v) => Math.min(v + 3 + Math.random() * 7, 100)), 85);
    const t = setTimeout(onDone, 2100);
    return () => {
      clearInterval(iv);
      clearTimeout(t);
    };
  }, [onDone, reduced]);

  return (
    <motion.div
      exit={{ opacity: 0 }}
      transition={{ duration: 0.6 }}
      onClick={onDone}
      className="fixed inset-0 z-[200] flex cursor-pointer flex-col items-center justify-center bg-[#020a12]"
      data-testid="boot-screen"
    >
      {/* soft vista glow */}
      <div
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(700px 420px at 50% 58%, rgba(14,165,233,0.16), transparent 70%), radial-gradient(900px 500px at 50% 110%, rgba(16,185,129,0.10), transparent 70%)',
        }}
      />
      <motion.p
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.8 }}
        className="relative font-display text-2xl font-light tracking-[0.35em] text-[#BFE3F7]"
      >
        Starting<span className="text-[#38BDF8]">...</span>
      </motion.p>

      {/* vista-style bottom progress */}
      <div className="absolute bottom-16 flex w-56 items-center gap-3">
        <div className="h-[5px] flex-1 overflow-hidden rounded-full bg-white/8">
          <div
            className="h-full rounded-full transition-all duration-200"
            style={{
              width: `${p}%`,
              background: 'linear-gradient(90deg, #34D399, #38BDF8)',
              boxShadow: '0 0 12px rgba(52,211,153,0.7)',
            }}
          />
        </div>
      </div>
      <p className="absolute bottom-9 font-mono text-[8.5px] tracking-[0.3em] text-[#33566E]">
        CLICK TO SKIP
      </p>
    </motion.div>
  );
}

// ─────────────────────────────────────────────────────────────
// LOGIN — Vista-style glass welcome on the aurora: picture tile,
// Username/Password, blue arrow. Any password works (guest).
// ─────────────────────────────────────────────────────────────

const FIELD =
  'rounded-[6px] border border-white/55 bg-white/20 px-3 py-1.5 text-[13px] text-white placeholder:text-white/75 shadow-[inset_0_1px_3px_rgba(0,30,50,0.35)] backdrop-blur-md outline-none focus:border-white focus:bg-white/30';

export function LoginScreen({ onEnter }: { onEnter: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter') onEnter();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onEnter]);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.06, filter: 'blur(8px)' }}
      transition={{ duration: 0.55 }}
      className="fixed inset-0 z-[190] flex flex-col items-center justify-center overflow-hidden"
      data-testid="login-screen"
    >
      <AuroraWallpaper />

      <motion.div
        initial={{ y: 24, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.1, duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        className="relative mx-4 flex flex-col items-center overflow-hidden rounded-[22px] border border-white/45 bg-white/10 px-7 py-8 shadow-[0_30px_80px_rgba(2,30,50,0.45),inset_0_1px_0_rgba(255,255,255,0.85),inset_0_0_30px_rgba(255,255,255,0.14)] backdrop-blur-2xl backdrop-saturate-150 [text-shadow:0_1px_3px_rgba(0,30,50,0.75)]"
      >
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-b from-white/30 to-transparent" />

        {/* picture tile */}
        <div className="relative rounded-[14px] border border-white/70 bg-gradient-to-br from-white/55 via-white/15 to-white/30 p-[7px] shadow-[0_14px_36px_rgba(2,30,60,0.45),inset_0_1px_0_#fff]">
          <div
            className="grid h-28 w-28 place-items-center overflow-hidden rounded-[8px] border border-white/50 bg-[#0b3a52]/45"
            data-testid="login-photo"
          >
            {SITE.photo ? (
              <img src={SITE.photo} alt="" className="h-full w-full object-cover" />
            ) : (
              <User className="h-16 w-16 text-white/75" strokeWidth={1.25} aria-label="Photo placeholder" />
            )}
          </div>
          <span aria-hidden="true" className="pointer-events-none absolute inset-x-1.5 top-1.5 h-12 rounded-t-[9px] bg-gradient-to-b from-white/45 to-transparent" />
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            onEnter();
          }}
          className="relative mt-6 flex flex-col items-center gap-2.5"
        >
          <input data-testid="login-username" placeholder="Username" aria-label="Username" className={`w-full ${FIELD}`} />
          <div className="flex items-center gap-2.5">
            <input
              data-testid="login-password"
              type="password"
              placeholder="Password"
              aria-label="Password — any password works, guest session"
              className={`w-[min(220px,56vw)] ${FIELD}`}
            />
            <button
              data-testid="login-enter-button"
              type="submit"
              aria-label="Log in"
              className="grid h-10 w-10 shrink-0 place-items-center rounded-full border border-white/70 text-white shadow-[0_6px_18px_rgba(2,40,80,0.5),inset_0_1px_1px_rgba(255,255,255,0.8)] transition-all hover:brightness-110 active:scale-95"
              style={{ background: 'radial-gradient(circle at 35% 30%, rgba(160,220,255,0.95), rgba(34,116,196,0.85) 60%, rgba(22,73,127,0.9))' }}
            >
              <ArrowRight className="h-5 w-5" strokeWidth={2.5} />
            </button>
          </div>
        </form>

        <button
          data-testid="login-create-account"
          onClick={() => toast("It's a guest session — just press the arrow.")}
          className="relative mt-6 text-[12px] text-white/90 underline decoration-white/40 underline-offset-4 transition-colors hover:text-white"
        >
          Create new account
        </button>
        <p className="relative mt-4 font-mono text-[9px] tracking-[0.3em] text-white/75">GUEST SESSION · PRESS ENTER</p>
      </motion.div>

      {/* horizon line of light */}
      <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-[12%] h-px bg-gradient-to-r from-transparent via-white/80 to-transparent shadow-[0_0_18px_4px_rgba(190,240,255,0.35)]" />
    </motion.div>
  );
}
