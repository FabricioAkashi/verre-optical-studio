import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useOptical } from '../context/OpticalContext';
import { AccessForm } from './AccessForm';

export function AccessModal() {
  const { isAccessModalOpen, closeAccessModal, palette } = useOptical();
  const dialogRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isAccessModalOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // Move focus into the dialog when opened
    const focusTimer = window.setTimeout(() => {
      const firstInput = dialogRef.current?.querySelector<HTMLElement>(
        'input, select, button'
      );
      firstInput?.focus();
    }, 30);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeAccessModal();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [isAccessModalOpen, closeAccessModal]);

  return (
    <AnimatePresence>
      {isAccessModalOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={closeAccessModal}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
        >
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="access-modal-title"
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="glass-instrument w-full max-w-lg rounded-3xl p-5 sm:p-7"
          >
            <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
              <div>
                <p
                  className="font-mono text-xs uppercase tracking-[0.12em]"
                  style={{ color: palette.accentHex }}
                >
                  Verre Preview
                </p>
                <h2
                  id="access-modal-title"
                  className="mt-1 text-xl font-semibold text-[#F3F5F8] sm:text-2xl"
                >
                  Request studio access
                </h2>
              </div>

              <button
                type="button"
                onClick={closeAccessModal}
                aria-label="Close access dialog"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-white/18 bg-white/[0.05] text-[#F3F5F8] transition-colors hover:bg-white/[0.12]"
              >
                <svg
                  viewBox="0 0 20 20"
                  className="h-4 w-4"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  aria-hidden="true"
                >
                  <path d="M5 5l10 10M15 5L5 15" strokeLinecap="round" />
                </svg>
              </button>
            </div>

            <div className="mt-5">
              <AccessForm compact onComplete={closeAccessModal} />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
