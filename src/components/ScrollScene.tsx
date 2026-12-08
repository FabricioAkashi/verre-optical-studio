import { useRef, type ReactNode } from 'react';
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import { useOptical } from '../context/OpticalContext';

export type ScrollPreset = 'hero-exit' | 'aperture-rise' | 'monolith-expand';

interface ScrollSceneProps {
  preset: ScrollPreset;
  children: ReactNode;
  className?: string;
}

const PRESET_CONFIG: Record<
  ScrollPreset,
  {
    offset: ['start start', 'end start'] | ['start 96%', 'start 22%'] | ['start 96%', 'start 20%'];
    y: [number, number];
    scale: [number, number];
    opacity: [number, number];
  }
> = {
  'hero-exit': {
    offset: ['start start', 'end start'],
    y: [0, -80],
    scale: [1, 0.93],
    opacity: [1, 0.18],
  },
  'aperture-rise': {
    offset: ['start 96%', 'start 22%'],
    y: [72, 0],
    scale: [0.93, 1],
    opacity: [0.22, 1],
  },
  'monolith-expand': {
    offset: ['start 96%', 'start 20%'],
    y: [84, 0],
    scale: [0.9, 1],
    opacity: [0.35, 1],
  },
};

export function ScrollScene({ preset, children, className = '' }: ScrollSceneProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { isPaused } = useOptical();
  const prefersReduced = useReducedMotion();
  const cfg = PRESET_CONFIG[preset];

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: cfg.offset,
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 150,
    damping: 28,
    mass: 0.25,
  });

  const y = useTransform(smoothProgress, [0, 1], cfg.y);
  const scale = useTransform(smoothProgress, [0, 1], cfg.scale);
  const opacity = useTransform(smoothProgress, [0, 1], cfg.opacity);

  const disableScrollMotion = isPaused || Boolean(prefersReduced);

  return (
    <div ref={containerRef} className={className}>
      <motion.div
        style={
          disableScrollMotion
            ? undefined
            : {
                y,
                scale,
                opacity,
                willChange: 'transform, opacity',
              }
        }
      >
        {children}
      </motion.div>
    </div>
  );
}
