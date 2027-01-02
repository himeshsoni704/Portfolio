import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';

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
