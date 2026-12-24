import Hero from '../components/home/Hero';
import DiscoverSection from '../components/home/DiscoverSection';
import FeaturedDestinations from '../components/home/FeaturedDestinations';
import BestOffers from '../components/home/BestOffers';
import LatestBlogs from '../components/home/LatestBlogs';
import ReviewsSection from '../components/home/ReviewsSection';
import SEOHead from '../components/common/SEOHead';
import { useTranslation } from 'react-i18next';

import { GuideBlock } from '../components/guide/GuideBlock';

const homeSchema = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: 'FreeWings',
  url: 'https://freewings.ma',
  potentialAction: {
    '@type': 'SearchAction',
    target: 'https://freewings.ma/search?q={search_term_string}',
    'query-input': 'required name=search_term_string',
  },
};

const Home = () => {
  const { t } = useTranslation();

  return (
    <div className="min-h-screen">
      <SEOHead
        title={t('seo.home.title')}
        description={t('seo.home.description')}
        url="/"
        schema={homeSchema}
      />
      <GuideBlock
        title="Decoupled Architecture & Observability"
        description="FreeWings uses a strict decoupled REST API architecture separating presentation (React 18 SPA, Vite + SWC) from business logic (Laravel 10, PHP 8.2). Features a dual-level observability system."
        tech={['Laravel 10', 'React 18', 'RequestTelemetry', 'Web Vitals']}
        value="Ensures independent scalability. The custom middleware injects X-Request-Id headers for HTTP telemetry, while the frontend uses sendBeacon to report unhandled JS errors and Web Vitals (LCP, CLS, INP) to the backend."
        position="right"
      >
        <Hero />
      </GuideBlock>
      <DiscoverSection />
      <FeaturedDestinations />
      <BestOffers />
      <LatestBlogs />
      <ReviewsSection />
    </div>
  );
};

export default Home;
