
import Hero from '../components/home/Hero';
import DiscoverSection from '../components/home/DiscoverSection';
import FeaturedDestinations from '../components/home/FeaturedDestinations';
import BestOffers from '../components/home/BestOffers';
import LatestBlogs from '../components/home/LatestBlogs';
import ReviewsSection from '../components/home/ReviewsSection';

const Home = () => {
  return (
    <main className="min-h-screen">
      <Hero />
      <DiscoverSection />
      <FeaturedDestinations />
      <BestOffers />
      <LatestBlogs />
      <ReviewsSection />
    </main>
  );
};

export default Home;
