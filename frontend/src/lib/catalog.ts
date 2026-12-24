import i18n from '../i18n';
import { friendlyErrorMessage } from './ux';

export type CatalogSort = 'most-popular' | 'best-rated' | 'least-popular';

export const catalogSortOptions: Array<{ id: CatalogSort; label: string }> = [
  { id: 'most-popular', label: 'Trending' },
  { id: 'best-rated', label: 'Top Rated' },
  { id: 'least-popular', label: 'Hidden Gems' },
];

export const CATALOG_INITIAL_VISIBLE_COUNT = 8;
export const CATALOG_VISIBLE_INCREMENT = 4;
export const CATALOG_PER_PAGE = '60';

const validSorts = new Set<CatalogSort>(catalogSortOptions.map((option) => option.id));

export function normalizeCatalogSort(value: string | null, fallback: CatalogSort = 'most-popular'): CatalogSort {
  return value && validSorts.has(value as CatalogSort) ? (value as CatalogSort) : fallback;
}

export function getCatalogRequestParams(searchTerm: string): Record<string, string> {
  const params: Record<string, string> = {
    per_page: CATALOG_PER_PAGE,
  };

  const trimmedSearch = searchTerm.trim();
  if (trimmedSearch) {
    params.search = trimmedSearch;
  }

  return params;
}

function textValue(value: unknown): string {
  return String(value ?? '').toLowerCase();
}

export function filterCatalogItems<T>(
  items: T[],
  searchTerm: string,
  selectors: Array<(item: T) => unknown>
): T[] {
  const query = searchTerm.trim().toLowerCase();
  if (!query) return items;

  return items.filter((item) => selectors.some((selector) => textValue(selector(item)).includes(query)));
}

type SortableCatalogItem = {
  rating?: number | null;
  reviews_count?: number | null;
};

export function sortCatalogItems<T extends SortableCatalogItem>(items: T[], sort: CatalogSort): T[] {
  const indexedItems = items.map((item, index) => ({ item, index }));

  switch (sort) {
    case 'best-rated':
      return indexedItems
        .sort((a, b) => {
          const ratingDiff = Number(b.item.rating ?? 0) - Number(a.item.rating ?? 0);
          if (ratingDiff !== 0) return ratingDiff;

          const reviewDiff = Number(b.item.reviews_count ?? 0) - Number(a.item.reviews_count ?? 0);
          return reviewDiff || a.index - b.index;
        })
        .map(({ item }) => item);
    case 'least-popular':
      return indexedItems.reverse().map(({ item }) => item);
    case 'most-popular':
    default:
      return items;
  }
}

export function getCatalogErrorMessage(error: unknown): string {
  return friendlyErrorMessage(error, i18n.t('catalog.errorDefault'));
}
