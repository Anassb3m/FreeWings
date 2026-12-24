import { useState, useCallback, useEffect, useMemo } from 'react';
import { Search } from 'lucide-react';
import DestinationCard from '../common/DestinationCard';
import { useQuery } from '@tanstack/react-query';
import apiService from '../../services/api';
import { Destination } from '../../types';
import { Skeleton } from '../ui/skeleton';
import StateBlock from '../common/StateBlock';
import { useTranslation } from 'react-i18next';

const FeaturedDestinations = () => {
  const [activeFilter, setActiveFilter] = useState('most-popular');
  const [visibleCount, setVisibleCount] = useState(4);
  const [searchTerm, setSearchTerm] = useState('');
  const { t } = useTranslation();
  
  const { data: featuredDestinations = [], isLoading, isError, error, refetch } = useQuery<Destination[]>({
    queryKey: ['featuredDestinations', { limit: 8 }],
    queryFn: () => apiService.getFeaturedDestinations({ limit: '8' })
  });

  useEffect(() => {
    setVisibleCount(4);
  }, [activeFilter, searchTerm]);

  const handleFilterChange = useCallback((filter: string) => {
    setActiveFilter(filter);
  }, []);

  const filteredDestinations = useMemo(() => {
    let filtered = [...featuredDestinations];
    
    // Apply search filter if provided
    if (searchTerm.trim() !== '') {
      filtered = filtered.filter(dest => 
        dest.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
        (dest.description && dest.description.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }
    
    // Apply sort filter
    switch (activeFilter) {
      case 'least-popular':
        return [...filtered].reverse();
      case 'best-rated':
        return [...filtered].sort((a, b) => (b.rating || 0) - (a.rating || 0));
      case 'worst-rated':
        return [...filtered].sort((a, b) => (a.rating || 0) - (b.rating || 0));
      case 'most-popular':
      default:
        return filtered;
    }
  }, [activeFilter, searchTerm, featuredDestinations]);
  
  const visibleDestinations = filteredDestinations.slice(0, visibleCount);
  const hasMore = filteredDestinations.length > visibleCount;

  const handleLoadMore = useCallback(() => {
    setVisibleCount(prev => Math.min(prev + 4, filteredDestinations.length));
  }, [filteredDestinations.length]);

  return (
    <section className="relative overflow-hidden bg-slate-50 px-5 py-20 sm:px-6 sm:py-28 lg:py-32" aria-labelledby="destinations-heading">
      <div className="max-w-7xl mx-auto relative z-10">
        <div className="mb-12 flex flex-col justify-between gap-6 lg:mb-16 lg:flex-row lg:items-end lg:gap-8" data-reveal="fade">
          <div className="max-w-2xl">
            <span className="text-fw-green font-black uppercase tracking-[0.3em] text-xs mb-4 block">
              {t('home.featured.eyebrow')}
            </span>
            <h2 id="destinations-heading" className="text-4xl font-black text-fw-dark-blue mb-5 tracking-tight leading-tight sm:text-5xl md:text-6xl sm:mb-6">
              {t('home.featured.title')} <span className="text-gradient">{t('home.featured.titleAccent')}</span>
            </h2>
            <p className="text-base text-slate-500 font-medium leading-relaxed sm:text-lg">
              {t('home.featured.body')}
            </p>
          </div>

          <div className="flex min-w-0 flex-col gap-4 lg:min-w-[300px]">
            <div className="relative group">
              <Search className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-fw-green transition-colors" size={20} />
              <input
                id="destination-search"
                aria-label={t('home.featured.searchLabel')}
                type="text"
                placeholder={t('home.featured.searchPlaceholder')}
                className="w-full pl-14 pr-6 py-4 rounded-2xl bg-white border border-slate-200 outline-none focus:border-fw-green/50 focus:ring-4 focus:ring-fw-green/5 transition-all font-bold text-slate-700 shadow-sm"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
        </div>
        
        {/* Filter Tabs - Elite Style */}
        <div className="mb-10 flex snap-x gap-3 overflow-x-auto pb-4 hide-scrollbar sm:mb-16 sm:gap-4" data-reveal="slide-right">
          {[
            { id: 'most-popular', label: t('home.featured.filters.trending') },
            { id: 'best-rated', label: t('home.featured.filters.topRated') },
            { id: 'least-popular', label: t('home.featured.filters.hiddenGems') }
          ].map((filter) => (
            <button 
              key={filter.id}
              onClick={() => handleFilterChange(filter.id)}
              className={`snap-start whitespace-nowrap rounded-2xl px-5 py-3 text-[11px] font-black uppercase tracking-widest transition-all duration-300 sm:px-8 sm:text-xs ${
                activeFilter === filter.id 
                  ? 'bg-fw-dark-blue text-white shadow-xl shadow-slate-900/20' 
                  : 'bg-white text-slate-400 hover:text-slate-600 hover:bg-slate-100 border border-slate-100'
              }`}
            >
              {filter.label}
            </button>
          ))}
        </div>
        
        {/* Destinations Grid */}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 sm:gap-8 lg:grid-cols-4">
          {isLoading ? (
            [...Array(4)].map((_, i) => (
              <div key={i} className="glass-card p-4 space-y-6">
                <Skeleton className="aspect-[4/5] w-full rounded-[2rem]" />
                <div className="space-y-3 px-2">
                  <Skeleton className="h-6 w-3/4 rounded-lg" />
                  <Skeleton className="h-4 w-full rounded-lg" />
                  <Skeleton className="h-4 w-1/2 rounded-lg" />
                </div>
              </div>
            ))
          ) : isError ? (
            <div className="col-span-full">
              <StateBlock
                variant="error"
                eyebrow={t('home.featured.errorEyebrow')}
                title={t('home.featured.errorTitle')}
                description={error instanceof Error ? error.message : t('home.featured.errorDescription')}
                actionLabel={t('catalog.tryAgain')}
                onAction={() => refetch()}
              />
            </div>
          ) : (
            visibleDestinations.map((destination) => (
              <div key={destination.id}>
                <DestinationCard destination={destination} imageLoading="eager" />
              </div>
            ))
          )}
        </div>

        {/* Empty State */}
        {!isLoading && !isError && filteredDestinations.length === 0 && (
          <StateBlock
            variant="empty"
            eyebrow={t('home.featured.emptyEyebrow')}
            title={t('home.featured.emptyTitle')}
            description={t('home.featured.emptyDescription')}
            className="mt-8"
          />
        )}

        {/* Load More Button */}
        {hasMore && (
          <div className="mt-14 text-center sm:mt-20" data-reveal="fade">
            <button
              onClick={handleLoadMore}
              className="btn-secondary-premium inline-flex items-center"
            >
              {t('home.featured.loadMore')}
              <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" className="ml-2">
                <path d="M10 4V16M10 16L15 11M10 16L5 11" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              </svg>
            </button>
          </div>
        )}
      </div>
    </section>
  );
};

export default FeaturedDestinations;
