import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

export type LightSpectrum = 'glacier' | 'mercury' | 'amber';

export interface SpectrumPalette {
  id: LightSpectrum;
  label: string;
  accentHex: string;
  accentRgb: string;
  shaderColorA: [number, number, number];
  shaderColorB: [number, number, number];
  description: string;
}

export const SPECTRUM_PALETTES: Record<LightSpectrum, SpectrumPalette> = {
  glacier: {
    id: 'glacier',
    label: 'Glacier',
    accentHex: '#7CC4E8',
    accentRgb: '124, 196, 232',
    shaderColorA: [0.05, 0.24, 0.38],
    shaderColorB: [0.16, 0.42, 0.54],
    description: 'Cool mineral cyan caustic refraction',
  },
  mercury: {
    id: 'mercury',
    label: 'Mercury',
    accentHex: '#D8E0EB',
    accentRgb: '216, 224, 235',
    shaderColorA: [0.16, 0.21, 0.28],
    shaderColorB: [0.34, 0.40, 0.48],
    description: 'Neutral liquid silver-slate luminance',
  },
  amber: {
    id: 'amber',
    label: 'Amber',
    accentHex: '#E8B974',
    accentRgb: '232, 185, 116',
    shaderColorA: [0.32, 0.20, 0.08],
    shaderColorB: [0.46, 0.32, 0.14],
    description: 'Warm optical tungsten edge highlight',
  },
};

export interface OpticalDefaults {
  spectrum: LightSpectrum;
  blur: number;
  rimIntensity: number;
  viscosity: number;
  refraction: number;
}

export const OPTICAL_DEFAULTS: OpticalDefaults = {
  spectrum: 'glacier',
  blur: 20,
  rimIntensity: 0.24,
  viscosity: 0.48,
  refraction: 0.62,
};

interface OpticalContextValue {
  spectrum: LightSpectrum;
  blur: number;
  rimIntensity: number;
  viscosity: number;
  refraction: number;
  isPaused: boolean;
  isAccessModalOpen: boolean;
  palette: SpectrumPalette;
  generatedCss: string;
  setSpectrum: (spectrum: LightSpectrum) => void;
  setBlur: (blur: number) => void;
  setRimIntensity: (rim: number) => void;
  setViscosity: (viscosity: number) => void;
  setRefraction: (refraction: number) => void;
  resetDefaults: () => void;
  togglePaused: () => void;
  openAccessModal: (triggerEl?: HTMLElement | null) => void;
  closeAccessModal: () => void;
}

const OpticalContext = createContext<OpticalContextValue | null>(null);

export function getSpectrumPalette(spectrum: LightSpectrum): SpectrumPalette {
  return SPECTRUM_PALETTES[spectrum];
}

export function OpticalProvider({ children }: { children: ReactNode }) {
  const [spectrum, setSpectrum] = useState<LightSpectrum>(OPTICAL_DEFAULTS.spectrum);
  const [blur, setBlur] = useState<number>(OPTICAL_DEFAULTS.blur);
  const [rimIntensity, setRimIntensity] = useState<number>(OPTICAL_DEFAULTS.rimIntensity);
  const [viscosity, setViscosity] = useState<number>(OPTICAL_DEFAULTS.viscosity);
  const [refraction, setRefraction] = useState<number>(OPTICAL_DEFAULTS.refraction);
  const [isPaused, setIsPaused] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const [isAccessModalOpen, setIsAccessModalOpen] = useState<boolean>(false);
  const lastTriggerRef = useRef<HTMLElement | null>(null);

  const palette = SPECTRUM_PALETTES[spectrum];

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--glass-blur', `${blur}px`);
    root.style.setProperty('--glass-rim', rimIntensity.toFixed(2));
    root.style.setProperty('--accent-primary', palette.accentHex);
    root.style.setProperty('--accent-rgb', palette.accentRgb);
  }, [blur, rimIntensity, palette]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = (event: MediaQueryListEvent) => {
      setIsPaused(event.matches);
    };
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  const resetDefaults = useCallback(() => {
    setSpectrum(OPTICAL_DEFAULTS.spectrum);
    setBlur(OPTICAL_DEFAULTS.blur);
    setRimIntensity(OPTICAL_DEFAULTS.rimIntensity);
    setViscosity(OPTICAL_DEFAULTS.viscosity);
    setRefraction(OPTICAL_DEFAULTS.refraction);
  }, []);

  const togglePaused = useCallback(() => {
    setIsPaused((prev) => !prev);
  }, []);

  const openAccessModal = useCallback((triggerEl?: HTMLElement | null) => {
    if (triggerEl) {
      lastTriggerRef.current = triggerEl;
    } else if (document.activeElement instanceof HTMLElement) {
      lastTriggerRef.current = document.activeElement;
    }
    setIsAccessModalOpen(true);
  }, []);

  const closeAccessModal = useCallback(() => {
    setIsAccessModalOpen(false);
    const trigger = lastTriggerRef.current;
    if (trigger && document.contains(trigger)) {
      window.requestAnimationFrame(() => trigger.focus());
    }
  }, []);

  const generatedCss = useMemo(() => {
    return `.verre-glass-surface {
  /* Spectrum: ${palette.label} (${palette.accentHex}) */
  background: rgba(8, 11, 17, 0.78);
  backdrop-filter: blur(${blur}px) saturate(1.5);
  -webkit-backdrop-filter: blur(${blur}px) saturate(1.5);
  border: 1px solid rgba(243, 245, 248, ${rimIntensity.toFixed(2)});
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.14),
    0 24px 48px -28px rgba(0, 0, 0, 0.72);
  /* Fluid uniforms: viscosity ${viscosity.toFixed(2)}, refraction ${refraction.toFixed(2)} */
}`;
  }, [palette, blur, rimIntensity, viscosity, refraction]);

  const value = useMemo<OpticalContextValue>(
    () => ({
      spectrum,
      blur,
      rimIntensity,
      viscosity,
      refraction,
      isPaused,
      isAccessModalOpen,
      palette,
      generatedCss,
      setSpectrum,
      setBlur,
      setRimIntensity,
      setViscosity,
      setRefraction,
      resetDefaults,
      togglePaused,
      openAccessModal,
      closeAccessModal,
    }),
    [
      spectrum,
      blur,
      rimIntensity,
      viscosity,
      refraction,
      isPaused,
      isAccessModalOpen,
      palette,
      generatedCss,
      resetDefaults,
      togglePaused,
      openAccessModal,
      closeAccessModal,
    ]
  );

  return <OpticalContext.Provider value={value}>{children}</OpticalContext.Provider>;
}

export function useOptical() {
  const ctx = useContext(OpticalContext);
  if (!ctx) {
    throw new Error('useOptical must be used inside OpticalProvider');
  }
  return ctx;
}
