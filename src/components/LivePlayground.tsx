import { useRef, useState } from 'react';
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
import { copyTextSafely } from '../lib/clipboard';
import { SpecularCard } from './SpecularCard';

const SPECTRUMS: LightSpectrum[] = ['glacier', 'mercury', 'amber'];

export function LivePlayground() {
  const {
    spectrum,
    setSpectrum,
    blur,
    setBlur,
    rimIntensity,
    setRimIntensity,
    viscosity,
    setViscosity,
    refraction,
    setRefraction,
    resetDefaults,
    palette,
    generatedCss,
    isPaused,
  } = useOptical();

  const [springPulse, setSpringPulse] = useState(0);
  const [copied, setCopied] = useState(false);
  const sectionRef = useRef<HTMLElement | null>(null);
  const prefersReduced = useReducedMotion();
  const disableScrollMotion = isPaused || Boolean(prefersReduced);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start 95%', 'start 24%'],
  });

  const smoothScroll = useSpring(scrollYProgress, {
    stiffness: 150,
    damping: 28,
    mass: 0.25,
  });

  const headerY = useTransform(smoothScroll, [0, 1], [44, 0]);
  const headerOpacity = useTransform(smoothScroll, [0, 1], [0.15, 1]);
  const leftY = useTransform(smoothScroll, [0, 1], [70, 0]);
  const leftScale = useTransform(smoothScroll, [0, 1], [0.94, 1]);
  const panelOpacity = useTransform(smoothScroll, [0, 1], [0.2, 1]);
  const rightY = useTransform(smoothScroll, [0, 1], [105, 0]);
  const rightScale = useTransform(smoothScroll, [0, 1], [0.95, 1]);

  const handleTriggerSpring = () => {
    setSpringPulse((prev) => prev + 1);
  };

  const handleCopyCss = async () => {
    await copyTextSafely(generatedCss);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const isRotated = springPulse % 2 === 1;

  return (
    <section
      ref={sectionRef}
      id="playground"
      className="relative z-10 mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24"
    >
      <motion.div
        style={
          disableScrollMotion
            ? undefined
            : { y: headerY, opacity: headerOpacity }
        }
        className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between"
      >
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#9AA6B8]">
            Live Engine
          </p>
          <h2 className="mt-2.5 text-3xl font-semibold tracking-[-0.025em] text-[#F3F5F8] sm:text-4xl">
            Tune the live glass and fluid field.
          </h2>
        </div>
        <p className="max-w-md text-sm leading-relaxed text-[#C2CBD8]">
          Every slider below drives the page WebGL shader and glass CSS custom
          properties in real time. Copy the resulting tokens directly.
        </p>
      </motion.div>

      <div className="mt-10 grid items-stretch gap-6 lg:grid-cols-[1.08fr_0.92fr]">
        {/* Left: Live optical specimen floating over the WebGL canvas */}
        <motion.div
          style={
            disableScrollMotion
              ? undefined
              : {
                  y: leftY,
                  scale: leftScale,
                  opacity: panelOpacity,
                  willChange: 'transform, opacity',
                }
          }
          className="flex min-w-0 w-full"
        >
        <SpecularCard
          variant="glass"
          className="flex min-w-0 w-full flex-col justify-between rounded-3xl p-5 sm:p-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
            <div>
              <span className="text-xs font-medium text-[#9AA6B8]">
                Site-wide preview specimen
              </span>
              <h3 className="text-lg font-semibold text-[#F3F5F8]">
                Refractive Panel &amp; Spring Probe
              </h3>
            </div>
            <span
              className="rounded-lg border px-2.5 py-1 font-mono text-xs"
              style={{
                borderColor: `rgba(${palette.accentRgb}, 0.45)`,
                color: palette.accentHex,
                backgroundColor: 'rgba(7, 9, 13, 0.6)',
              }}
            >
              {palette.label}
            </span>
          </div>

          <div className="relative my-6 flex min-h-[250px] items-center justify-center overflow-hidden rounded-2xl border border-white/12 bg-black/25 p-5 sm:min-h-[290px]">
            {/* Ambient optical ring driven by spring pulse */}
            <motion.div
              key={springPulse}
              initial={{ scale: 0.72, opacity: 0.75 }}
              animate={{ scale: 1.38, opacity: 0 }}
              transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1] }}
              aria-hidden="true"
              className="pointer-events-none absolute h-40 w-40 rounded-full border"
              style={{ borderColor: palette.accentHex }}
            />

            <motion.div
              animate={{
                scale: isRotated ? 1.04 : 1,
                rotate: isRotated ? 12 : 0,
              }}
              transition={{
                type: 'spring',
                stiffness: 260,
                damping: 18,
                mass: 0.9,
              }}
              className="glass-instrument relative z-10 w-full max-w-sm rounded-2xl p-5"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#9AA6B8]">
                  Calibrated lens card
                </span>
                <span className="font-mono text-xs text-[#F3F5F8]">
                  {blur}px / {rimIntensity.toFixed(2)}
                </span>
              </div>
              <p className="mt-3 text-base font-semibold text-[#F3F5F8]">
                Legible foreground text over moving caustics.
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-[#C2CBD8]">
                Adjust viscosity or refraction on the right to feel how the
                shader and glass rim respond together.
              </p>
              <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 text-xs text-[#9AA6B8]">
                <span>Spring count: {springPulse}</span>
                <span className="font-mono text-[#F3F5F8]">
                  v={viscosity.toFixed(2)} r={refraction.toFixed(2)}
                </span>
              </div>
            </motion.div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleTriggerSpring}
              className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#F3F5F8] px-4 py-2.5 text-sm font-semibold text-[#07090D] transition-colors hover:bg-[#DCE4EE] active:scale-[0.98]"
            >
              Test spring physics
            </button>

            <button
              type="button"
              onClick={resetDefaults}
              className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-white/18 bg-white/[0.04] px-4 py-2.5 text-sm font-medium text-[#C2CBD8] transition-colors hover:border-white/35 hover:text-[#F3F5F8]"
            >
              Reset defaults
            </button>
          </div>
        </SpecularCard>
        </motion.div>

        {/* Right: Controls + generated CSS output */}
        <motion.div
          style={
            disableScrollMotion
              ? undefined
              : {
                  y: rightY,
                  scale: rightScale,
                  opacity: panelOpacity,
                  willChange: 'transform, opacity',
                }
          }
          className="obsidian-panel flex min-w-0 w-full flex-col justify-between rounded-3xl p-5 sm:p-7"
        >
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-sm font-semibold text-[#F3F5F8]">
                Light spectrum
              </span>
              <div
                role="tablist"
                aria-label="Playground light spectrum"
                className="inline-flex rounded-xl border border-white/12 bg-black/40 p-1"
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
                          layoutId="playground-spectrum-pill"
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

            <div className="mt-6 space-y-3">
              <div>
                <div className="flex items-center justify-between text-sm">
                  <label htmlFor="slider-blur" className="font-medium text-[#F3F5F8]">
                    Backdrop blur
                  </label>
                  <span className="font-mono text-xs tabular-nums text-[#C2CBD8]">
                    {blur}px
                  </span>
                </div>
                <input
                  id="slider-blur"
                  type="range"
                  min={8}
                  max={36}
                  step={1}
                  value={blur}
                  onChange={(e) => setBlur(Number(e.target.value))}
                  className="optical-range"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-sm">
                  <label htmlFor="slider-rim" className="font-medium text-[#F3F5F8]">
                    Specular rim opacity
                  </label>
                  <span className="font-mono text-xs tabular-nums text-[#C2CBD8]">
                    {Math.round(rimIntensity * 100)}%
                  </span>
                </div>
                <input
                  id="slider-rim"
                  type="range"
                  min={0.12}
                  max={0.45}
                  step={0.01}
                  value={rimIntensity}
                  onChange={(e) => setRimIntensity(Number(e.target.value))}
                  className="optical-range"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-sm">
                  <label htmlFor="slider-viscosity" className="font-medium text-[#F3F5F8]">
                    Fluid viscosity
                  </label>
                  <span className="font-mono text-xs tabular-nums text-[#C2CBD8]">
                    {viscosity.toFixed(2)}
                  </span>
                </div>
                <input
                  id="slider-viscosity"
                  type="range"
                  min={0.15}
                  max={1.0}
                  step={0.01}
                  value={viscosity}
                  onChange={(e) => setViscosity(Number(e.target.value))}
                  className="optical-range"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-sm">
                  <label htmlFor="slider-refraction" className="font-medium text-[#F3F5F8]">
                    Refraction depth
                  </label>
                  <span className="font-mono text-xs tabular-nums text-[#C2CBD8]">
                    {refraction.toFixed(2)}
                  </span>
                </div>
                <input
                  id="slider-refraction"
                  type="range"
                  min={0.2}
                  max={1.0}
                  step={0.01}
                  value={refraction}
                  onChange={(e) => setRefraction(Number(e.target.value))}
                  className="optical-range"
                />
              </div>
            </div>
          </div>

          <div className="mt-5 min-w-0 rounded-2xl border border-white/10 bg-[#07090D] p-4">
            <div className="flex items-center justify-between gap-2 pb-2.5">
              <span className="font-mono text-xs text-[#9AA6B8]">
                generated-surface.css
              </span>
              <button
                type="button"
                onClick={handleCopyCss}
                aria-live="polite"
                className="inline-flex min-h-[36px] items-center rounded-lg border border-white/16 bg-white/[0.06] px-3 text-xs font-medium text-[#F3F5F8] transition-colors hover:bg-white/[0.12]"
              >
                {copied ? 'Copied CSS' : 'Copy CSS'}
              </button>
            </div>
            <pre className="overflow-x-auto font-mono text-xs leading-relaxed text-[#C2CBD8]">
              <code>{generatedCss}</code>
            </pre>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
