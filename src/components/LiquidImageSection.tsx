import { useState } from 'react';
import {
  useOptical,
  type LightSpectrum,
} from '../context/OpticalContext';
import {
  FluidImageCanvas,
  type ElasticReturnPreset,
} from './FluidImageCanvas';
import { ScrollScene } from './ScrollScene';

interface SampleSculpture {
  id: LightSpectrum;
  index: string;
  label: string;
  src: string;
  alt: string;
  caption: string;
}

const SCULPTURES: Record<LightSpectrum, SampleSculpture> = {
  glacier: {
    id: 'glacier',
    index: '01',
    label: 'Glacier Prism',
    src: '/samples/glacier-prism-cutout.png',
    alt: 'Floating frosted crystal geometric prism refracting cool glacier-cyan highlights over open fluid',
    caption: 'Frosted crystal prism with cyan edge refraction',
  },
  mercury: {
    id: 'mercury',
    index: '02',
    label: 'Mercury Torus',
    src: '/samples/mercury-torus-cutout.png',
    alt: 'Floating sculptural liquid-chrome twisted torus ring with silver rim highlights',
    caption: 'Polished liquid-chrome torus with silver rim',
  },
  amber: {
    id: 'amber',
    index: '03',
    label: 'Amber Lens',
    src: '/samples/amber-lens-cutout.png',
    alt: 'Floating faceted optical amber glass sphere-lens with warm tungsten highlights',
    caption: 'Faceted optical amber lens with tungsten dispersion',
  },
};

const RETURN_PRESETS: { id: ElasticReturnPreset; label: string; timing: string }[] = [
  { id: 'snappy', label: 'Snappy', timing: '0.35s' },
  { id: 'liquid', label: 'Liquid', timing: '0.55s' },
  { id: 'gel', label: 'Gel', timing: '0.90s' },
];

export function LiquidImageSection() {
  const { spectrum, setSpectrum, palette } = useOptical();
  const [returnPreset, setReturnPreset] = useState<ElasticReturnPreset>('liquid');
  const [rippleTrigger, setRippleTrigger] = useState(0);
  const [isFlowing, setIsFlowing] = useState(false);

  const activeSculpture = SCULPTURES[spectrum];

  return (
    <section
      id="samples"
      className="relative z-10 mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24"
    >
      <ScrollScene preset="aperture-rise">
        <div className="grid items-center gap-10 lg:grid-cols-[0.82fr_1.18fr] lg:gap-12">
          {/* Left column: Copy & tactile controls */}
          <div className="min-w-0">
            <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#9AA6B8]">
              Animation Samples / 01
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-[-0.025em] text-[#F3F5F8] sm:text-4xl">
              Viscous liquid elasticity on isolated sculpture.
            </h2>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-[#C2CBD8] sm:text-base">
              Each backgroundless sculpture floats openly over the shader
              canvas. Sweep your cursor across the silhouette to pull smooth,
              rounded liquid lobes outward before surface tension draws them
              back to crisp stillness.
            </p>

            <div className="mt-6 inline-flex items-center gap-2 rounded-xl border border-white/14 bg-[#090C12]/80 px-3.5 py-2 backdrop-blur-md">
              <span
                className="h-2 w-2 rounded-full transition-colors duration-200"
                style={{
                  backgroundColor: isFlowing ? palette.accentHex : '#9AA6B8',
                }}
                aria-hidden="true"
              />
              <span className="font-mono text-xs text-[#F3F5F8]">
                {isFlowing ? 'Surface: Flowing' : 'Surface: Settled'}
              </span>
            </div>

            <div className="mt-6 space-y-4">
              <div>
                <p className="mb-2 font-mono text-xs uppercase tracking-[0.1em] text-[#9AA6B8]">
                  Sculpture &amp; Spectrum
                </p>
                <div
                  className="flex flex-wrap items-center gap-2"
                  role="tablist"
                  aria-label="Isolated optical sculpture"
                >
                  {(['glacier', 'mercury', 'amber'] as LightSpectrum[]).map((id) => {
                    const item = SCULPTURES[id];
                    const selected = spectrum === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        role="tab"
                        aria-selected={selected}
                        onClick={() => setSpectrum(id)}
                        className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-3.5 text-xs font-medium transition-colors ${
                          selected
                            ? 'border-transparent text-[#07090D]'
                            : 'border-white/15 bg-[#090C12]/80 text-[#C2CBD8] hover:border-white/30 hover:text-[#F3F5F8]'
                        }`}
                        style={
                          selected ? { backgroundColor: palette.accentHex } : undefined
                        }
                      >
                        <span className="font-mono opacity-80">{item.index}</span>
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="mb-2 font-mono text-xs uppercase tracking-[0.1em] text-[#9AA6B8]">
                  Elastic Return
                </p>
                <div className="flex flex-wrap items-center gap-2.5">
                  <div
                    className="inline-flex rounded-xl border border-white/14 bg-[#090C12]/80 p-1"
                    role="group"
                    aria-label="Elastic return timing"
                  >
                    {RETURN_PRESETS.map((preset) => {
                      const active = returnPreset === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setReturnPreset(preset.id)}
                          className={`min-h-[38px] rounded-lg px-3 text-xs font-medium transition-colors ${
                            active
                              ? 'bg-[#F3F5F8] text-[#07090D]'
                              : 'text-[#C2CBD8] hover:text-[#F3F5F8]'
                          }`}
                        >
                          {preset.label}{' '}
                          <span className="font-mono opacity-75">{preset.timing}</span>
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={() => setRippleTrigger((prev) => prev + 1)}
                    className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-white/22 bg-white/[0.08] px-4 text-xs font-semibold text-[#F3F5F8] transition-colors hover:bg-white/[0.15] active:scale-[0.98]"
                  >
                    Trigger liquid pulse
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Right column: Frameless open floating sculpture with backlight separation */}
          <div className="relative flex min-w-0 flex-col items-center justify-center">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute left-1/2 top-1/2 h-[82%] w-[82%] -translate-x-1/2 -translate-y-1/2 rounded-full transition-colors duration-300"
              style={{
                background: `radial-gradient(circle, rgba(${palette.accentRgb}, 0.28) 0%, rgba(${palette.accentRgb}, 0.08) 42%, transparent 72%)`,
                filter: 'blur(18px)',
              }}
            />

            <div className="relative z-10 aspect-square w-full max-w-[540px]">
              <FluidImageCanvas
                src={activeSculpture.src}
                alt={activeSculpture.alt}
                returnPreset={returnPreset}
                rippleTrigger={rippleTrigger}
                onActivityChange={setIsFlowing}
              />
            </div>

            <p className="relative z-10 mt-2 text-center font-mono text-xs text-[#9AA6B8]">
              {activeSculpture.caption}. Pass cursor across the sculpture or click to pull liquid lobes.
            </p>
          </div>
        </div>
      </ScrollScene>
    </section>
  );
}
