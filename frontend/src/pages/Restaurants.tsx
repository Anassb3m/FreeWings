import apiService from '../services/api';
import MarketplaceCatalog from '../components/catalog/MarketplaceCatalog';
import { CatalogSort } from '../lib/catalog';
import { Restaurant } from '../types';

const restaurantSortOptions: Array<{ id: CatalogSort; label: string }> = [
  { id: 'most-popular', label: 'Trending' },
  { id: 'best-rated', label: 'Highly Rated' },
  { id: 'least-popular', label: 'Local Favorites' },
];

const Restaurants = () => (
  <MarketplaceCatalog<Restaurant>
    queryKey="restaurants"
    loadItems={(params) => apiService.getRestaurants(params)}
    seo={{
      title: 'Morocco Restaurants & Culinary Experiences',
      description: 'Find Moroccan restaurants, rooftop dining, traditional cuisine, and curated culinary experiences across the FreeWings travel network.',
      url: '/restaurants',
    }}
    hero={{
      eyebrow: 'Gastronomic journeys',
      title: 'Exquisite',
      accent: 'Flavors',
      copy: 'A curated table map for Morocco: rooftop dinners, Fassi kitchens, seafood rituals, and Berber desert stops.',
      image: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=2000&q=80',
      alt: 'Elegant Moroccan restaurant table',
    }}
    search={{
      id: 'restaurant-search',
      label: 'Search restaurants',
      placeholder: 'Search seafood, Fassi, rooftop, Berber...',
      selectors: [(restaurant) => restaurant.name, (restaurant) => restaurant.description, (restaurant) => restaurant.cuisine_type, (restaurant) => restaurant.location],
    }}
    sortOptions={restaurantSortOptions}
    resultLabels={{
      singular: 'table',
      plural: 'tables',
      ready: 'ready to discover',
      emptyTitle: 'No restaurants found',
      emptyCopy: 'Try Moroccan, seafood, Fassi, Berber, Marrakech, or Essaouira.',
      loadMore: 'Discover More Flavors',
      unavailable: 'Restaurants unavailable',
    }}
    favoriteType="Restaurant"
    itemTitle={(restaurant) => restaurant.name}
    itemRoute={(restaurant) => `/restaurants/${restaurant.id}`}
    itemMediaFallback="https://images.unsplash.com/photo-1550966842-28c4608c6981?w=800&auto=format&fit=crop&q=60"
    itemBadge={(restaurant) => restaurant.cuisine_type || 'Curated table'}
    itemMicrocopy={(restaurant) => restaurant.opening_hours ? `Open ${restaurant.opening_hours}` : restaurant.location}
    itemPriceLabel="Dining tier"
    itemPrice={(restaurant) => restaurant.price_range}
  />
);

export default Restaurants;
