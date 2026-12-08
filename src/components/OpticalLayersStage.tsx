import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useOptical } from '../context/OpticalContext';
import { scrollToY } from '../hooks/useSmoothScroll';

gsap.registerPlugin(ScrollTrigger);

interface OpticalLayer {
  index: string;
  name: string;
  surfaceRole: string;
  summary: string;
  specLabel: string;
}

const OPTICAL_LAYERS: OpticalLayer[] = [
  {
    index: '01',
    name: 'Shader Field',
    surfaceRole: 'WebGL2 Navier-Stokes fluid',
    summary:
      'An incompressible GPU fluid solver advects velocity and optical density across half-float buffers so pointer strokes physically swirl the field.',
    specLabel: 'GLSL 300 es, RGBA16F FBOs',
  },
  {
    index: '02',
    name: 'Smoked Scrim',
    surfaceRole: 'Contrast-locked backdrop',
    summary:
      'A 74% mineral obsidian tint separates moving liquid light from foreground copy so every line holds WCAG AA legibility.',
    specLabel: 'rgba(9, 12, 18, 0.74)',
  },
  {
    index: '03',
    name: 'Specular Rim',
    surfaceRole: '1px bevel reflection',
    summary:
      'Hairline border gradients track fine-pointer coordinates along the glass edge without tilting cards or shifting layout boxes.',
    specLabel: '1px masked radial gradient',
  },
  {
    index: '04',
    name: 'Scroll & Spring Layer',
    surfaceRole: 'Decoupled depth motion',
    summary:
      'Sticky scroll tracking and damped spring states animate composited properties only, leaving main-thread layout untouched.',
    specLabel: 'transform + opacity only',
  },
];

export function OpticalLayersStage() {
  const { palette, blur, rimIntensity, isPaused } = useOptical();
  const trackRef = useRef<HTMLDivElement | null>(null);
  const progressBarRef = useRef<HTMLDivElement | null>(null);
  const haloRef = useRef<HTMLDivElement | null>(null);
  const trayBackRef = useRef<HTMLDivElement | null>(null);
  const trayMidRef = useRef<HTMLDivElement | null>(null);
  const scrollTriggerRef = useRef<ScrollTrigger | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [isStickyActive, setIsStickyActive] = useState(false);

  useEffect(() => {
    const trackEl = trackRef.current;
    if (!trackEl) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || isPaused) {
      setIsStickyActive(false);
      scrollTriggerRef.current = null;
      return;
    }

    const mm = gsap.matchMedia();

    mm.add('(min-width: 1024px)', () => {
      setIsStickyActive(true);

      const st = ScrollTrigger.create({
        trigger: trackEl,
        start: 'top top',
        end: 'bottom bottom',
        onUpdate: (self) => {
          const p = self.progress;
          if (progressBarRef.current) {
            progressBarRef.current.style.transform = `scaleX(${p})`;
          }
          if (haloRef.current) {
            const deg = p * 55;
            const s = 0.92 + p * 0.16;
            haloRef.current.style.transform = `rotate(${deg}deg) scale(${s})`;
          }
          if (trayBackRef.current) {
            trayBackRef.current.style.transform = `translate3d(0, ${Math.round(p * 22)}px, 0) scale(${1 - p * 0.03})`;
          }
          if (trayMidRef.current) {
            trayMidRef.current.style.transform = `translate3d(0, ${Math.round(p * 11)}px, 0) scale(${1 - p * 0.015})`;
          }
          const nextIdx = Math.min(
            OPTICAL_LAYERS.length - 1,
            Math.floor(p * (OPTICAL_LAYERS.length - 0.001))
          );
          setActiveIndex((prev) => (prev === nextIdx ? prev : nextIdx));
        },
      });

      scrollTriggerRef.current = st;

      return () => {
        scrollTriggerRef.current = null;
        setIsStickyActive(false);
        st.kill();
      };
    });

    return () => {
      mm.revert();
    };
  }, [isPaused]);

  useEffect(() => {
    const id = window.requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });
    return () => window.cancelAnimationFrame(id);
  }, [isStickyActive]);

  const handleSelectLayer = (idx: number) => {
    setActiveIndex(idx);
    const st = scrollTriggerRef.current;
    if (isStickyActive && st) {
      const targetProgress = idx / (OPTICAL_LAYERS.length - 1);
      const targetScroll = st.start + (st.end - st.start) * targetProgress;
      scrollToY(targetScroll);
    }
  };

  const activeLayer = OPTICAL_LAYERS[activeIndex];

  return (
    <section
      id="optics"
      className="relative z-10 mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:py-0"
    >
      <div
        ref={trackRef}
        className={isStickyActive ? 'lg:min-h-[280vh]' : ''}
      >
        <div
          className={
            isStickyActive
              ? 'lg:sticky lg:top-0 lg:flex lg:min-h-[100dvh] lg:items-center lg:py-24'
              : 'lg:py-20'
          }
        >
          {/* Ambient full-screen optical refraction halo scrubbed on scroll */}
          {isStickyActive && (
            <div
              ref={haloRef}
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-1/2 -z-10 hidden h-[520px] w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/[0.06] lg:block"
              style={{
                background: `radial-gradient(circle, rgba(${palette.accentRgb}, 0.09) 0%, transparent 65%)`,
                willChange: 'transform',
              }}
            />
          )}

          <div className="grid w-full items-start gap-8 lg:grid-cols-[0.92fr_1.08fr] lg:gap-12">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#9AA6B8]">
                Optical Stack
              </p>
              <h2 className="mt-3 text-3xl font-semibold tracking-[-0.025em] text-[#F3F5F8] sm:text-4xl">
                Four strata between raw light and readable type.
              </h2>
              <p className="mt-4 max-w-md text-base leading-relaxed text-[#C2CBD8]">
                {isStickyActive
                  ? 'Scroll smoothly through the optical stack or select any stratum below to inspect how Verre separates glow, blur, and bevels.'
                  : 'Select any stratum below to inspect how Verre separates moving light, smoked scrims, and bevel reflections.'}
              </p>

              <div className="mt-7 space-y-2" role="tablist" aria-label="Optical strata">
                {OPTICAL_LAYERS.map((layer, idx) => {
                  const isActive = idx === activeIndex;
                  return (
                    <button
                      key={layer.index}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => handleSelectLayer(idx)}
                      className={`flex min-h-[52px] w-full items-center justify-between gap-4 rounded-xl border px-4 py-3 text-left transition-colors ${
                        isActive
                          ? 'border-white/28 bg-[#0D1118]/90 text-[#F3F5F8]'
                          : 'border-white/10 bg-[#090C12]/55 text-[#C2CBD8] hover:border-white/20 hover:text-[#F3F5F8]'
                      }`}
                    >
                      <span className="flex items-center gap-3.5">
                        <span
                          className="font-mono text-xs font-medium"
                          style={{
                            color: isActive ? palette.accentHex : '#9AA6B8',
                          }}
                        >
                          {layer.index}
                        </span>
                        <span className="text-sm font-semibold">{layer.name}</span>
                      </span>
                      <span className="hidden font-mono text-xs text-[#9AA6B8] sm:inline">
                        {layer.surfaceRole}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="mt-5 rounded-2xl border border-white/10 bg-[#0D1118]/90 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="font-mono text-xs font-medium"
                    style={{ color: palette.accentHex }}
                  >
                    {activeLayer.index} / 04
                  </span>
                  <span className="font-mono text-xs text-[#9AA6B8]">
                    {activeLayer.specLabel}
                  </span>
                </div>
                {isStickyActive && (
                  <div
                    aria-hidden="true"
                    className="mt-2.5 h-0.5 w-full overflow-hidden rounded-full bg-white/10"
                  >
                    <div
                      ref={progressBarRef}
                      className="h-full w-full origin-left"
                      style={{
                        backgroundColor: palette.accentHex,
                        transform: 'scaleX(0)',
                      }}
                    />
                  </div>
                )}
                <p className="mt-2.5 text-sm leading-relaxed text-[#C2CBD8]">
                  {activeLayer.summary}
                </p>
              </div>
            </div>

            <div className="relative pt-2 lg:pt-6">
              {/* Desktop sticky glass stage */}
              <div className="relative hidden min-h-[360px] lg:block">
                <div
                  ref={trayBackRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-8 top-14 h-64 rounded-3xl border border-white/10 bg-[#090C12]/45"
                  style={{ willChange: 'transform' }}
                />
                <div
                  ref={trayMidRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-4 top-7 h-68 rounded-3xl border border-white/14 bg-[#090C12]/55"
                  style={{ willChange: 'transform' }}
                />

                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeLayer.index}
                    initial={{ opacity: 0, y: 22, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -22, scale: 0.96 }}
                    transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                    className="glass-instrument relative z-10 rounded-3xl p-7 ring-1 ring-white/20"
                  >
                    <div className="flex items-center justify-between border-b border-white/10 pb-4">
                      <div className="flex items-center gap-3">
                        <span
                          className="font-mono text-sm font-semibold"
                          style={{ color: palette.accentHex }}
                        >
                          {activeLayer.index}
                        </span>
                        <h3 className="text-xl font-semibold text-[#F3F5F8]">
                          {activeLayer.name}
                        </h3>
                      </div>
                      <span className="rounded-lg border border-white/12 bg-black/40 px-2.5 py-1 font-mono text-xs text-[#C2CBD8]">
                        {activeLayer.specLabel}
                      </span>
                    </div>

                    <p className="mt-4 text-base leading-relaxed text-[#C2CBD8]">
                      {activeLayer.summary}
                    </p>

                    <div className="mt-6 grid grid-cols-2 gap-3">
                      <div className="rounded-xl border border-white/10 bg-black/35 p-3.5">
                        <div className="text-xs text-[#9AA6B8]">Role</div>
                        <div className="mt-1 text-sm font-medium text-[#F3F5F8]">
                          {activeLayer.surfaceRole}
                        </div>
                      </div>
                      <div className="rounded-xl border border-white/10 bg-black/35 p-3.5">
                        <div className="text-xs text-[#9AA6B8]">
                          Active glass token
                        </div>
                        <div className="mt-1 font-mono text-sm font-medium text-[#F3F5F8]">
                          blur({blur}px) rim({rimIntensity.toFixed(2)})
                        </div>
                      </div>
                    </div>
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Mobile & tablet unpinned clean stratum view */}
              <div className="space-y-3 lg:hidden">
                <div className="glass-instrument rounded-2xl p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3.5">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="font-mono text-sm font-semibold"
                        style={{ color: palette.accentHex }}
                      >
                        {activeLayer.index}
                      </span>
                      <h3 className="text-lg font-semibold text-[#F3F5F8]">
                        {activeLayer.name}
                      </h3>
                    </div>
                    <span className="rounded-md border border-white/12 bg-black/40 px-2.5 py-1 font-mono text-xs text-[#C2CBD8]">
                      {activeLayer.specLabel}
                    </span>
                  </div>
                  <p className="mt-3.5 text-sm leading-relaxed text-[#C2CBD8]">
                    {activeLayer.summary}
                  </p>
                  <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <div className="rounded-xl border border-white/10 bg-black/35 p-3">
                      <div className="text-xs text-[#9AA6B8]">Role</div>
                      <div className="mt-0.5 text-sm font-medium text-[#F3F5F8]">
                        {activeLayer.surfaceRole}
                      </div>
                    </div>
                    <div className="rounded-xl border border-white/10 bg-black/35 p-3">
                      <div className="text-xs text-[#9AA6B8]">Active glass token</div>
                      <div className="mt-0.5 font-mono text-sm font-medium text-[#F3F5F8]">
                        blur({blur}px) rim({rimIntensity.toFixed(2)})
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
