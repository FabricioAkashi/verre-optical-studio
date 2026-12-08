import { useRef } from 'react';
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'motion/react';
import { useOptical } from '../context/OpticalContext';
import { AccessForm } from './AccessForm';
import { ScrollScene } from './ScrollScene';
import { SpecularCard } from './SpecularCard';

export function AccessSection() {
  const { palette, isPaused } = useOptical();
  const sectionRef = useRef<HTMLElement | null>(null);
  const prefersReduced = useReducedMotion();
  const disableScrollMotion = isPaused || Boolean(prefersReduced);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start 96%', 'start 35%'],
  });

  const smoothLine = useSpring(scrollYProgress, {
    stiffness: 150,
    damping: 28,
    mass: 0.25,
  });

  const lineScale = useTransform(smoothLine, [0, 1], [0, 1]);

  return (
    <section
      ref={sectionRef}
      id="access"
      className="relative z-10 mx-auto max-w-6xl px-4 pb-20 pt-10 sm:px-6 sm:pb-28 sm:pt-14"
    >
      <div aria-hidden="true" className="mb-10 h-px w-full overflow-hidden bg-white/10">
        <motion.div
          className="h-full w-full origin-left"
          style={{
            backgroundColor: palette.accentHex,
            scaleX: disableScrollMotion ? 1 : lineScale,
          }}
        />
      </div>

      <ScrollScene preset="aperture-rise">
        <SpecularCard variant="glass" className="rounded-3xl p-6 sm:p-10 lg:p-12">
          <div className="grid items-start gap-8 lg:grid-cols-[0.9fr_1.1fr] lg:gap-12">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#9AA6B8]">
                Early Studio Preview
              </p>
              <h2 className="mt-3 text-3xl font-semibold tracking-[-0.025em] text-[#F3F5F8] sm:text-4xl">
                Step into the{' '}
                <em
                  className="font-serif font-normal italic"
                  style={{ color: palette.accentHex }}
                >
                  optical
                </em>{' '}
                preview.
              </h2>
              <p className="mt-4 max-w-md text-sm leading-relaxed text-[#C2CBD8] sm:text-base">
                Verre is an interactive concept studio interface. Submit the form
                to verify inline validation, loading feedback, and local
                confirmation directly in your browser.
              </p>
            </div>

            <AccessForm />
          </div>
        </SpecularCard>
      </ScrollScene>
    </section>
  );
}
