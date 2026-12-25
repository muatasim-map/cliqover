import A from '@/components/sections/A';
import Intro from '@/components/sections/Intro';
import Navigation from '@/components/sections/Navigation';
import Hero from '@/components/sections/Hero';
import Statement from '@/components/sections/Statement';
import Work from '@/components/sections/Work';
import Labs from '@/components/sections/Labs';
import Again from '@/components/sections/Again';
import Showreel from '@/components/sections/Showreel';
import Capabilities from '@/components/sections/Capabilities';
import LivingRibbon from '@/components/ui/LivingRibbon';
import Method from '@/components/sections/Method';
import Contact from '@/components/sections/Contact';
import Footer from '@/components/sections/Footer';
import Motion from '@/components/Motion';
import ScrollAhead from '@/components/ui/ScrollAhead';
import FluidCursor from '@/components/ui/FluidCursor';

export default function Page() {
  return (
    <>
      <A />
      <Intro />
      <Navigation />
      <main id="main">
        <Hero />
        <div className="living-ribbon-band">
          <LivingRibbon />
          <Statement />
          <Capabilities />
          <Work />
        </div>
        <Labs />
        <Again />
        <Showreel />
        <Method />
        <Contact />
      </main>
      <Footer />
      <Motion />
      <ScrollAhead />
      <FluidCursor />
    </>
  );
}
