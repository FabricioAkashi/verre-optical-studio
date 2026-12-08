import { useEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
} from 'motion/react';
import { useOptical } from '../context/OpticalContext';
import { scrollToId } from '../hooks/useSmoothScroll';
import { BrandMark } from './BrandMark';

const NAV_ITEMS = [
  { label: 'Optics', href: '#optics' },
  { label: 'Playground', href: '#playground' },
  { label: 'Samples', href: '#samples' },
  { label: 'Architecture', href: '#architecture' },
] as const;

export function Navbar() {
  const { isPaused, togglePaused, openAccessModal, palette } = useOptical();
  const [mobileOpen, setMobileOpen] = useState(false);
  const menuTriggerRef = useRef<HTMLButtonElement | null>(null);
  const prefersReduced = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    mass: 0.25,
  });

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileOpen(false);
        menuTriggerRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const handleAnchorClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    href: string
  ) => {
    e.preventDefault();
    setMobileOpen(false);
    scrollToId(href);
  };

  return (
    <header className="fixed inset-x-0 top-0 z-40 px-3 pt-3 sm:px-6 sm:pt-4">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-[#F3F5F8] focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-[#07090D]"
      >
        Skip to main content
      </a>

      <nav
        aria-label="Primary navigation"
        className="glass-instrument relative mx-auto flex max-w-6xl items-center justify-between gap-3 overflow-hidden rounded-2xl px-3.5 py-2 sm:px-5"
      >
        <a
          href="#top"
          onClick={(e) => handleAnchorClick(e, '#top')}
          className="inline-flex min-h-[44px] items-center gap-2.5 rounded-lg px-2 text-[#F3F5F8] transition-opacity hover:opacity-90"
        >
          <BrandMark className="h-6 w-6 shrink-0" />
          <span className="text-base font-semibold tracking-tight">Verre</span>
        </a>

        <ul className="hidden items-center gap-1 md:flex">
          {NAV_ITEMS.map((item) => (
            <li key={item.href}>
              <a
                href={item.href}
                onClick={(e) => handleAnchorClick(e, item.href)}
                className="inline-flex min-h-[44px] items-center rounded-lg px-3.5 text-sm font-medium text-[#C2CBD8] transition-colors hover:bg-white/[0.06] hover:text-[#F3F5F8]"
              >
                {item.label}
              </a>
            </li>
          ))}
        </ul>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={togglePaused}
            aria-pressed={isPaused}
            aria-label={isPaused ? 'Resume ambient fluid shader' : 'Pause ambient fluid shader'}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-3 text-xs font-medium text-[#C2CBD8] transition-colors hover:border-white/30 hover:bg-white/[0.08] hover:text-[#F3F5F8] active:scale-[0.98]"
          >
            {isPaused ? (
              <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 shrink-0" fill="currentColor" aria-hidden="true">
                <path d="M4 3.2v9.6a.6.6 0 0 0 .92.5l7.4-4.8a.6.6 0 0 0 0-1L4.92 2.7A.6.6 0 0 0 4 3.2Z" />
              </svg>
            ) : (
              <svg viewBox="0 0 16 16" className="h-3.5 w-3.5 shrink-0" fill="currentColor" aria-hidden="true">
                <rect x="3.5" y="3" width="3" height="10" rx="0.8" />
                <rect x="9.5" y="3" width="3" height="10" rx="0.8" />
              </svg>
            )}
            <span className="hidden sm:inline">{isPaused ? 'Paused' : 'Fluid'}</span>
          </button>

          <button
            type="button"
            onClick={(e) => openAccessModal(e.currentTarget)}
            className="hidden min-h-[44px] items-center rounded-xl bg-[#F3F5F8] px-4 text-sm font-semibold text-[#07090D] transition-colors hover:bg-[#DDE4EE] active:scale-[0.98] sm:inline-flex"
          >
            Request access
          </button>

          <button
            ref={menuTriggerRef}
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-controls="mobile-nav-sheet"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/20 bg-white/[0.06] px-3.5 text-sm font-medium text-[#F3F5F8] transition-colors hover:bg-white/[0.12] md:hidden"
          >
            <span>{mobileOpen ? 'Close' : 'Menu'}</span>
            <svg
              viewBox="0 0 20 20"
              className="h-4 w-4 shrink-0"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              aria-hidden="true"
            >
              {mobileOpen ? (
                <path d="M5 5l10 10M15 5L5 15" strokeLinecap="round" />
              ) : (
                <path d="M3.5 6.5h13M3.5 13.5h13" strokeLinecap="round" />
              )}
            </svg>
          </button>
        </div>

        <motion.div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[2px] origin-left"
          style={{
            backgroundColor: palette.accentHex,
            scaleX: isPaused || prefersReduced ? 0 : smoothProgress,
            opacity: isPaused || prefersReduced ? 0 : 0.85,
          }}
        />
      </nav>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            id="mobile-nav-sheet"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="glass-instrument mx-auto mt-2 max-w-6xl rounded-2xl p-3 md:hidden"
          >
            <ul className="flex flex-col gap-1">
              {NAV_ITEMS.map((item) => (
                <li key={item.href}>
                  <a
                    href={item.href}
                    onClick={(e) => handleAnchorClick(e, item.href)}
                    className="flex min-h-[44px] items-center rounded-xl px-4 text-base font-medium text-[#F3F5F8] transition-colors hover:bg-white/[0.08]"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
            <div className="mt-2 border-t border-white/10 pt-3">
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  openAccessModal(menuTriggerRef.current);
                }}
                className="flex min-h-[44px] w-full items-center justify-center rounded-xl bg-[#F3F5F8] px-4 text-sm font-semibold text-[#07090D] transition-colors hover:bg-[#DDE4EE]"
              >
                Request studio access
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
