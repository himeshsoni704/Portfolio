import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import { SKILL_CATEGORIES } from '../data/skills';
import { MonoLabel } from './ui';
import '../world/aero.css';

// ─────────────────────────────────────────────────────────────
// SKILLS DRAWER — slides in from the right. Categories and
// chips. No percentage bars, ever.
// ─────────────────────────────────────────────────────────────

export default function SkillsDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[170] bg-[#0A2C4E]/30 backdrop-blur-[2px]"
            onClick={onClose}
            aria-hidden="true"
          />
          <motion.aside
            initial={{ x: '105%' }}
            animate={{ x: 0 }}
            exit={{ x: '105%' }}
            transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            className="aero-frame fixed inset-y-0 right-0 [background:linear-gradient(170deg,rgba(246,251,255,0.96),rgba(219,238,252,0.94))] z-[175] w-[min(94vw,440px)] overflow-y-auto"
            data-testid="skills-drawer"
            role="dialog"
            aria-label="Skills"
          >
            <div className="aero-titlebar sticky top-0 z-10 flex items-center justify-between px-5 py-3.5 backdrop-blur">
              <span className="text-[13px] font-semibold tracking-wide text-[#1A3A5C]">Skills</span>
              <button
                data-testid="skills-drawer-close"
                onClick={onClose}
                aria-label="Close skills"
                className="aero-close-btn !h-[26px] !w-[46px] !rounded-[4px] !border-t"
              >
                <X className="h-3.5 w-3.5" strokeWidth={2.5} />
              </button>
            </div>
            <div className="space-y-6 p-5">
              {SKILL_CATEGORIES.map((cat) => (
                <div key={cat.id} data-testid={`skills-drawer-${cat.id}`}>
                  <MonoLabel>{cat.title.toUpperCase()}</MonoLabel>
                  <p className="mt-1 text-[11.5px] text-[#7FA5C4]">{cat.blurb}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {cat.skills.map((s) => (
                      <span
                        key={s}
                        className="rounded-full border border-[#A9CBE8] bg-white/85 px-3 py-1.5 text-[12px] font-medium text-[#33608A] shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
              <p className="pb-4 font-mono text-[8.5px] tracking-[0.25em] text-[#9FB9CE]">
                NO SKILL PERCENTAGES
              </p>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

export function useSkillsDrawer() {
  return useState(false);
}
