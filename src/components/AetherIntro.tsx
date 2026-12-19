import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { BrandMark } from './BrandMark';

const INTRO_SESSION_KEY = 'studysprint_aether_intro_seen_v1';

/**
 * Short, skippable, session-gated cinematic intro for StudySprint X — Aether Edition.
 * Plays at most once per browser session, respects prefers-reduced-motion, and never
 * blocks interaction when dismissed via click, Escape, or the Skip button.
 */
export const AetherIntro: React.FC = () => {
  const prefersReducedMotion = useReducedMotion();
  const [visible, setVisible] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
      return sessionStorage.getItem(INTRO_SESSION_KEY) !== '1';
    } catch {
      return false;
    }
  });

  const dismiss = () => {
    try {
      sessionStorage.setItem(INTRO_SESSION_KEY, '1');
    } catch {
      // ignore storage errors
    }
    setVisible(false);
  };

  useEffect(() => {
    if (!visible || prefersReducedMotion) return;

    const timer = window.setTimeout(dismiss, 1350);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        dismiss();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [visible, prefersReducedMotion]);

  if (prefersReducedMotion) return null;

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          role="dialog"
          aria-label="StudySprint X welcome intro"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.015 }}
          transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
          onClick={dismiss}
          className="fixed inset-0 z-[120] flex flex-col items-center justify-center overflow-hidden bg-[#06080D] text-[#F1F5F9] cursor-pointer select-none"
        >
          {/* Subtle GPU-friendly ambient blue/violet backdrop bloom */}
          <motion.div
            aria-hidden="true"
            initial={{ opacity: 0, scale: 0.86 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
            className="pointer-events-none absolute h-[420px] w-[420px] rounded-full"
            style={{
              background:
                'radial-gradient(circle, rgba(107,138,253,0.18) 0%, rgba(139,124,255,0.08) 42%, transparent 72%)',
            }}
          />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 ss-study-pattern opacity-45"
          />

          <div className="relative z-10 flex flex-col items-center gap-4 px-6 text-center">
            <motion.div
              initial={{ opacity: 0, scale: 0.82, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              className="rounded-2xl p-2 shadow-[0_0_48px_rgba(107,138,253,0.22)]"
            >
              <BrandMark size={64} variant="aether" animated />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.52, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-1.5"
            >
              <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em] text-white">
                Study<span className="text-[#6B8AFD]">Sprint</span>
                <span className="ml-2 text-base font-medium tracking-[0.14em] uppercase text-[#8C9BB2]">
                  X
                </span>
              </h1>
              <p className="text-xs sm:text-sm font-medium tracking-[0.04em] text-[#94A3B8]">
                Make Every Minute Move You Forward.
              </p>
            </motion.div>

            <motion.div
              aria-hidden="true"
              initial={{ scaleX: 0, opacity: 0 }}
              animate={{ scaleX: 1, opacity: 1 }}
              transition={{ duration: 0.85, delay: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="mt-2 h-[2px] w-36 origin-left rounded-full bg-gradient-to-r from-[#6B8AFD] via-[#8B7CFF] to-transparent"
            />
          </div>

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              dismiss();
            }}
            className="absolute bottom-7 right-7 z-20 rounded-xl border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-medium text-[#CBD5E1] transition-colors hover:border-white/30 hover:bg-white/10 hover:text-white"
          >
            Skip
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
