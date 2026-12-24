import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { SlidersHorizontal, Star } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import apiService from '../services/api';
import { Skeleton } from '../components/ui/skeleton';
import FavoriteButton, { FavoriteEntityType } from '../components/common/FavoriteButton';
import SEOHead from '../components/common/SEOHead';
import StateBlock from '../components/common/StateBlock';
import ResilientImage from '../components/common/ResilientImage';
import DiscoveryMap from '../components/search/DiscoveryMap';
import { discoveryPoints, MOROCCO_BOUNDS } from '../components/search/discoveryMapUtils';
import { DiscoveryBounds } from '../types';
import { errorRequestId, friendlyErrorMessage, recoveryTipsForError } from '../lib/ux';

type SearchItem = {
  id: string;
  name?: string;
  title?: string;
  description?: string;
  image_urls?: string[];
  image_url?: string;
  rating?: number;
  latitude?: number | null;
  longitude?: number | null;
};

type SearchResponse = {
  query: string;
  limit: number;
  results: Record<string, SearchItem[]>;
};

const searchTypes = [
  { id: 'all', label: 'All' },
  { id: 'destinations', label: 'Destinations' },
  { id: 'hotels', label: 'Hotels' },
  { id: 'tours', label: 'Tours' },
  { id: 'restaurants', label: 'Restaurants' },
  { id: 'activities', label: 'Activities' },
];

const activityFilters = [
  ['all', 'All'],
  ['Culinary', 'Culinary'],
  ['Culture', 'Culture'],
  ['Adventure', 'Adventure'],
  ['Desert', 'Desert'],
] as const;

const sortOptions = [
  ['recommended', 'Recommended'],
  ['distance', 'Nearest first'],
  ['rating', 'Highest rated'],
  ['price_asc', 'Lowest price'],
  ['price_desc', 'Highest price'],
  ['newest', 'Newest'],
] as const;

function useDebouncedValue<T>(value: T, delayMs: number): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timeout = window.setTimeout(() => setDebounced(value), delayMs);
    return () => window.clearTimeout(timeout);
  }, [delayMs, value]);

  return debounced;
}

const routeFor = (type: string, id: string) => {
  const routes: Record<string, string> = {
    destinations: `/destinations/${id}`,
    hotels: `/hotels/${id}`,
    tours: `/tours/${id}`,
    restaurants: `/restaurants/${id}`,
    activities: `/activities/${id}`,
  };

  return routes[type] ?? '/';
};

const favoriteTypeFor: Record<string, FavoriteEntityType> = {
  destinations: 'Destination',
  hotels: 'Hotel',
  tours: 'Tour',
  restaurants: 'Restaurant',
  activities: 'Activity',
};

interface SearchResultCardProps {
  type: string;
  item: SearchItem;
}

const SearchResultCard = ({ type, item }: SearchResultCardProps) => {
  const { t } = useTranslation();
  const imageUrl = (item.image_url || item.image_urls?.[0] || '').trim();
  const label = item.name || item.title || type;
  const route = routeFor(type, item.id);
  const favoriteType = favoriteTypeFor[type];
  const mediaLabel = type.replace(/s$/, '');

  return (
    <article className="search-card group">
      <div className="relative aspect-video overflow-hidden">
        <Link to={route} aria-label={t('search.openResultAria', { label })} className="search-card-media">
          {imageUrl ? (
            <ResilientImage
              src={imageUrl}
              alt={label}
              width={800}
              height={450}
              loading="lazy"
              decoding="async"
              className="search-card-image"
              fallbackLabel="Curated Morocco"
              fallbackKicker={mediaLabel}
              timeoutMs={5500}
            />
          ) : (
            <div className="marketplace-media-fallback search-media-fallback" aria-hidden="true">
              <strong>Curated Morocco</strong>
              <span>{mediaLabel}</span>
            </div>
          )}
          <div className="search-card-overlay" />
          <div className="marketplace-media-signature" aria-hidden="true">
            <strong>FreeWings</strong>
            <span>{mediaLabel}</span>
          </div>
        </Link>
        {favoriteType && <FavoriteButton favorableId={item.id} favorableType={favoriteType} label={label} />}
        {typeof item.rating === 'number' && (
          <div className="search-rating-pill glass">
            <Star size={12} className="fill-fw-accent text-fw-accent" />
            <span className="text-[10px] font-black text-fw-dark-blue">{item.rating}</span>
          </div>
        )}
      </div>
      <div className="p-6">
        <p className="search-card-type">{type}</p>
        <Link to={route} className="inline-flex min-h-10 items-center search-focus-ring">
          <h3 className="search-card-title">
            {label}
          </h3>
        </Link>
        <p className="search-card-copy">
          {item.description || t('search.cardFallbackCopy')}
        </p>
        <Link
          to={route}
          className="search-card-link search-focus-ring"
        >
          {t('search.openDetails')}
        </Link>
      </div>
    </article>
  );
};

const Search = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [mapBounds, setMapBounds] = useState<DiscoveryBounds>(MOROCCO_BOUNDS);
  const [visibleResultCounts, setVisibleResultCounts] = useState<Record<string, number>>({});
  const { t } = useTranslation();
  const { pathname } = useLocation();
  const isActivitiesMode = pathname === '/activities';
  const query = (searchParams.get('q') ?? '').trim();
  const activeType = searchParams.get('type') ?? (isActivitiesMode ? 'activities' : 'all');
  const activeActivityCategory = searchParams.get('category') ?? 'all';
  const minRatingValue = Number(searchParams.get('min_rating') ?? 0);
  const maxPriceValue = searchParams.get('max_price') ?? '';
  const regionFilter = searchParams.get('region') ?? '';
  const categoryFilter = !isActivitiesMode ? (searchParams.get('category') ?? '') : '';
  const activeAmenities = (searchParams.get('amenities') ?? '').split(',').map((item) => item.trim()).filter(Boolean);
  const minStarsValue = Number(searchParams.get('min_stars') ?? 0);
  const maxDurationValue = searchParams.get('max_duration') ?? '';
  const sortMode = searchParams.get('sort') ?? 'recommended';
  const minRating = Number.isFinite(minRatingValue) && minRatingValue > 0 ? minRatingValue : undefined;
  const maxPriceNumber = Number(maxPriceValue);
  const maxPrice = maxPriceValue !== '' && Number.isFinite(maxPriceNumber) && maxPriceNumber >= 0 ? maxPriceNumber : undefined;
  const minStars = Number.isFinite(minStarsValue) && minStarsValue > 0 ? minStarsValue : undefined;
  const maxDurationNumber = Number(maxDurationValue);
  const maxDuration = maxDurationValue !== '' && Number.isFinite(maxDurationNumber) && maxDurationNumber >= 1 ? maxDurationNumber : undefined;
  const debouncedQuery = useDebouncedValue(query, 240);
  const debouncedMapBounds = useDebouncedValue(mapBounds, 180);
  const apiType = activeType === 'all' ? undefined : activeType;
  const mapSupportedTypes = ['destinations', 'hotels', 'tours'];
  const discoveryTypes = activeType === 'all'
    ? mapSupportedTypes
    : mapSupportedTypes.includes(activeType)
      ? [activeType]
      : [];
  const discoveryEnabled = !isActivitiesMode && discoveryTypes.length > 0;
  const legacySearchEnabled = !isActivitiesMode && query.length >= 2 && !discoveryEnabled;

  const { data, isLoading, isError, error, refetch: refetchSearch } = useQuery<SearchResponse>({
    queryKey: ['search', query, apiType],
    queryFn: () => apiService.search(query, apiType, 8),
    enabled: legacySearchEnabled,
    staleTime: 30_000,
  });

  const discoveryQuery = useQuery({
    queryKey: ['discovery', debouncedQuery, activeType, debouncedMapBounds, minRating, maxPrice, regionFilter, categoryFilter, activeAmenities, minStars, maxDuration, sortMode],
    queryFn: () => apiService.discovery({
      q: debouncedQuery.length >= 2 ? debouncedQuery : undefined,
      types: discoveryTypes,
      bbox: debouncedMapBounds,
      center: {
        latitude: (debouncedMapBounds.south + debouncedMapBounds.north) / 2,
        longitude: (debouncedMapBounds.west + debouncedMapBounds.east) / 2,
      },
      min_rating: minRating,
      max_price: maxPrice,
      region: regionFilter || undefined,
      category: categoryFilter || undefined,
      amenities: activeAmenities,
      min_stars: minStars,
      max_duration: maxDuration,
      sort: sortMode,
      cluster_precision: activeType === 'all' ? 3 : 4,
      per_type: activeType === 'all' ? 18 : 36,
    }),
    enabled: discoveryEnabled,
    staleTime: 12_000,
  });

  const activitiesQuery = useQuery({
    queryKey: ['activities-page', activeActivityCategory, query],
    queryFn: () => apiService.getActivities({
      per_page: '12',
      ...(query.length >= 2 ? { q: query } : {}),
      ...(activeActivityCategory !== 'all' ? { type: activeActivityCategory } : {}),
    }),
    enabled: isActivitiesMode,
    staleTime: 60_000,
  });

  const groupedResults = useMemo(() => {
    if (isActivitiesMode) {
      const activities = activitiesQuery.data?.data ?? [];

      return activities.length
        ? [{ type: 'activities', items: activities as SearchItem[] }]
        : [];
    }

    if (discoveryEnabled) {
      const results = discoveryQuery.data?.results ?? {};

      return Object.entries(results)
        .map(([type, items]) => ({ type, items: Array.isArray(items) ? items as SearchItem[] : [] }))
        .filter((group) => group.items.length > 0);
    }

    if (!data?.results) return [];

    return Object.entries(data.results)
      .map(([type, items]) => ({ type, items: Array.isArray(items) ? items : [] }))
      .filter((group) => group.items.length > 0);
  }, [activitiesQuery.data, data, discoveryEnabled, discoveryQuery.data, isActivitiesMode]);

  const totalResults = groupedResults.reduce((total, group) => total + group.items.length, 0);
  const initialResultCount = activeType === 'all' ? 3 : 9;
  const resultPageSize = activeType === 'all' ? 6 : 9;
  const loading = isActivitiesMode ? activitiesQuery.isLoading : discoveryEnabled ? discoveryQuery.isLoading : isLoading;
  const hasError = isActivitiesMode ? activitiesQuery.isError : discoveryEnabled ? discoveryQuery.isError : isError;
  const pageError = isActivitiesMode ? activitiesQuery.error : discoveryEnabled ? discoveryQuery.error : error;
  const pageErrorRequestId = errorRequestId(pageError);
  const mapPoints = useMemo(() => discoveryPoints(discoveryQuery.data?.results), [discoveryQuery.data]);
  const discoveryFacets = useMemo(() => discoveryQuery.data?.facets ?? {}, [discoveryQuery.data?.facets]);
  const facetEntries = useCallback((name: string) => (
    Object.entries(discoveryFacets[name] ?? {})
      .filter(([label]) => label && label !== 'null')
      .slice(0, 8)
  ), [discoveryFacets]);
  const heroTitle = isActivitiesMode ? t('search.activitiesHeroTitle') : t('search.searchHeroTitle');
  const heroCopy = isActivitiesMode ? t('search.activitiesHeroCopy') : t('search.searchHeroCopy');
  const discoveryEngineLabel = discoveryQuery.data?.engine === 'meilisearch'
    ? t('search.engine.meilisearch')
    : discoveryQuery.data?.engine === 'database-fallback'
      ? t('search.engine.databaseFallback')
      : t('search.engine.database');

  const handleBoundsChange = useCallback((bounds: DiscoveryBounds) => {
    setMapBounds((current) => {
      const same = Math.abs(current.west - bounds.west) < 0.0001
        && Math.abs(current.south - bounds.south) < 0.0001
        && Math.abs(current.east - bounds.east) < 0.0001
        && Math.abs(current.north - bounds.north) < 0.0001;

      return same ? current : bounds;
    });
  }, []);

  useEffect(() => {
    setVisibleResultCounts({});
  }, [activeType, debouncedQuery, debouncedMapBounds, regionFilter, categoryFilter, minRating, maxPrice, minStars, maxDuration, sortMode]);

  const updateSearchParams = (next: { q?: string; type?: string }) => {
    const params = new URLSearchParams(searchParams);
    const nextQuery = next.q ?? query;
    const nextType = next.type ?? activeType;

    if (nextQuery) params.set('q', nextQuery);
    else params.delete('q');

    if (nextType !== 'all') params.set('type', nextType);
    else params.delete('type');

    setSearchParams(params);
  };

  const updateDiscoveryFilter = (name: 'min_rating' | 'max_price' | 'region' | 'category' | 'amenities' | 'min_stars' | 'max_duration' | 'sort', value: string) => {
    const params = new URLSearchParams(searchParams);

    if (value && value !== 'recommended') params.set(name, value);
    else params.delete(name);

    setSearchParams(params);
  };

  const toggleAmenity = (amenity: string) => {
    const next = activeAmenities.includes(amenity)
      ? activeAmenities.filter((item) => item !== amenity)
      : [...activeAmenities, amenity];

    updateDiscoveryFilter('amenities', next.join(','));
  };

  const updateActivityCategory = (category: string) => {
    const params: Record<string, string> = {};
    if (query) params.q = query;
    if (category !== 'all') params.category = category;
    setSearchParams(params);
  };

  return (
    <div className="search-page">
      <SEOHead
        title={isActivitiesMode ? t('search.seoActivitiesTitle') : query ? t('search.seoTitleWithQuery', { query }) : t('search.seoTitle')}
        description={isActivitiesMode ? t('search.seoActivitiesDescription') : t('search.seoDescription')}
        url={isActivitiesMode ? '/activities' : query ? `/search?q=${encodeURIComponent(query)}` : '/search'}
      />
      <div className="search-container">
        <div className="search-hero-grid">
          <div className="max-w-3xl">
            <span className="search-eyebrow">
              {isActivitiesMode ? t('search.verifiedExperiences') : t('search.freewingsSearch')}
            </span>
            <h1 className="search-heading">
              {heroTitle.split(' ')[0]} <span className="text-gradient">{heroTitle.split(' ').slice(1).join(' ')}</span>
            </h1>
            <p className="search-lede">
              {heroCopy}
            </p>
            <form
              role="search"
              className="search-form glass"
              onSubmit={(event) => event.preventDefault()}
            >
              <label htmlFor="global-search" className="sr-only">{t('search.searchLabel')}</label>
              <div className="relative flex-1">
                <input
                  id="global-search"
                  value={query}
                  onChange={(event) => updateSearchParams({ q: event.target.value })}
                  placeholder={isActivitiesMode ? t('search.activityPlaceholder') : t('search.marketplacePlaceholder')}
                  className="search-input"
                />
              </div>
            </form>
          </div>

          {isActivitiesMode ? (
            <aside className="experience-desk">
              <p className="experience-desk-label">{t('search.experienceDesk')}</p>
              <h2>{t('search.experienceDeskTitle')}</h2>
              <p className="experience-desk-copy">{t('search.experienceDeskCopy')}</p>
            </aside>
          ) : (
            <aside className="experience-desk">
              <p className="experience-desk-label">{t('search.searchDesk')}</p>
              <h2>{t('search.searchDeskTitle')}</h2>
              <p className="experience-desk-copy">{t('search.searchDeskCopy')}</p>
            </aside>
          )}
        </div>

        {!isActivitiesMode ? (
          <div className="search-tabs">
            {searchTypes.map((type) => (
              <button
                key={type.id}
                type="button"
                onClick={() => updateSearchParams({ type: type.id })}
                aria-pressed={activeType === type.id}
                className={`search-tab ${activeType === type.id ? 'search-tab-active' : 'search-tab-idle'}`}
              >
                {t(`search.types.${type.id}`, { defaultValue: type.label })}
              </button>
            ))}
          </div>
        ) : (
          <>
            <div className="search-tabs">
              {activityFilters.map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => updateActivityCategory(id)}
                  aria-pressed={activeActivityCategory === id}
                  className={`search-tab ${activeActivityCategory === id ? 'search-tab-active' : 'search-tab-idle'}`}
                >
                  {t(`search.activityFilters.${id}`, { defaultValue: label })}
                </button>
              ))}
            </div>
          </>
        )}

        {discoveryEnabled && (
          <div className="mb-10 space-y-4">
            <section className="discovery-control-panel" aria-label={t('search.filters')}>
              <div className="discovery-control-header">
                <div className="discovery-control-heading">
                  <span className="discovery-control-icon">
                    <SlidersHorizontal size={18} aria-hidden="true" />
                  </span>
                  <div>
                    <p>{t('search.filters')}</p>
                    <h2>{discoveryEngineLabel}</h2>
                  </div>
                </div>
                {discoveryQuery.data?.meta && (
                  <div className="discovery-metric-strip" aria-label="Discovery performance summary">
                    <span className="discovery-metric">{discoveryQuery.data.meta.result_count} results</span>
                    <span className="discovery-metric">{discoveryQuery.data.meta.cluster_count} clusters</span>
                    <span className="discovery-metric">{discoveryQuery.data.meta.took_ms} ms</span>
                    {discoveryQuery.data.viewport?.area_km2 != null && (
                      <span className="discovery-metric">{discoveryQuery.data.viewport.area_km2} km²</span>
                    )}
                  </div>
                )}
              </div>

              <div className="discovery-control-grid">
                <fieldset className="discovery-field">
                  <legend>{t('search.minRating')}</legend>
                  <div className="discovery-segmented">
                    {[
                      ['0', t('search.any')],
                      ['4', '4+'],
                      ['4.5', '4.5+'],
                    ].map(([value, label]) => (
                      <button
                        key={value}
                        type="button"
                        className={(minRating ? String(minRating) : '0') === value ? 'discovery-chip-active' : 'discovery-chip'}
                        aria-pressed={(minRating ? String(minRating) : '0') === value}
                        onClick={() => updateDiscoveryFilter('min_rating', value === '0' ? '' : value)}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </fieldset>

                <label className="discovery-field">
                  <span>{t('search.maxPrice')}</span>
                  <div className="discovery-input-shell">
                    <span>MAD</span>
                    <input
                      inputMode="numeric"
                      min="0"
                      value={maxPriceValue}
                      onChange={(event) => updateDiscoveryFilter('max_price', event.target.value.replace(/[^\d]/g, ''))}
                      placeholder={t('search.any')}
                      aria-label={t('search.maxPriceAria')}
                    />
                  </div>
                </label>

                <label className="discovery-field">
                  <span>Sort</span>
                  <div className="discovery-input-shell">
                    <select
                      value={sortMode}
                      onChange={(event) => updateDiscoveryFilter('sort', event.target.value)}
                      aria-label="Sort discovery results"
                    >
                      {sortOptions.map(([value, label]) => (
                        <option key={value} value={value}>{label}</option>
                      ))}
                    </select>
                  </div>
                </label>

                {activeType !== 'tours' && (
                  <fieldset className="discovery-field">
                    <legend>Hotel level</legend>
                    <div className="discovery-segmented">
                      {[
                        ['0', t('search.any')],
                        ['4', '4★+'],
                        ['4.5', '4.5★+'],
                      ].map(([value, label]) => (
                        <button
                          key={value}
                          type="button"
                          className={(minStars ? String(minStars) : '0') === value ? 'discovery-chip-active' : 'discovery-chip'}
                          aria-pressed={(minStars ? String(minStars) : '0') === value}
                          onClick={() => updateDiscoveryFilter('min_stars', value === '0' ? '' : value)}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </fieldset>
                )}

                {activeType !== 'hotels' && (
                  <label className="discovery-field">
                    <span>Max duration</span>
                    <div className="discovery-input-shell">
                      <span>days</span>
                      <input
                        inputMode="numeric"
                        min="1"
                        value={maxDurationValue}
                        onChange={(event) => updateDiscoveryFilter('max_duration', event.target.value.replace(/[^\d]/g, ''))}
                        placeholder={t('search.any')}
                        aria-label="Maximum tour duration"
                      />
                    </div>
                  </label>
                )}
              </div>

              {(facetEntries('region').length > 0 || facetEntries('category').length > 0 || facetEntries('amenities').length > 0) && (
                <div className="discovery-facet-board">
                  {facetEntries('region').length > 0 && (
                    <fieldset className="discovery-facet-card">
                      <legend>Regions</legend>
                      <div className="discovery-facet-chips">
                        <button type="button" className={!regionFilter ? 'discovery-chip-active' : 'discovery-chip'} onClick={() => updateDiscoveryFilter('region', '')}>All</button>
                        {facetEntries('region').map(([region, count]) => (
                          <button
                            key={region}
                            type="button"
                            className={regionFilter === region ? 'discovery-chip-active' : 'discovery-chip'}
                            onClick={() => updateDiscoveryFilter('region', regionFilter === region ? '' : region)}
                          >
                            {region} <span className="discovery-chip-count">{count}</span>
                          </button>
                        ))}
                      </div>
                    </fieldset>
                  )}

                  {facetEntries('category').length > 0 && (
                    <fieldset className="discovery-facet-card">
                      <legend>Categories</legend>
                      <div className="discovery-facet-chips">
                        <button type="button" className={!categoryFilter ? 'discovery-chip-active' : 'discovery-chip'} onClick={() => updateDiscoveryFilter('category', '')}>All</button>
                        {facetEntries('category').map(([category, count]) => (
                          <button
                            key={category}
                            type="button"
                            className={categoryFilter === category ? 'discovery-chip-active' : 'discovery-chip'}
                            onClick={() => updateDiscoveryFilter('category', categoryFilter === category ? '' : category)}
                          >
                            {category} <span className="discovery-chip-count">{count}</span>
                          </button>
                        ))}
                      </div>
                    </fieldset>
                  )}

                  {facetEntries('amenities').length > 0 && (
                    <fieldset className="discovery-facet-card">
                      <legend>Amenities</legend>
                      <div className="discovery-facet-chips">
                        {facetEntries('amenities').map(([amenity, count]) => (
                          <button
                            key={amenity}
                            type="button"
                            className={activeAmenities.includes(amenity) ? 'discovery-chip-active' : 'discovery-chip'}
                            onClick={() => toggleAmenity(amenity)}
                          >
                            {amenity} <span className="discovery-chip-count">{count}</span>
                          </button>
                        ))}
                      </div>
                    </fieldset>
                  )}
                </div>
              )}
            </section>

            <DiscoveryMap
              points={mapPoints}
              clusters={discoveryQuery.data?.clusters}
              bounds={mapBounds}
              onBoundsChange={handleBoundsChange}
              loading={discoveryQuery.isFetching}
              viewport={discoveryQuery.data?.viewport}
            />
          </div>
        )}

        {!isActivitiesMode && !discoveryEnabled && query.length < 2 && (
          <StateBlock
            variant="empty"
            eyebrow={t('search.startEyebrow')}
            title={t('search.startTitle')}
            description={t('search.startDescription')}
            className="mb-10"
          />
        )}

        {loading && (
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {[...Array(6)].map((_, index) => (
              <div key={index} className="glass-card p-4">
                <Skeleton className="mb-5 h-44 rounded-[2rem]" />
                <Skeleton className="mb-3 h-6 w-2/3" />
                <Skeleton className="h-4 w-full" />
              </div>
            ))}
          </div>
        )}

        {hasError && (
          <StateBlock
            variant="error"
            eyebrow={isActivitiesMode ? t('search.experienceSearch') : t('search.marketplaceSearch')}
            title={t('search.loadErrorTitle')}
            description={friendlyErrorMessage(pageError, t('search.loadErrorDescription'))}
            actionLabel={t('catalog.tryAgain')}
            onAction={() => {
              if (isActivitiesMode) {
                activitiesQuery.refetch();
              } else if (discoveryEnabled) {
                discoveryQuery.refetch();
              } else {
                refetchSearch();
              }
            }}
            tips={recoveryTipsForError(pageError)}
            metaLabel={pageErrorRequestId ? t('errors.reference') : undefined}
            metaValue={pageErrorRequestId}
            className="mb-10"
          />
        )}

        {!loading && (discoveryEnabled || isActivitiesMode || query.length >= 2) && groupedResults.length === 0 && !hasError && (
          <StateBlock
            variant="empty"
            eyebrow={discoveryEnabled ? t('search.noMapEyebrow') : t('search.noMatchesEyebrow')}
            title={isActivitiesMode
              ? t('search.noActivitiesTitle')
              : discoveryEnabled
                ? t('search.noMapTitle')
                : t('search.noResultsTitle', { query })}
            description={isActivitiesMode
              ? t('search.noActivitiesDescription')
              : discoveryEnabled
                ? t('search.noMapDescription')
                : t('search.noResultsDescription')}
            actionLabel={discoveryEnabled ? t('search.resetMap') : undefined}
            onAction={discoveryEnabled ? () => setMapBounds(MOROCCO_BOUNDS) : undefined}
            secondaryLabel={!isActivitiesMode && query ? t('catalog.clearSearch') : undefined}
            onSecondary={!isActivitiesMode && query ? () => setSearchParams({}) : undefined}
            tips={[
              t('search.emptyTipCity'),
              t('search.emptyTipFilters'),
              t('search.emptyTipSupport'),
            ]}
            className="mb-10"
          />
        )}

        <div className="search-results-stack">
          {!loading && totalResults > 0 && (
            <p className="search-result-count">
              {isActivitiesMode
                ? `${totalResults} bookable experience${totalResults === 1 ? '' : 's'}`
                : discoveryEnabled
                  ? `${totalResults} result${totalResults === 1 ? '' : 's'} inside the current map area`
                  : `${totalResults} curated result${totalResults === 1 ? '' : 's'} for “${data?.query ?? query}”`}
            </p>
          )}

          {groupedResults.map(({ type, items }) => (
            <section key={type} aria-labelledby={`${type}-results`}>
              <div className="search-result-section-header">
                <h2 id={`${type}-results`} className="search-result-heading">
                  {type}
                </h2>
                <span>{Math.min(visibleResultCounts[type] ?? initialResultCount, items.length)} of {items.length}</span>
              </div>
              <div className="search-results-grid">
                {items.slice(0, visibleResultCounts[type] ?? initialResultCount).map((item) => (
                  <SearchResultCard key={`${type}-${item.id}`} type={type} item={item} />
                ))}
              </div>
              {(visibleResultCounts[type] ?? initialResultCount) < items.length && (
                <button
                  type="button"
                  className="search-results-more"
                  onClick={() => setVisibleResultCounts((current) => ({
                    ...current,
                    [type]: Math.min((current[type] ?? initialResultCount) + resultPageSize, items.length),
                  }))}
                >
                  <span>{t('search.showMore', { defaultValue: 'Show more' })}</span>
                  <small>{items.length - (visibleResultCounts[type] ?? initialResultCount)} remaining</small>
                </button>
              )}
            </section>
          ))}
        </div>
      </div>
    </div>
  );
};

export default Search;
