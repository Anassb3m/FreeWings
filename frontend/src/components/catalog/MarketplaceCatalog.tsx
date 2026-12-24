import { useCallback, useMemo } from 'react';
import { ArrowRight, ChevronDown, Search, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import SEOHead from '../common/SEOHead';
import FavoriteButton, { FavoriteEntityType } from '../common/FavoriteButton';
import StateBlock from '../common/StateBlock';
import { Skeleton } from '../ui/skeleton';
import { PaginatedResponse } from '../../types';
import { useCatalogControls } from '../../hooks/useCatalogControls';
import ResilientImage from '../common/ResilientImage';
import { useLocaleCurrency } from '../../context/useLocaleCurrency';
import {
  CatalogSort,
  filterCatalogItems,
  getCatalogErrorMessage,
  getCatalogRequestParams,
  sortCatalogItems,
} from '../../lib/catalog';
import { errorRequestId, recoveryTipsForError } from '../../lib/ux';

type MarketplaceCatalogItem = {
  id: string;
  description?: string | null;
  image_urls?: string[];
  rating?: number | null;
  reviews_count?: number | null;
};

interface MarketplaceCatalogProps<T extends MarketplaceCatalogItem> {
  queryKey: string;
  loadItems: (params?: Record<string, string>) => Promise<PaginatedResponse<T>>;
  seo: {
    title: string;
    description: string;
    url: string;
  };
  hero: {
    eyebrow: string;
    title: string;
    accent: string;
    copy: string;
    image: string;
    alt: string;
  };
  search: {
    id: string;
    label: string;
    placeholder: string;
    selectors: Array<(item: T) => unknown>;
  };
  sortOptions: Array<{ id: CatalogSort; label: string }>;
  resultLabels: {
    singular: string;
    plural: string;
    ready: string;
    emptyTitle: string;
    emptyCopy: string;
    loadMore: string;
    unavailable: string;
  };
  favoriteType: FavoriteEntityType;
  itemTitle: (item: T) => string;
  itemRoute: (item: T) => string;
  itemMediaFallback: string;
  itemBadge: (item: T) => string;
  itemMicrocopy?: (item: T) => string;
  itemPriceLabel: string;
  itemPrice: (item: T) => string | number | null | undefined;
}

const CatalogMedia = ({
  fallback,
  src,
  title,
}: {
  fallback: string;
  src?: string;
  title: string;
}) => {
  const imageSrc = src?.trim();
  void fallback;

  if (!imageSrc) {
    return (
      <div className="marketplace-media-fallback catalog-media-fallback" aria-hidden="true">
        <strong>Curated Morocco</strong>
        <span>FreeWings</span>
      </div>
    );
  }

  return (
    <ResilientImage
      src={imageSrc}
      alt={title}
      className="catalog-card-image"
      loading="lazy"
      width={720}
      height={420}
      fallbackLabel="Curated Morocco"
      fallbackKicker="FreeWings"
      timeoutMs={5500}
    />
  );
};

const MarketplaceCatalog = <T extends MarketplaceCatalogItem>({
  queryKey,
  loadItems,
  seo,
  hero,
  search,
  sortOptions,
  resultLabels,
  favoriteType,
  itemTitle,
  itemRoute,
  itemMediaFallback,
  itemBadge,
  itemMicrocopy,
  itemPriceLabel,
  itemPrice,
}: MarketplaceCatalogProps<T>) => {
  const { activeFilter, searchTerm, setActiveFilter, setSearchTerm, showMore, visibleCount } = useCatalogControls();
  const { t } = useTranslation();
  const { formatMoney } = useLocaleCurrency();
  const catalogParams = useMemo(() => getCatalogRequestParams(searchTerm), [searchTerm]);
  const trustSignals = useMemo(() => [
    t('catalog.verifiedPartners'),
    t('catalog.cmiReadyCheckout'),
    t('catalog.localSupport'),
  ], [t]);

  const { data: response, isLoading, isError, error, refetch } = useQuery<PaginatedResponse<T>>({
    queryKey: [queryKey, 'catalog', catalogParams],
    queryFn: () => loadItems(catalogParams),
  });

  const items = useMemo(() => response?.data ?? [], [response?.data]);
  const filteredItems = useMemo(() => {
    const searched = filterCatalogItems(items, searchTerm, search.selectors);
    return sortCatalogItems(searched, activeFilter);
  }, [activeFilter, items, search.selectors, searchTerm]);
  const visibleItems = filteredItems.slice(0, visibleCount);
  const requestId = errorRequestId(error);

  const handleLoadMore = useCallback(() => {
    showMore(filteredItems.length);
  }, [filteredItems.length, showMore]);

  return (
    <div className="catalog-page">
      <SEOHead title={seo.title} description={seo.description} url={seo.url} />

      <section className="catalog-hero" aria-labelledby={`${queryKey}-catalog-title`}>
        <ResilientImage
          src={hero.image}
          alt={hero.alt}
          className="catalog-hero-image"
          loading="eager"
          decoding="sync"
          fallbackLabel={hero.accent}
          fallbackKicker={hero.eyebrow}
        />
        <div className="catalog-hero-shade" />
        <div className="catalog-hero-body">
          <span className="catalog-eyebrow">
            <span className="catalog-eyebrow-dot" />
            {hero.eyebrow}
          </span>
          <h1 id={`${queryKey}-catalog-title`} className="catalog-title">
            {hero.title} <span>{hero.accent}</span>
          </h1>
          <p className="catalog-copy">{hero.copy}</p>
        </div>
      </section>

      <section className="catalog-shell" aria-labelledby={`${queryKey}-results-heading`}>
        <div className="catalog-inner">
          <h2 id={`${queryKey}-results-heading`} className="sr-only">{resultLabels.plural} results</h2>

          <div className="catalog-controls glass-card">
            <div className="catalog-search-wrap group">
              <Search className="catalog-search-icon" size={20} aria-hidden="true" />
              <input
                id={search.id}
                aria-label={search.label}
                type="text"
                placeholder={search.placeholder}
                className="catalog-search-input"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
              />
            </div>

            <div className="catalog-filter-row" role="group" aria-label={`${resultLabels.plural} sorting`}>
              {sortOptions.map((filter) => (
                <button
                  key={filter.id}
                  type="button"
                  aria-pressed={activeFilter === filter.id}
                  onClick={() => setActiveFilter(filter.id)}
                  className={activeFilter === filter.id ? 'catalog-filter catalog-filter-active' : 'catalog-filter'}
                >
                  {filter.label}
                </button>
              ))}
            </div>
          </div>

          <div className="catalog-trust-rail" aria-label="Booking confidence signals">
            {trustSignals.map((signal) => (
              <div key={signal} className="catalog-trust-pill">
                <ShieldCheck size={16} aria-hidden="true" />
                <span>{signal}</span>
              </div>
            ))}
          </div>

          {!isLoading && !isError && (
            <p className="catalog-count">
              {filteredItems.length} {filteredItems.length === 1 ? resultLabels.singular : resultLabels.plural}
              {searchTerm ? ` matching "${searchTerm.trim()}"` : ` ${resultLabels.ready}`}
            </p>
          )}

          {isError ? (
            <StateBlock
              variant="error"
              eyebrow={t('catalog.liveInventory')}
              title={resultLabels.unavailable}
              description={getCatalogErrorMessage(error)}
              actionLabel={t('catalog.tryAgain')}
              onAction={() => refetch()}
              tips={recoveryTipsForError(error)}
              metaLabel={requestId ? t('errors.reference') : undefined}
              metaValue={requestId}
              className="my-4"
            />
          ) : isLoading ? (
            <>
              <StateBlock
                variant="loading"
                eyebrow={t('catalog.liveInventory')}
                title={t('catalog.loadingTitle', { collection: resultLabels.plural.toLowerCase() })}
                description={t('catalog.loadingDescription')}
                className="my-4"
              />
              <div className="catalog-grid" aria-hidden="true">
                {Array.from({ length: 8 }).map((_, index) => (
                  <div key={index} className="glass-card p-4 space-y-6">
                    <Skeleton className="aspect-video w-full rounded-2xl" />
                    <div className="space-y-3 px-2">
                      <Skeleton className="h-6 w-3/4 rounded-lg" />
                      <Skeleton className="h-4 w-full rounded-lg" />
                      <Skeleton className="h-4 w-1/2 rounded-lg" />
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <>
              <div className="catalog-grid">
                {visibleItems.map((item) => {
                  const title = itemTitle(item);
                  const rating = Number(item.rating ?? 0);
                  const price = itemPrice(item);
                  const priceLabel = typeof price === 'number' ? formatMoney(price) : price;

                  return (
                    <article key={item.id} className="catalog-card group">
                      <div className="catalog-card-media">
                        <CatalogMedia src={item.image_urls?.[0]} fallback={itemMediaFallback} title={title} />
                        <div className="catalog-card-gradient" />
                        <div className="marketplace-media-signature" aria-hidden="true">
                          <strong>FreeWings</strong>
                          <span>{resultLabels.singular}</span>
                        </div>
                        <div className="catalog-card-badge">{itemBadge(item)}</div>
                        <FavoriteButton favorableId={item.id} favorableType={favoriteType} label={title} />
                      </div>

                      <div className="catalog-card-body">
                        <div className="catalog-rating-row" aria-label={`${rating} out of 5 rating`}>
                          <div className="catalog-rating-dots" aria-hidden="true">
                            {Array.from({ length: 5 }).map((_, index) => (
                              <span key={index} className={index < Math.round(rating) ? 'is-filled' : ''} />
                            ))}
                          </div>
                          <span>{rating.toFixed(1)} rating</span>
                        </div>

                        <h3 className="catalog-card-title">{title}</h3>
                        {itemMicrocopy && <p className="catalog-card-micro">{itemMicrocopy(item)}</p>}
                        <p className="catalog-card-copy">{item.description}</p>

                        <div className="catalog-card-footer">
                          <div>
                            <span className="catalog-price-label">{itemPriceLabel}</span>
                            <span className="catalog-price">{priceLabel}</span>
                          </div>
                          <Link to={itemRoute(item)} aria-label={title} className="catalog-card-link">
                            <ArrowRight size={20} aria-hidden="true" />
                          </Link>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>

              {visibleItems.length === 0 && (
                <StateBlock
                  variant="empty"
                  eyebrow={searchTerm ? t('catalog.noMatchingInventory') : t('catalog.collectionInReview')}
                  title={resultLabels.emptyTitle}
                  description={searchTerm
                    ? t('catalog.emptySearchDescription', { copy: resultLabels.emptyCopy })
                    : resultLabels.emptyCopy}
                  secondaryLabel={t('catalog.clearSearch')}
                  onSecondary={searchTerm ? () => setSearchTerm('') : undefined}
                  tips={[
                    t('catalog.emptyTipCity'),
                    t('catalog.emptyTipMap'),
                    t('catalog.emptyTipConcierge'),
                  ]}
                  className="my-4"
                />
              )}

              {visibleItems.length > 0 && visibleCount < filteredItems.length && (
                <div className="catalog-load-more">
                  <button type="button" onClick={handleLoadMore} className="btn-secondary-premium inline-flex items-center">
                    {resultLabels.loadMore}
                    <ChevronDown size={18} className="ml-2" aria-hidden="true" />
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </div>
  );
};

export default MarketplaceCatalog;
