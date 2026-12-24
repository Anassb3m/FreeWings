import apiService from '../services/api';
import MarketplaceCatalog from '../components/catalog/MarketplaceCatalog';
import { CatalogSort } from '../lib/catalog';
import { Tour } from '../types';

const tourSortOptions: Array<{ id: CatalogSort; label: string }> = [
  { id: 'most-popular', label: 'Trending' },
  { id: 'best-rated', label: 'Top Rated' },
  { id: 'least-popular', label: 'Recent' },
];

import { GuideBlock } from '../components/guide/GuideBlock';

const Tours = () => (
  <GuideBlock
    title="Secure CMI Payment Pipeline"
    description="All tours support online booking with 3D Secure Moroccan CMI payment. Transactions are protected by HMAC-SHA512 payload signatures."
    tech={['CMI Gateway', 'HMAC-SHA512', 'Webhook Idempotency']}
    value="Zero card data touches our servers. The backend enforces payment idempotent firstOrCreate logic, and real-time polling ensures transactional reconciliation."
    position="bottom"
  >
    <MarketplaceCatalog<Tour>
      queryKey="tours"
      loadItems={(params) => apiService.getTours(params)}
      seo={{
        title: 'Morocco Tours & Guided Experiences',
        description: 'Book verified Morocco tours, Sahara journeys, cultural walks, food routes, and private guided experiences curated by FreeWings.',
        url: '/tours',
      }}
      hero={{
        eyebrow: 'Curated adventures',
        title: 'Tours &',
        accent: 'Insights',
        copy: 'Verified guides, clear capacity, real meeting points, and Morocco routes designed for high-confidence booking.',
        image: 'https://images.unsplash.com/photo-1542401886-65d6c61db217?w=2000&auto=format&fit=crop',
        alt: 'Moroccan Sahara dunes tour',
      }}
      search={{
        id: 'tour-search',
        label: 'Search tours',
        placeholder: 'Search Sahara, Atlas, food walks...',
        selectors: [(tour) => tour.title, (tour) => tour.description, (tour) => tour.meeting_point],
      }}
      sortOptions={tourSortOptions}
      resultLabels={{
        singular: 'tour',
        plural: 'tours',
        ready: 'ready to join',
        emptyTitle: 'No tours found',
        emptyCopy: 'Try Sahara, Atlas, Fes, Chefchaouen, food, or photography.',
        loadMore: 'Load More Adventures',
        unavailable: 'Tours unavailable',
      }}
      favoriteType="Tour"
      itemTitle={(tour) => tour.title}
      itemRoute={(tour) => `/tours/${tour.id}`}
      itemMediaFallback="https://images.unsplash.com/photo-1542401886-65d6c61db217?w=800&auto=format&fit=crop&q=60"
      itemBadge={(tour) => `${tour.duration_days ?? 1} day${(tour.duration_days ?? 1) === 1 ? '' : 's'}`}
      itemMicrocopy={(tour) => `Capacity: ${tour.capacity ?? 'limited'} guests`}
      itemPriceLabel="Starting from"
      itemPrice={(tour) => tour.price}
    />
  </GuideBlock>
);

export default Tours;
