import { useRef, useState, type PointerEvent } from 'react';
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import {
  SPECTRUM_PALETTES,
  useOptical,
  type LightSpectrum,
} from '../context/OpticalContext';
import { scrollToId } from '../hooks/useSmoothScroll';
import { SpecularCard } from './SpecularCard';

const SPECTRUMS: LightSpectrum[] = ['glacier', 'mercury', 'amber'];

export function HeroSection() {
  const {
    spectrum,
    setSpectrum,
    blur,
    viscosity,
    refraction,
    palette,
    isPaused,
    openAccessModal,
  } = useOptical();
  const [lensOffset, setLensOffset] = useState({ x: 0, y: 0 });
  const sectionRef = useRef<HTMLElement | null>(null);
  const prefersReduced = useReducedMotion();
  const disableScrollMotion = isPaused || Boolean(prefersReduced);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  });

  const smoothScroll = useSpring(scrollYProgress, {
    stiffness: 150,
    damping: 28,
    mass: 0.25,
  });

  const leftY = useTransform(smoothScroll, [0, 1], [0, -85]);
  const leftScale = useTransform(smoothScroll, [0, 1], [1, 0.94]);
  const rightY = useTransform(smoothScroll, [0, 1], [0, -36]);
  const rightScale = useTransform(smoothScroll, [0, 1], [1, 0.92]);
  const heroOpacity = useTransform(smoothScroll, [0, 1], [1, 0.15]);
  const cueOpacity = useTransform(smoothScroll, [0, 0.18], [1, 0]);
  const cueY = useTransform(smoothScroll, [0, 0.18], [0, -14]);

  const handleSpecimenPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse') return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setLensOffset({ x: nx * 24, y: ny * 24 });
  };

  return (
    <section
      ref={sectionRef}
      id="top"
      className="relative z-10 mx-auto max-w-6xl px-4 pb-14 pt-28 sm:px-6 sm:pb-20 sm:pt-36 lg:flex lg:min-h-[100dvh] lg:flex-col lg:justify-center lg:pb-16 lg:pt-32"
    >
      <div className="grid items-center gap-10 lg:grid-cols-[1.12fr_0.88fr] lg:gap-12">
        <motion.div
          className="min-w-0"
          style={
            disableScrollMotion
              ? undefined
              : {
                  y: leftY,
                  scale: leftScale,
                  opacity: heroOpacity,
                  willChange: 'transform, opacity',
                }
          }
        >
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          >
          <h1
            className="font-semibold tracking-[-0.03em] text-[#F3F5F8]"
            style={{
              fontSize: 'clamp(2.45rem, 5.1vw, 4.65rem)',
              lineHeight: 1.03,
            }}
          >
            Shape light, glass, and{' '}
            <em
              className="font-serif font-normal italic transition-colors duration-300"
              style={{ color: palette.accentHex }}
            >
              fluid
            </em>{' '}
            motion in the browser.
          </h1>

          <p className="mt-6 max-w-xl text-base leading-relaxed text-[#C2CBD8] sm:text-lg">
            Verre is an optical interface studio for crafting refractive glass
            surfaces, live GLSL shaders, and scroll choreography with direct CSS
            and React output.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3.5">
            <button
              type="button"
              onClick={() => scrollToId('#playground')}
              className="inline-flex min-h-[46px] items-center justify-center rounded-xl bg-[#F3F5F8] px-5 py-3 text-sm font-semibold text-[#07090D] transition-colors hover:bg-[#DCE4EE] active:scale-[0.98]"
            >
              Open live playground
            </button>

            <button
              type="button"
              onClick={(e) => openAccessModal(e.currentTarget)}
              className="inline-flex min-h-[46px] items-center justify-center rounded-xl border border-white/22 bg-[#090C12]/70 px-5 py-3 text-sm font-medium text-[#F3F5F8] backdrop-blur-md transition-colors hover:border-white/38 hover:bg-[#0D1118]/90 active:scale-[0.98]"
            >
              Request studio access
            </button>
          </div>
          </motion.div>
        </motion.div>

        <motion.div
          className="min-w-0"
          style={
            disableScrollMotion
              ? undefined
              : {
                  y: rightY,
                  scale: rightScale,
                  opacity: heroOpacity,
                  willChange: 'transform, opacity',
                }
          }
        >
          <motion.div
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.75, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
          >
          <SpecularCard
            variant="glass"
            onPointerMove={handleSpecimenPointerMove}
            onPointerLeave={() => setLensOffset({ x: 0, y: 0 })}
            className="rounded-3xl p-4 sm:p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3.5">
              <div>
                <p className="text-xs font-medium text-[#9AA6B8]">
                  Live optical specimen
                </p>
                <p className="text-sm font-medium text-[#F3F5F8]">
                  {palette.label} light calibration
                </p>
              </div>

              <div
                role="tablist"
                aria-label="Light spectrum"
                className="inline-flex rounded-xl border border-white/12 bg-black/35 p-1"
              >
                {SPECTRUMS.map((id) => {
                  const active = spectrum === id;
                  const item = SPECTRUM_PALETTES[id];
                  return (
                    <button
                      key={id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSpectrum(id)}
                      className={`relative min-h-[36px] rounded-lg px-3 text-xs font-medium transition-colors ${
                        active
                          ? 'text-[#07090D]'
                          : 'text-[#C2CBD8] hover:text-[#F3F5F8]'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="hero-spectrum-pill"
                          transition={{
                            type: 'spring',
                            stiffness: 380,
                            damping: 30,
                          }}
                          className="absolute inset-0 rounded-lg"
                          style={{ backgroundColor: item.accentHex }}
                        />
                      )}
                      <span className="relative z-10">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="relative mt-4 flex h-60 items-center justify-center overflow-hidden rounded-2xl border border-white/12 bg-[#07090D]/55 sm:h-68">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-75 transition-transform duration-300 ease-out"
                style={{
                  transform: `translate3d(${lensOffset.x}px, ${lensOffset.y}px, 0)`,
                  background: `radial-gradient(circle at 50% 48%, rgba(${palette.accentRgb}, 0.24), transparent 58%)`,
                }}
              />

              <svg
                viewBox="0 0 280 220"
                className="relative z-10 h-44 w-56 sm:h-48 sm:w-64"
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="verre-prism-edge" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#F3F5F8" stopOpacity="0.6" />
                    <stop offset="50%" stopColor={palette.accentHex} stopOpacity="0.45" />
                    <stop offset="100%" stopColor="#F3F5F8" stopOpacity="0.12" />
                  </linearGradient>
                </defs>
                <circle
                  cx={140 + lensOffset.x * 0.35}
                  cy={110 + lensOffset.y * 0.35}
                  r="76"
                  fill="none"
                  stroke="url(#verre-prism-edge)"
                  strokeWidth="1.25"
                />
                <circle
                  cx={140 - lensOffset.x * 0.25}
                  cy={110 - lensOffset.y * 0.25}
                  r="50"
                  fill="rgba(243, 245, 248, 0.03)"
                  stroke="rgba(243, 245, 248, 0.26)"
                  strokeWidth="1"
                />
                <polygon
                  points="140,34 214,110 140,186 66,110"
                  fill={`rgba(${palette.accentRgb}, 0.09)`}
                  stroke={palette.accentHex}
                  strokeOpacity="0.7"
                  strokeWidth="1.2"
                />
              </svg>

              <div className="absolute bottom-3 left-3 right-3 z-10 flex items-center justify-between rounded-xl border border-white/12 bg-[#07090D]/80 px-3.5 py-2 text-xs text-[#C2CBD8]">
                <span>{palette.description}</span>
                <span className="font-mono text-[11px] text-[#F3F5F8]">
                  {palette.accentHex}
                </span>
              </div>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2.5 text-left">
              <div className="rounded-xl border border-white/10 bg-black/30 px-3 py-2.5">
                <div className="text-[11px] text-[#9AA6B8]">Blur</div>
                <div className="mt-0.5 font-mono text-sm font-medium tabular-nums text-[#F3F5F8]">
                  {blur}px
                </div>
              </div>
              <div className="rounded-xl border border-white/10 bg-black/30 px-3 py-2.5">
                <div className="text-[11px] text-[#9AA6B8]">Viscosity</div>
                <div className="mt-0.5 font-mono text-sm font-medium tabular-nums text-[#F3F5F8]">
                  {viscosity.toFixed(2)}
                </div>
              </div>
              <div className="rounded-xl border border-white/10 bg-black/30 px-3 py-2.5">
                <div className="text-[11px] text-[#9AA6B8]">Refraction</div>
                <div className="mt-0.5 font-mono text-sm font-medium tabular-nums text-[#F3F5F8]">
                  {refraction.toFixed(2)}
                </div>
              </div>
            </div>
          </SpecularCard>
          </motion.div>
        </motion.div>
      </div>

      <motion.div
        style={
          disableScrollMotion
            ? undefined
            : {
                opacity: cueOpacity,
                y: cueY,
              }
        }
        className="mt-10 hidden items-center gap-3 lg:flex"
      >
        <span
          aria-hidden="true"
          className="h-px w-10 transition-colors duration-300"
          style={{ backgroundColor: palette.accentHex }}
        />
        <button
          type="button"
          onClick={() => scrollToId('#optics')}
          className="font-mono text-xs uppercase tracking-[0.14em] text-[#9AA6B8] transition-colors hover:text-[#F3F5F8]"
        >
          Scroll to inspect optical strata
        </button>
      </motion.div>
    </section>
  );
}
