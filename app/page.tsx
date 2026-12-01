import { BentoFeatures } from '@/components/ui/animated-bento-features';
import { GridSpacer } from '@/components/ui/grid-spacer';
import AnnouncementBar from './home-sections/AnnouncementBar';
import Hero from './home-sections/Hero';
import TrustStrip from './home-sections/TrustStrip';
import HeroPanel from './home-sections/HeroPanel';
import QuoteStrip from './home-sections/QuoteStrip';
import ProductPreview from './home-sections/ProductPreview';
import GitHubSetup from './home-sections/GitHubSetup';
import DataFeatures from './home-sections/DataFeatures';
import PricingTeaser from './home-sections/PricingTeaser';
import Faq from './home-sections/Faq';
import FinalCTA from './home-sections/FinalCTA';
import Footer from './home-sections/Footer';
import LandingNav from './landing-nav';
import s from './landing.module.css';
import h from './home.module.css';
import { clerkConfigured } from '@/lib/clerk-config';

export default function Home() {
  return (
    <div className={`${s.landing} ${h.site}`}>
      <a className={s.skip} href="#main">
        Skip to content
      </a>

      <AnnouncementBar />
      <div className={h.navigation}><LandingNav authEnabled={clerkConfigured} /></div>

      <main id="main" className={h.home} tabIndex={-1}>
        <Hero />

        <TrustStrip />
        <GridSpacer />
        <HeroPanel />
        <GridSpacer />
        <QuoteStrip />
        <GridSpacer />
        <ProductPreview />

        <GridSpacer />
        <BentoFeatures />
        <DataFeatures />
        <GitHubSetup />

        <PricingTeaser />

        <GridSpacer cols={3} height={170} />
        <Faq />
        <GridSpacer cols={3} height={170} close />

        <FinalCTA />
      </main>

      <Footer />
    </div>
  );
}
