import { useOptical } from '../context/OpticalContext';
import { scrollToId } from '../hooks/useSmoothScroll';
import { BrandMark } from './BrandMark';

const FOOTER_LINKS = [
  { label: 'Top', href: '#top' },
  { label: 'Optics', href: '#optics' },
  { label: 'Playground', href: '#playground' },
  { label: 'Samples', href: '#samples' },
  { label: 'Architecture', href: '#architecture' },
  { label: 'Access', href: '#access' },
] as const;

export function Footer() {
  const { isPaused, togglePaused } = useOptical();

  return (
    <footer className="relative z-10 border-t border-white/10 bg-[#07090D]/90">
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-12">
        <div className="flex flex-col justify-between gap-6 md:flex-row md:items-center">
          <div className="flex items-start gap-3">
            <BrandMark className="mt-0.5 h-6 w-6 shrink-0 text-[#F3F5F8]" />
            <div>
              <p className="text-base font-semibold text-[#F3F5F8]">Verre</p>
              <p className="mt-0.5 text-sm text-[#9AA6B8]">
                Optical glass surfaces, fluid shaders, and scroll choreography.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            {FOOTER_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={(e) => {
                  e.preventDefault();
                  scrollToId(link.href);
                }}
                className="inline-flex min-h-[44px] items-center rounded-xl px-3 text-sm text-[#C2CBD8] transition-colors hover:bg-white/[0.06] hover:text-[#F3F5F8]"
              >
                {link.label}
              </a>
            ))}

            <button
              type="button"
              onClick={togglePaused}
              aria-pressed={isPaused}
              className="inline-flex min-h-[44px] items-center rounded-xl border border-white/15 bg-white/[0.04] px-3.5 text-xs font-medium text-[#C2CBD8] transition-colors hover:border-white/30 hover:text-[#F3F5F8]"
            >
              {isPaused ? 'Resume fluid' : 'Pause fluid'}
            </button>
          </div>
        </div>

        <div className="mt-8 flex flex-col justify-between gap-2 border-t border-white/10 pt-6 text-xs text-[#9AA6B8] sm:flex-row sm:items-center">
          <p>
            Verre concept showcase. Built with React, WebGL2, GSAP ScrollTrigger,
            Lenis, and Motion.
          </p>
          <p>Respects keyboard navigation and prefers-reduced-motion.</p>
        </div>
      </div>
    </footer>
  );
}
