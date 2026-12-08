import { useEffect } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { scrollStore } from '../lib/scrollStore';

gsap.registerPlugin(ScrollTrigger);

let activeLenis: Lenis | null = null;

export function scrollToId(id: string) {
  const cleanId = id.startsWith('#') ? id.slice(1) : id;
  const target = document.getElementById(cleanId);
  if (!target) return;

  if (activeLenis) {
    activeLenis.scrollTo(target, { offset: -24, duration: 1.0 });
    return;
  }

  target.scrollIntoView({ behavior: 'auto', block: 'start' });
}

export function scrollToY(top: number) {
  if (activeLenis) {
    activeLenis.scrollTo(top, { duration: 0.75 });
    return;
  }

  window.scrollTo({ top, behavior: 'auto' });
}

export function useSmoothScroll(isPaused: boolean) {
  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced || isPaused) {
      activeLenis = null;
      const handleNativeScroll = () => {
        const docHeight =
          document.documentElement.scrollHeight - window.innerHeight;
        scrollStore.targetY = window.scrollY;
        scrollStore.progress = docHeight > 0 ? window.scrollY / docHeight : 0;
        scrollStore.velocity = 0;
      };
      handleNativeScroll();
      window.addEventListener('scroll', handleNativeScroll, { passive: true });
      return () => {
        window.removeEventListener('scroll', handleNativeScroll);
      };
    }

    const lenis = new Lenis({
      lerp: 0.09,
      smoothWheel: true,
      wheelMultiplier: 0.9,
      touchMultiplier: 1.2,
    });

    activeLenis = lenis;

    lenis.on('scroll', (e: { scroll: number; progress: number; velocity: number }) => {
      ScrollTrigger.update();
      scrollStore.targetY = e.scroll;
      scrollStore.progress = e.progress;
      scrollStore.velocity = e.velocity;
    });

    const onTick = (time: number) => {
      lenis.raf(time * 1000);
    };

    gsap.ticker.add(onTick);
    gsap.ticker.lagSmoothing(0);

    let cancelled = false;
    ScrollTrigger.refresh();
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) {
          ScrollTrigger.refresh();
        }
      });
    }

    return () => {
      cancelled = true;
      gsap.ticker.remove(onTick);
      lenis.destroy();
      if (activeLenis === lenis) {
        activeLenis = null;
      }
    };
  }, [isPaused]);
}
