import { useRef, useState, type PointerEvent } from 'react';
import {
  LayoutGroup,
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import { useOptical } from '../context/OpticalContext';
import { SpecularCard } from './SpecularCard';

interface MagneticNode {
  id: string;
  label: string;
  role: string;
  baseX: number;
  baseY: number;
}

const MAGNETIC_NODES: MagneticNode[] = [
  {
    id: 'prism',
    label: 'Prism',
    role: 'Splits incident light channels along surface displacement vectors.',
    baseX: 0.2,
    baseY: 0.28,
  },
  {
    id: 'caustic',
    label: 'Caustic',
    role: 'Advects continuous light curves without blowing out foreground text.',
    baseX: 0.5,
    baseY: 0.2,
  },
  {
    id: 'spring',
    label: 'Spring',
    role: 'Returns displaced interface panels with deterministic damping.',
    baseX: 0.8,
    baseY: 0.3,
  },
  {
    id: 'scrim',
    label: 'Scrim',
    role: 'Locks smoked glass contrast above 6.7:1 over moving highlights.',
    baseX: 0.32,
    baseY: 0.54,
  },
  {
    id: 'bevel',
    label: 'Bevel',
    role: 'Traces a 1px specular gradient rim around pointer proximity.',
    baseX: 0.66,
    baseY: 0.56,
  },
  {
    id: 'vortex',
    label: 'Vortex',
    role: 'Preserves curl momentum across pointer strokes in the fluid field.',
    baseX: 0.22,
    baseY: 0.78,
  },
  {
    id: 'lens',
    label: 'Lens',
    role: 'Applies subtle cover-fit chromatic dispersion on elastic ripples.',
    baseX: 0.76,
    baseY: 0.78,
  },
];

type MorphState = 'compact' | 'inspector' | 'expanded';

const RIBBON_TOP = [
  'Refraction',
  'Elasticity',
  'Momentum',
  'Specular',
  'Caustics',
  'Damping',
];

const RIBBON_BOTTOM = [
  'Navier-Stokes',
  'Bevel Rim',
  'Shared Layout',
  'Spring Curve',
  'Obsidian Glass',
  'Chromatic',
];

export function KineticStudiesSection() {
  const { palette, blur, rimIntensity, viscosity, isPaused } = useOptical();
  const prefersReduced = useReducedMotion();
  const disableMotion = isPaused || Boolean(prefersReduced);

  const ribbonRef = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: ribbonRef,
    offset: ['start end', 'end start'],
  });
  const smoothScroll = useSpring(scrollYProgress, {
    stiffness: 140,
    damping: 26,
    mass: 0.25,
  });
  const rowLeftX = useTransform(smoothScroll, [0, 1], ['4%', '-14%']);
  const rowRightX = useTransform(smoothScroll, [0, 1], ['-14%', '4%']);

  const fieldRef = useRef<HTMLDivElement | null>(null);
  const [pointerPos, setPointerPos] = useState<{
    x: number;
    y: number;
    active: boolean;
  }>({ x: 0.5, y: 0.5, active: false });
  const [selectedNodeId, setSelectedNodeId] = useState<string>('prism');

  const [morphState, setMorphState] = useState<MorphState>('inspector');

  const handleFieldPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (disableMotion || e.pointerType !== 'mouse') return;
    const rect = e.currentTarget.getBoundingClientRect();
    setPointerPos({
      x: (e.clientX - rect.left) / Math.max(rect.width, 1),
      y: (e.clientY - rect.top) / Math.max(rect.height, 1),
      active: true,
    });
  };

  const handleFieldLeave = () => {
    setPointerPos((prev) => ({ ...prev, active: false }));
  };

  const selectedNode =
    MAGNETIC_NODES.find((node) => node.id === selectedNodeId) ?? MAGNETIC_NODES[0];

  return (
    <section
      id="kinetics"
      className="relative z-10 mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#9AA6B8]">
            Animation Samples / 02
          </p>
          <h2 className="mt-2.5 text-3xl font-semibold tracking-[-0.025em] text-[#F3F5F8] sm:text-4xl">
            Scroll kinetics, proximity springs, and layout morphs.
          </h2>
        </div>
        <p className="max-w-md text-sm leading-relaxed text-[#C2CBD8]">
          Three additional motion primitives running on composited transforms
          with keyboard and touch equivalents built in.
        </p>
      </div>

      {/* Band 1: Scroll-driven opposing kinetic typography ribbon */}
      <div
        ref={ribbonRef}
        className="obsidian-panel mt-8 overflow-hidden rounded-3xl py-6 sm:py-8"
      >
        <motion.div
          style={disableMotion ? undefined : { x: rowLeftX }}
          className="flex w-max items-baseline gap-6 px-6 whitespace-nowrap"
        >
          {[...RIBBON_TOP, ...RIBBON_TOP].map((word, idx) => (
            <span key={`${word}-${idx}`} className="inline-flex items-baseline gap-6">
              <span
                className={
                  idx % 2 === 0
                    ? 'font-serif text-3xl italic text-[#F3F5F8] sm:text-5xl'
                    : 'text-2xl font-semibold tracking-tight text-[#C2CBD8] sm:text-4xl'
                }
              >
                {word}
              </span>
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: palette.accentHex }}
              />
            </span>
          ))}
        </motion.div>

        <motion.div
          style={disableMotion ? undefined : { x: rowRightX }}
          className="mt-4 flex w-max items-baseline gap-6 px-6 whitespace-nowrap"
        >
          {[...RIBBON_BOTTOM, ...RIBBON_BOTTOM].map((word, idx) => (
            <span key={`${word}-${idx}`} className="inline-flex items-baseline gap-6">
              <span
                className={
                  idx % 2 === 1
                    ? 'font-serif text-3xl italic sm:text-5xl'
                    : 'text-2xl font-semibold tracking-tight text-[#9AA6B8] sm:text-4xl'
                }
                style={idx % 2 === 1 ? { color: palette.accentHex } : undefined}
              >
                {word}
              </span>
              <span
                aria-hidden="true"
                className="h-px w-6 bg-white/20"
              />
            </span>
          ))}
        </motion.div>
      </div>

      {/* Band 2: Asymmetric interactive studies */}
      <div className="mt-6 grid items-stretch gap-6 lg:grid-cols-[1.12fr_0.88fr]">
        {/* Left: Magnetic glass proximity cluster */}
        <SpecularCard
          variant="glass"
          className="flex min-w-0 flex-col justify-between rounded-3xl p-5 sm:p-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-xs font-medium text-[#9AA6B8]">
                Proximity spring cluster
              </span>
              <h3 className="text-lg font-semibold text-[#F3F5F8]">
                Magnetic Glass Field
              </h3>
            </div>
            <button
              type="button"
              onClick={() => {
                setPointerPos({ x: 0.5, y: 0.5, active: false });
                setSelectedNodeId('prism');
              }}
              className="inline-flex min-h-[40px] items-center rounded-xl border border-white/16 bg-white/[0.04] px-3 text-xs font-medium text-[#C2CBD8] transition-colors hover:border-white/30 hover:text-[#F3F5F8]"
            >
              Center field
            </button>
          </div>

          <div
            ref={fieldRef}
            onPointerMove={handleFieldPointerMove}
            onPointerLeave={handleFieldLeave}
            className="relative my-5 flex min-h-[250px] flex-wrap items-center justify-center gap-3 overflow-hidden rounded-2xl border border-white/10 bg-[#07090D]/65 p-5 sm:min-h-[270px]"
          >
            {MAGNETIC_NODES.map((node) => {
              const isSelected = node.id === selectedNodeId;

              let offsetX = 0;
              let offsetY = 0;
              let scale = 1;

              if (pointerPos.active && !disableMotion) {
                const dx = pointerPos.x - node.baseX;
                const dy = pointerPos.y - node.baseY;
                const dist = Math.hypot(dx, dy);
                if (dist < 0.44 && dist > 0.001) {
                  const influence = Math.pow(1 - dist / 0.44, 1.5);
                  // Gentle magnetic pull toward the cursor within the cluster bounds
                  offsetX = (dx / dist) * influence * 20;
                  offsetY = (dy / dist) * influence * 20;
                  scale = 1 + influence * 0.1;
                }
              }

              return (
                <motion.button
                  key={node.id}
                  type="button"
                  onClick={() => setSelectedNodeId(node.id)}
                  aria-pressed={isSelected}
                  animate={
                    disableMotion
                      ? { x: 0, y: 0, scale: 1 }
                      : { x: offsetX, y: offsetY, scale: isSelected ? Math.max(scale, 1.05) : scale }
                  }
                  transition={{
                    type: 'spring',
                    stiffness: 260,
                    damping: 20,
                    mass: 0.75,
                  }}
                  className={`inline-flex min-h-[44px] items-center rounded-xl border px-4 text-sm font-medium transition-colors ${
                    isSelected
                      ? 'border-transparent text-[#07090D]'
                      : 'border-white/16 bg-[#0D1118]/90 text-[#F3F5F8] hover:border-white/34'
                  }`}
                  style={
                    isSelected
                      ? { backgroundColor: palette.accentHex }
                      : undefined
                  }
                >
                  {node.label}
                </motion.button>
              );
            })}
          </div>

          <div className="rounded-xl border border-white/10 bg-[#07090D]/75 px-4 py-3">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span
                className="font-mono font-medium"
                style={{ color: palette.accentHex }}
              >
                {selectedNode.label}
              </span>
              <span className="font-mono text-[#9AA6B8]">
                Click or move pointer across tokens
              </span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#C2CBD8]">
              {selectedNode.role}
            </p>
          </div>
        </SpecularCard>

        {/* Right: Shared-layout morphing optical card */}
        <div className="obsidian-panel flex min-w-0 flex-col justify-between rounded-3xl p-5 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <span className="text-xs font-medium text-[#9AA6B8]">
                Shared-layout geometry
              </span>
              <h3 className="text-lg font-semibold text-[#F3F5F8]">
                Morphing Optical Card
              </h3>
            </div>

            <div
              role="tablist"
              aria-label="Morph card geometry"
              className="inline-flex rounded-xl border border-white/12 bg-black/40 p-1"
            >
              {(['compact', 'inspector', 'expanded'] as MorphState[]).map((mode) => {
                const active = morphState === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setMorphState(mode)}
                    className={`min-h-[38px] rounded-lg px-2.5 text-xs font-medium capitalize transition-colors ${
                      active
                        ? 'bg-[#F3F5F8] text-[#07090D]'
                        : 'text-[#C2CBD8] hover:text-[#F3F5F8]'
                    }`}
                  >
                    {mode}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="my-5 flex min-h-[250px] items-center justify-center rounded-2xl border border-white/10 bg-[#07090D] p-4 sm:min-h-[270px]">
            <LayoutGroup id="morph-card-group">
              <motion.div
                layout
                transition={{
                  type: 'spring',
                  stiffness: 320,
                  damping: 28,
                }}
                className={`glass-instrument w-full rounded-2xl p-4 ${
                  morphState === 'compact'
                    ? 'max-w-xs'
                    : morphState === 'inspector'
                      ? 'max-w-sm'
                      : 'max-w-full'
                }`}
              >
                <motion.div
                  layout="position"
                  className="flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5">
                    <motion.span
                      layoutId="morph-dot"
                      className="h-2.5 w-2.5 rounded-full"
                      style={{ backgroundColor: palette.accentHex }}
                      aria-hidden="true"
                    />
                    <motion.span
                      layoutId="morph-title"
                      className="text-sm font-semibold text-[#F3F5F8]"
                    >
                      {palette.label} Surface
                    </motion.span>
                  </div>

                  <motion.span
                    layoutId="morph-blur"
                    className="font-mono text-xs text-[#C2CBD8]"
                  >
                    {blur}px
                  </motion.span>
                </motion.div>

                {morphState === 'compact' && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="mt-3 flex items-center justify-between border-t border-white/10 pt-2.5 text-xs text-[#9AA6B8]"
                  >
                    <span>Minimal pill readout</span>
                    <button
                      type="button"
                      onClick={() => setMorphState('expanded')}
                      className="min-h-[36px] rounded-lg px-2.5 font-medium text-[#F3F5F8] hover:bg-white/[0.08]"
                    >
                      Expand
                    </button>
                  </motion.div>
                )}

                {morphState === 'inspector' && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="mt-4 space-y-3 border-t border-white/10 pt-3.5"
                  >
                    <div className="space-y-1.5 text-xs">
                      <div className="flex justify-between text-[#C2CBD8]">
                        <span>Rim opacity</span>
                        <span className="font-mono text-[#F3F5F8]">
                          {Math.round(rimIntensity * 100)}%
                        </span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${Math.round((rimIntensity / 0.45) * 100)}%`,
                            backgroundColor: palette.accentHex,
                          }}
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5 text-xs">
                      <div className="flex justify-between text-[#C2CBD8]">
                        <span>Fluid viscosity</span>
                        <span className="font-mono text-[#F3F5F8]">
                          {viscosity.toFixed(2)}
                        </span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${Math.round(viscosity * 100)}%`,
                            backgroundColor: palette.accentHex,
                          }}
                        />
                      </div>
                    </div>
                  </motion.div>
                )}

                {morphState === 'expanded' && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="mt-4 space-y-3 border-t border-white/10 pt-3.5"
                  >
                    <p className="text-xs leading-relaxed text-[#C2CBD8]">
                      Shared layout springs smoothly interpolate container bounds
                      and sibling positions without CSS height transitions.
                    </p>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="rounded-lg border border-white/10 bg-black/35 px-3 py-2">
                        <div className="text-[#9AA6B8]">Rim</div>
                        <div className="mt-0.5 font-mono text-[#F3F5F8]">
                          {rimIntensity.toFixed(2)}
                        </div>
                      </div>
                      <div className="rounded-lg border border-white/10 bg-black/35 px-3 py-2">
                        <div className="text-[#9AA6B8]">Accent</div>
                        <div className="mt-0.5 font-mono text-[#F3F5F8]">
                          {palette.accentHex}
                        </div>
                      </div>
                    </div>
                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => setMorphState('compact')}
                        className="min-h-[36px] rounded-lg border border-white/14 bg-white/[0.05] px-3 text-xs font-medium text-[#F3F5F8] hover:bg-white/[0.1]"
                      >
                        Collapse
                      </button>
                    </div>
                  </motion.div>
                )}
              </motion.div>
            </LayoutGroup>
          </div>

          <p className="text-xs leading-relaxed text-[#9AA6B8]">
            Switch geometry states above or use the in-card triggers to watch
            bounds and child elements settle cleanly.
          </p>
        </div>
      </div>
    </section>
  );
}
