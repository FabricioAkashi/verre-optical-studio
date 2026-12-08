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
import { SpecularCard } from './SpecularCard';

interface SampleArtwork {
  id: LightSpectrum;
  index: string;
  label: string;
  src: string;
  alt: string;
  caption: string;
}

const ARTWORKS: Record<LightSpectrum, SampleArtwork> = {
  glacier: {
    id: 'glacier',
    index: '01',
    label: 'Glacier Prism',
    src: '/samples/glacier-prism.jpg',
    alt: 'Architectural beveled crystal glass prism refracting cool glacier-cyan caustic light on obsidian slate',
    caption: 'Beveled crystal refraction on dark mineral slate',
  },
  mercury: {
    id: 'mercury',
    index: '02',
    label: 'Mercury Chrome',
    src: '/samples/mercury-wave.jpg',
    alt: 'Sculptural dark liquid mercury chrome waves with smooth metallic slate reflections on charcoal obsidian',
    caption: 'Folded liquid metal wave reflections',
  },
  amber: {
    id: 'amber',
    index: '03',
    label: 'Amber Lens',
    src: '/samples/amber-lens.jpg',
    alt: 'Architectural fluted optical glass lens refracting warm amber tungsten light streaks in an obsidian darkroom',
    caption: 'Fluted optical glass with warm tungsten dispersion',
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
  const [isRippling, setIsRippling] = useState(false);

  const activeArtwork = ARTWORKS[spectrum];

  return (
    <section
      id="samples"
      className="relative z-10 mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24"
    >
      <ScrollScene preset="aperture-rise">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#9AA6B8]">
              Animation Samples / 01
            </p>
            <h2 className="mt-2.5 text-3xl font-semibold tracking-[-0.025em] text-[#F3F5F8] sm:text-4xl">
              Elastic fluid refraction on live imagery.
            </h2>
          </div>
          <p className="max-w-md text-sm leading-relaxed text-[#C2CBD8]">
            Sweep your pointer or tap across the frame to ripple the optical
            surface. Wave energy dissipates back to a razor-sharp image on a
            tuned spring curve.
          </p>
        </div>

        <SpecularCard
          variant="glass"
          className="mt-8 rounded-3xl p-4 sm:p-6"
        >
          <div className="relative aspect-[4/3] w-full overflow-hidden rounded-2xl border border-white/12 sm:aspect-[16/9]">
            <FluidImageCanvas
              src={activeArtwork.src}
              alt={activeArtwork.alt}
              returnPreset={returnPreset}
              rippleTrigger={rippleTrigger}
              onActivityChange={setIsRippling}
            />

            <div className="pointer-events-none absolute left-3 top-3 z-10 flex items-center gap-2 rounded-xl border border-white/15 bg-[#07090D]/80 px-3 py-1.5 backdrop-blur-md">
              <span
                className="h-2 w-2 rounded-full transition-colors duration-200"
                style={{
                  backgroundColor: isRippling ? palette.accentHex : '#9AA6B8',
                }}
                aria-hidden="true"
              />
              <span className="font-mono text-xs text-[#F3F5F8]">
                {isRippling ? 'Surface: Rippling' : 'Surface: Settled'}
              </span>
            </div>

            <div className="pointer-events-none absolute bottom-3 left-3 right-3 z-10 hidden items-center justify-between rounded-xl border border-white/12 bg-[#07090D]/78 px-3.5 py-2 text-xs text-[#C2CBD8] backdrop-blur-md sm:flex">
              <span>{activeArtwork.caption}</span>
              <span className="font-mono text-[#F3F5F8]">
                Pass pointer or click to ripple
              </span>
            </div>
          </div>

          <div className="mt-5 flex flex-col gap-4 border-t border-white/10 pt-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Sample optical artwork">
              {(['glacier', 'mercury', 'amber'] as LightSpectrum[]).map((id) => {
                const item = ARTWORKS[id];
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
                        : 'border-white/14 bg-[#07090D]/70 text-[#C2CBD8] hover:border-white/28 hover:text-[#F3F5F8]'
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

            <div className="flex flex-wrap items-center gap-2">
              <div
                className="inline-flex rounded-xl border border-white/12 bg-[#07090D]/80 p-1"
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
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-white/20 bg-white/[0.06] px-4 text-xs font-semibold text-[#F3F5F8] transition-colors hover:bg-white/[0.12] active:scale-[0.98]"
              >
                Trigger ripple
              </button>
            </div>
          </div>
        </SpecularCard>
      </ScrollScene>
    </section>
  );
}
