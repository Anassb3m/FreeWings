import apiService from '../services/api';
import MarketplaceCatalog from '../components/catalog/MarketplaceCatalog';
import { catalogSortOptions } from '../lib/catalog';
import { Hotel } from '../types';

const Hotels = () => (
  <MarketplaceCatalog<Hotel>
    queryKey="hotels"
    loadItems={(params) => apiService.getHotels(params)}
    seo={{
      title: 'Morocco Hotels, Riads & Luxury Stays',
      description: 'Browse curated Moroccan hotels, riads, and luxury retreats with verified availability, ratings, amenities, and FreeWings booking support.',
      url: '/hotels',
    }}
    hero={{
      eyebrow: 'Exclusive stays',
      title: 'Royal',
      accent: 'Retreats',
      copy: 'A tighter edit of Morocco riads, palace hotels, and desert camps with verified partners and booking-grade details.',
      image: 'https://images.unsplash.com/photo-1454388683759-ee76c15fee26?w=2000&auto=format&fit=crop',
      alt: 'Moroccan luxury hotel courtyard',
    }}
    search={{
      id: 'hotel-search',
      label: 'Search hotels',
      placeholder: 'Search riads, desert camps, cities...',
      selectors: [(hotel) => hotel.name, (hotel) => hotel.description, (hotel) => hotel.address, (hotel) => hotel.amenities?.join(' ')],
    }}
    sortOptions={catalogSortOptions}
    resultLabels={{
      singular: 'stay',
      plural: 'stays',
      ready: 'ready to book',
      emptyTitle: 'No stays found',
      emptyCopy: 'Try Marrakech, Fes, desert, spa, rooftop, or another travel style.',
      loadMore: 'Explore More Stays',
      unavailable: 'Hotels unavailable',
    }}
    favoriteType="Hotel"
    itemTitle={(hotel) => hotel.name}
    itemRoute={(hotel) => `/hotels/${hotel.id}`}
    itemMediaFallback="https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800&auto=format&fit=crop&q=60"
    itemBadge={(hotel) => hotel.address?.split(',').at(-1)?.trim() || 'Verified stay'}
    itemPriceLabel="Per night"
    itemPrice={(hotel) => hotel.price}
  />
);

export default Hotels;
