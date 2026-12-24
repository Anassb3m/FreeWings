import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  CatalogSort,
  CATALOG_INITIAL_VISIBLE_COUNT,
  CATALOG_VISIBLE_INCREMENT,
  normalizeCatalogSort,
} from '../lib/catalog';

export function useCatalogControls(defaultSort: CatalogSort = 'most-popular') {
  const [searchParams, setSearchParams] = useSearchParams();
  const [visibleCount, setVisibleCount] = useState(CATALOG_INITIAL_VISIBLE_COUNT);

  const searchTerm = useMemo(() => searchParams.get('q') ?? '', [searchParams]);
  const activeFilter = useMemo(
    () => normalizeCatalogSort(searchParams.get('sort'), defaultSort),
    [defaultSort, searchParams]
  );

  useEffect(() => {
    setVisibleCount(CATALOG_INITIAL_VISIBLE_COUNT);
  }, [activeFilter, searchTerm]);

  const updateParam = useCallback(
    (key: 'q' | 'sort', value: string | null) => {
      const nextParams = new URLSearchParams(searchParams);
      const normalizedValue = value?.trim();

      if (!normalizedValue || (key === 'sort' && normalizedValue === defaultSort)) {
        nextParams.delete(key);
      } else {
        nextParams.set(key, normalizedValue);
      }

      setSearchParams(nextParams, { replace: true });
    },
    [defaultSort, searchParams, setSearchParams]
  );

  const setSearchTerm = useCallback((value: string) => updateParam('q', value), [updateParam]);
  const setActiveFilter = useCallback((value: CatalogSort) => updateParam('sort', value), [updateParam]);
  const showMore = useCallback(
    (totalCount: number) => {
      setVisibleCount((current) => Math.min(current + CATALOG_VISIBLE_INCREMENT, totalCount));
    },
    []
  );

  return {
    activeFilter,
    searchTerm,
    setActiveFilter,
    setSearchTerm,
    showMore,
    visibleCount,
  };
}
