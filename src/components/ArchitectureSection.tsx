import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { useOptical } from '../context/OpticalContext';
import { copyTextSafely } from '../lib/clipboard';
import { ScrollScene } from './ScrollScene';

type CapabilityId = 'shader' | 'springs' | 'contrast' | 'export';

interface Capability {
  id: CapabilityId;
  title: string;
  subtitle: string;
}

const CAPABILITIES: Capability[] = [
  {
    id: 'shader',
    title: 'GPU Shader Pipeline',
    subtitle: 'Incompressible WebGL2 fluid solver stirred directly by pointer velocity',
  },
  {
    id: 'springs',
    title: 'Deterministic Springs',
    subtitle: 'Tunable stiffness and damping presets with live motion track',
  },
  {
    id: 'contrast',
    title: 'Contrast Guardrails',
    subtitle: 'Verified WCAG AA text ratios over moving optical caustics',
  },
  {
    id: 'export',
    title: 'Direct Code Export',
    subtitle: 'Copy CSS tokens, React state bindings, or GLSL uniforms',
  },
];

type SpringPresetKey = 'snappy' | 'fluid' | 'weighted';

const SPRING_PRESETS: Record<
  SpringPresetKey,
  {
    label: string;
    stiffness: number;
    damping: number;
    mass: number;
    path: string;
  }
> = {
  snappy: {
    label: 'Snappy (k=420)',
    stiffness: 420,
    damping: 26,
    mass: 0.8,
    path: 'M 8 88 Q 42 14, 86 44 T 164 46 T 252 46',
  },
  fluid: {
    label: 'Fluid (k=210)',
    stiffness: 210,
    damping: 18,
    mass: 1.0,
    path: 'M 8 88 C 46 8, 72 22, 108 58 C 138 78, 174 36, 210 46 L 252 46',
  },
  weighted: {
    label: 'Weighted (k=130)',
    stiffness: 130,
    damping: 22,
    mass: 1.35,
    path: 'M 8 88 C 58 88, 92 38, 165 44 C 204 47, 228 46, 252 46',
  },
};

type ExportFormat = 'css' | 'react' | 'glsl';

export function ArchitectureSection() {
  const {
    palette,
    blur,
    rimIntensity,
    viscosity,
    refraction,
    isPaused,
    togglePaused,
    generatedCss,
  } = useOptical();

  const [activeTab, setActiveTab] = useState<CapabilityId>('shader');
  const [springPreset, setSpringPreset] = useState<SpringPresetKey>('fluid');
  const [puckRight, setPuckRight] = useState(false);
  const [scrimEnabled, setScrimEnabled] = useState(true);
  const [exportFormat, setExportFormat] = useState<ExportFormat>('css');
  const [copiedSnippet, setCopiedSnippet] = useState(false);

  const activeSpring = SPRING_PRESETS[springPreset];

  const exportSnippets: Record<ExportFormat, string> = {
    css: generatedCss,
    react: `<SpecularCard
  variant="glass"
  style={{
    '--glass-blur': '${blur}px',
    '--glass-rim': '${rimIntensity.toFixed(2)}',
    '--accent-primary': '${palette.accentHex}',
  }}
>
  {children}
</SpecularCard>`,
    glsl: `uniform vec3 uColorA = vec3(${palette.shaderColorA.join(', ')});
uniform vec3 uColorB = vec3(${palette.shaderColorB.join(', ')});
uniform float uViscosity = ${viscosity.toFixed(2)};
uniform float uRefraction = ${refraction.toFixed(2)};`,
  };

  const handleCopySnippet = async () => {
    const text = exportSnippets[exportFormat];
    await copyTextSafely(text);
    setCopiedSnippet(true);
    window.setTimeout(() => setCopiedSnippet(false), 2000);
  };

  return (
    <section
      id="architecture"
      className="relative z-10 mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24"
    >
      <ScrollScene preset="monolith-expand">
        <div className="obsidian-panel rounded-3xl p-5 sm:p-8 lg:p-10">
        <div className="grid gap-8 lg:grid-cols-[0.88fr_1.12fr] lg:gap-10">
          <div className="min-w-0">
            <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#9AA6B8]">
              Architecture
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-[-0.025em] text-[#F3F5F8] sm:text-4xl">
              Engineered for real frames, not static mockups.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[#C2CBD8] sm:text-base">
              Glass surfaces sit on solid architectural foundations so the page
              keeps sharp hierarchy, accessible contrast, and predictable frame
              times.
            </p>

            <div
              role="tablist"
              aria-label="Architecture capabilities"
              className="mt-7 space-y-2"
            >
              {CAPABILITIES.map((cap) => {
                const selected = activeTab === cap.id;
                return (
                  <button
                    key={cap.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setActiveTab(cap.id)}
                    className={`w-full rounded-2xl border px-4 py-3.5 text-left transition-colors ${
                      selected
                        ? 'border-white/28 bg-[#07090D] text-[#F3F5F8]'
                        : 'border-white/10 bg-white/[0.02] text-[#C2CBD8] hover:border-white/20 hover:text-[#F3F5F8]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-sm font-semibold">{cap.title}</span>
                      {selected && (
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: palette.accentHex }}
                          aria-hidden="true"
                        />
                      )}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#9AA6B8]">
                      {cap.subtitle}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex min-w-0 flex-col justify-between rounded-2xl border border-white/10 bg-[#07090D] p-5 sm:p-6">
            <AnimatePresence mode="wait">
              {activeTab === 'shader' && (
                <motion.div
                  key="shader"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.22 }}
                  className="flex h-full flex-col justify-between gap-6"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-xl font-semibold text-[#F3F5F8]">
                        Incompressible WebGL2 fluid solver
                      </h3>
                      <span className="font-mono text-xs text-[#9AA6B8]">
                        max RGB 0.45
                      </span>
                    </div>
                    <p className="mt-3 text-sm leading-relaxed text-[#C2CBD8]">
                      Ping-pong half-float framebuffers solve advection,
                      vorticity confinement, and pressure projection on the GPU
                      while filmic tone-mapping preserves text legibility.
                    </p>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-xl border border-white/10 bg-[#0D1118] p-4">
                      <div className="text-xs text-[#9AA6B8]">Active mode</div>
                      <div className="mt-1 text-sm font-semibold text-[#F3F5F8]">
                        {isPaused ? 'Static frame paused' : 'Continuous 60fps loop'}
                      </div>
                    </div>
                    <div className="rounded-xl border border-white/10 bg-[#0D1118] p-4">
                      <div className="text-xs text-[#9AA6B8]">Fallback path</div>
                      <div className="mt-1 text-sm font-semibold text-[#F3F5F8]">
                        WebGL1 + CSS radial gradient
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
                    <span className="text-xs text-[#9AA6B8]">
                      Toggle ambient shader motion at any time:
                    </span>
                    <button
                      type="button"
                      onClick={togglePaused}
                      className="inline-flex min-h-[44px] items-center rounded-xl border border-white/20 bg-white/[0.06] px-4 text-sm font-medium text-[#F3F5F8] transition-colors hover:bg-white/[0.12]"
                    >
                      {isPaused ? 'Resume fluid motion' : 'Pause fluid motion'}
                    </button>
                  </div>
                </motion.div>
              )}

              {activeTab === 'springs' && (
                <motion.div
                  key="springs"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.22 }}
                  className="flex h-full flex-col justify-between gap-5"
                >
                  <div className="min-w-0">
                    <h3 className="text-xl font-semibold text-[#F3F5F8]">
                      Interactive spring curve &amp; track
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#C2CBD8]">
                      Switch stiffness profiles and launch the calibrated puck to
                      compare settle time and overshoot.
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {(['snappy', 'fluid', 'weighted'] as SpringPresetKey[]).map(
                      (key) => {
                        const selected = springPreset === key;
                        return (
                          <button
                            key={key}
                            type="button"
                            onClick={() => setSpringPreset(key)}
                            className={`min-h-[40px] rounded-xl border px-3.5 text-xs font-medium transition-colors ${
                              selected
                                ? 'border-transparent text-[#07090D]'
                                : 'border-white/15 bg-[#0D1118] text-[#C2CBD8] hover:text-[#F3F5F8]'
                            }`}
                            style={
                              selected
                                ? { backgroundColor: palette.accentHex }
                                : undefined
                            }
                          >
                            {SPRING_PRESETS[key].label}
                          </button>
                        );
                      }
                    )}
                  </div>

                  <div className="rounded-2xl border border-white/10 bg-[#0D1118] p-4">
                    <svg
                      viewBox="0 0 260 100"
                      className="h-24 w-full"
                      aria-hidden="true"
                    >
                      <line
                        x1="8"
                        y1="46"
                        x2="252"
                        y2="46"
                        stroke="rgba(243,245,248,0.16)"
                        strokeDasharray="4 4"
                      />
                      <path
                        d={activeSpring.path}
                        fill="none"
                        stroke={palette.accentHex}
                        strokeWidth="2.2"
                        strokeLinecap="round"
                      />
                    </svg>

                    <div className="mt-3 rounded-xl border border-white/10 bg-[#07090D] p-2">
                      <div className="relative flex h-10 items-center">
                        <motion.div
                          animate={{ x: puckRight ? 'calc(100% - 44px)' : '0%' }}
                          transition={{
                            type: 'spring',
                            stiffness: activeSpring.stiffness,
                            damping: activeSpring.damping,
                            mass: activeSpring.mass,
                          }}
                          className="h-8 w-11 rounded-lg"
                          style={{ backgroundColor: palette.accentHex }}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-3">
                    <span className="font-mono text-xs text-[#9AA6B8]">
                      stiffness {activeSpring.stiffness} / damping{' '}
                      {activeSpring.damping}
                    </span>
                    <button
                      type="button"
                      onClick={() => setPuckRight((prev) => !prev)}
                      className="inline-flex min-h-[44px] items-center rounded-xl bg-[#F3F5F8] px-4 text-sm font-semibold text-[#07090D] transition-colors hover:bg-[#DCE4EE]"
                    >
                      Run spring puck
                    </button>
                  </div>
                </motion.div>
              )}

              {activeTab === 'contrast' && (
                <motion.div
                  key="contrast"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.22 }}
                  className="flex h-full flex-col justify-between gap-5"
                >
                  <div className="min-w-0">
                    <h3 className="text-xl font-semibold text-[#F3F5F8]">
                      Smoked glass legibility check
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#C2CBD8]">
                      Compare Verre&apos;s 74% obsidian smoked backing against
                      an unbacked translucent panel over bright caustic highlights.
                    </p>
                  </div>

                  <div
                    className="relative overflow-hidden rounded-2xl border border-white/12 p-5"
                    style={{
                      background: `radial-gradient(circle at 70% 35%, rgba(${palette.accentRgb}, 0.42), #0D1118 70%)`,
                    }}
                  >
                    <div
                      className="rounded-xl border border-white/20 p-4 transition-colors duration-200"
                      style={{
                        backgroundColor: scrimEnabled
                          ? 'rgba(9, 12, 18, 0.78)'
                          : 'rgba(255, 255, 255, 0.10)',
                        backdropFilter: `blur(${blur}px)`,
                      }}
                    >
                      <p className="text-sm font-semibold text-[#F3F5F8]">
                        Primary foreground sample (#F3F5F8)
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-[#C2CBD8]">
                        Secondary copy (#C2CBD8) stays readable even when the
                        brightest light passes underneath.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
                    <span className="font-mono text-xs text-[#C2CBD8]">
                      {scrimEnabled
                        ? 'With scrim: 10.04:1 primary / 6.70:1 secondary'
                        : 'Unbacked preview: contrast drops over highlight'}
                    </span>
                    <button
                      type="button"
                      onClick={() => setScrimEnabled((prev) => !prev)}
                      className="inline-flex min-h-[44px] items-center rounded-xl border border-white/20 bg-white/[0.06] px-4 text-sm font-medium text-[#F3F5F8] transition-colors hover:bg-white/[0.12]"
                    >
                      {scrimEnabled ? 'Preview raw glass' : 'Restore smoked scrim'}
                    </button>
                  </div>
                </motion.div>
              )}

              {activeTab === 'export' && (
                <motion.div
                  key="export"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.22 }}
                  className="flex h-full flex-col justify-between gap-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h3 className="text-xl font-semibold text-[#F3F5F8]">
                      Direct code output
                    </h3>
                    <div className="inline-flex rounded-xl border border-white/12 bg-[#0D1118] p-1">
                      {(['css', 'react', 'glsl'] as ExportFormat[]).map((fmt) => {
                        const selected = exportFormat === fmt;
                        return (
                          <button
                            key={fmt}
                            type="button"
                            onClick={() => setExportFormat(fmt)}
                            className={`min-h-[34px] rounded-lg px-3 font-mono text-xs uppercase transition-colors ${
                              selected
                                ? 'bg-[#F3F5F8] font-semibold text-[#07090D]'
                                : 'text-[#C2CBD8] hover:text-[#F3F5F8]'
                            }`}
                          >
                            {fmt}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <pre className="overflow-x-auto rounded-2xl border border-white/10 bg-[#0D1118] p-4 font-mono text-xs leading-relaxed text-[#C2CBD8]">
                    <code>{exportSnippets[exportFormat]}</code>
                  </pre>

                  <div className="flex items-center justify-between gap-3">
                    <span className="text-xs text-[#9AA6B8]">
                      Synced to active {palette.label} calibration
                    </span>
                    <button
                      type="button"
                      onClick={handleCopySnippet}
                      aria-live="polite"
                      className="inline-flex min-h-[44px] items-center rounded-xl bg-[#F3F5F8] px-4 text-sm font-semibold text-[#07090D] transition-colors hover:bg-[#DCE4EE]"
                    >
                      {copiedSnippet ? 'Copied snippet' : 'Copy snippet'}
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
        </div>
      </ScrollScene>
    </section>
  );
}
