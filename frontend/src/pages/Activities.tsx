import apiService from '../services/api';
import MarketplaceCatalog from '../components/catalog/MarketplaceCatalog';
import { CatalogSort } from '../lib/catalog';
import { Activity } from '../types';

const activitySortOptions: Array<{ id: CatalogSort; label: string }> = [
  { id: 'most-popular', label: 'Trending' },
  { id: 'best-rated', label: 'Top Rated' },
  { id: 'least-popular', label: 'Recent' },
];

const Activities = () => (
  <MarketplaceCatalog<Activity>
    queryKey="activities"
    loadItems={(params) => apiService.getActivities(params)}
    seo={{
      title: 'Morocco Activities & Experiences',
      description: 'Book verified Morocco activities, balloon flights, cooking classes, surf lessons, and local experiences curated by FreeWings.',
      url: '/activities',
    }}
    hero={{
      eyebrow: 'Local experiences',
      title: 'Activities &',
      accent: 'Discoveries',
      copy: 'Cooking classes, surf camps, hot air balloon flights, and authentic experiences you can instantly book.',
      image: 'https://images.unsplash.com/photo-1548695679-661f215ce82e?w=2000&auto=format&fit=crop',
      alt: 'Moroccan hot air balloons',
    }}
    search={{
      id: 'activity-search',
      label: 'Search activities',
      placeholder: 'Search cooking, surfing, hammam...',
      selectors: [(activity) => activity.title, (activity) => activity.description || '', (activity) => activity.category || ''],
    }}
    sortOptions={activitySortOptions}
    resultLabels={{
      singular: 'activity',
      plural: 'activities',
      ready: 'ready to experience',
      emptyTitle: 'No activities found',
      emptyCopy: 'Try surfing, cooking, hammam, balloon, or quad.',
      loadMore: 'Load More Experiences',
      unavailable: 'Activities unavailable',
    }}
    favoriteType="Activity"
    itemTitle={(activity) => activity.title}
    itemRoute={(activity) => `/activities/${activity.id}`}
    itemMediaFallback="https://images.unsplash.com/photo-1548695679-661f215ce82e?w=800&auto=format&fit=crop&q=60"
    itemBadge={(activity) => activity.category || 'Experience'}
    itemMicrocopy={(activity) => activity.duration_minutes ? `${Math.floor(activity.duration_minutes / 60)}h ${activity.duration_minutes % 60}m` : 'Flexible duration'}
    itemPriceLabel="Starting from"
    itemPrice={(activity) => activity.price || 'Free / On request'}
  />
);

export default Activities;
