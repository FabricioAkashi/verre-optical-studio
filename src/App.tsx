import { MotionConfig } from 'motion/react';
import { OpticalProvider, useOptical } from './context/OpticalContext';
import { useSmoothScroll } from './hooks/useSmoothScroll';
import { FluidCanvas } from './components/FluidCanvas';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { OpticalLayersStage } from './components/OpticalLayersStage';
import { LivePlayground } from './components/LivePlayground';
import { LiquidImageSection } from './components/LiquidImageSection';
import { KineticStudiesSection } from './components/KineticStudiesSection';
import { ArchitectureSection } from './components/ArchitectureSection';
import { AccessSection } from './components/AccessSection';
import { Footer } from './components/Footer';
import { AccessModal } from './components/AccessModal';

function StudioShell() {
  const { isPaused } = useOptical();
  useSmoothScroll(isPaused);

  return (
    <div className="relative min-h-[100dvh] text-[#F3F5F8]">
      <FluidCanvas />
      <Navbar />
      <main id="main-content" className="relative z-10">
        <HeroSection />
        <OpticalLayersStage />
        <LivePlayground />
        <LiquidImageSection />
        <KineticStudiesSection />
        <ArchitectureSection />
        <AccessSection />
      </main>
      <Footer />
      <AccessModal />
    </div>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <OpticalProvider>
        <StudioShell />
      </OpticalProvider>
    </MotionConfig>
  );
}
