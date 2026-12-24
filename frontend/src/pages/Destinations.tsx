import { useCallback, useMemo } from 'react';
import { Search, ChevronDown } from 'lucide-react';
import DestinationCard from '../components/common/DestinationCard';
import SEOHead from '../components/common/SEOHead';
import StateBlock from '../components/common/StateBlock';
import { Destination, PaginatedResponse } from '../types';
import { Skeleton } from '../components/ui/skeleton';
import { GuideBlock } from '../components/guide/GuideBlock';

import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import apiService from '../services/api';
import { useCatalogControls } from '../hooks/useCatalogControls';
import {
  catalogSortOptions,
  filterCatalogItems,
  getCatalogErrorMessage,
  getCatalogRequestParams,
  sortCatalogItems,
} from '../lib/catalog';

const Destinations = () => {
  const { t } = useTranslation();
  const { activeFilter, searchTerm, setActiveFilter, setSearchTerm, showMore, visibleCount } = useCatalogControls();
  const catalogParams = useMemo(() => getCatalogRequestParams(searchTerm), [searchTerm]);
  
  const { data: response, isLoading: loading, isError, error, refetch } = useQuery<PaginatedResponse<Destination>>({
    queryKey: ['destinations', 'catalog', catalogParams],
    queryFn: () => apiService.getDestinations(catalogParams)
  });
  
  const destinations = useMemo(() => response?.data ?? [], [response?.data]);
  
  const filteredDestinations = useMemo(() => {
    const searched = filterCatalogItems(destinations, searchTerm, [
      (destination) => destination.name,
      (destination) => destination.description,
      (destination) => destination.region,
      (destination) => destination.category,
    ]);

    return sortCatalogItems(searched, activeFilter);
  }, [destinations, activeFilter, searchTerm]);
  
  const visibleDestinations = filteredDestinations.slice(0, visibleCount);
  
  const handleLoadMore = useCallback(() => {
    showMore(filteredDestinations.length);
  }, [filteredDestinations.length, showMore]);

  return (
    <div className="min-h-screen bg-slate-50 pb-20">
      <SEOHead
        title={t('catalog.destinationsSeoTitle')}
        description={t('catalog.destinationsSeoDescription')}
        url="/destinations"
      />
      {/* Elite Hero Section */}
      <div className="relative h-[50vh] min-h-[400px] flex items-center justify-center overflow-hidden bg-fw-dark-blue">
        <div className="absolute inset-0 bg-fw-dark-blue">
          <div className="absolute inset-0 opacity-20 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')]"></div>
          <div className="absolute top-0 right-0 w-[500px] h-[500px] bg-fw-green/10 rounded-full blur-[120px] -mr-64 -mt-64"></div>
          <div className="absolute bottom-0 left-0 w-[500px] h-[500px] bg-emerald-500/10 rounded-full blur-[120px] -ml-64 -mb-64"></div>
        </div>
        
        <div className="relative z-10 text-center px-6 max-w-4xl animate-fade-in">
          <span className="inline-flex items-center gap-2 py-2 px-4 rounded-full bg-white/10 backdrop-blur-md border border-white/20 text-white text-[10px] font-black tracking-[0.4em] uppercase mb-8 shadow-xl">
            {t('catalog.destinationsEyebrow')}
          </span>
          <h1 className="media-readable text-5xl md:text-7xl font-black text-white mb-8 tracking-tight leading-none">
            {t('catalog.destinationsTitle')}
          </h1>
          <p className="media-readable text-xl text-white font-bold leading-relaxed max-w-2xl mx-auto">
            {t('catalog.destinationsBody')}
          </p>
        </div>
      </div>
      
      <section className="px-6 lg:px-8 -mt-16 relative z-20" aria-labelledby="destinations-heading">
        <div className="max-w-7xl mx-auto">
          <h2 id="destinations-heading" className="sr-only">{t('catalog.destinationResults')}</h2>
          
          {/* Elite Search & Filter Bar */}
          <GuideBlock
            title="Algorithmic Recommendation Engine"
            description="Destinations are ranked in real-time by a multi-criteria scoring algorithm computed directly in PostgreSQL via orderByRaw."
            tech={['TanStack Query', 'In-memory filtering', 'SQL composite scoring']}
            value="Scoring formula: (note × 20) + (nb avis × 4) + (hôtels actifs × 3)... ensures that the most vibrant destinations are dynamically surfaced without manual curation."
            position="bottom"
          >
            <div className="glass-card p-4 md:p-6 mb-16 flex flex-col lg:flex-row items-center gap-6 shadow-2xl border-white/40">
              <div className="relative flex-grow w-full group">
                <Search className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-fw-green transition-colors" size={20} />
                <input
                  id="destination-search"
                  aria-label={t('catalog.destinationSearchAria')}
                  type="text"
                  placeholder={t('catalog.destinationSearchPlaceholder')}
                  className="w-full pl-16 pr-6 py-4 rounded-2xl bg-slate-50/50 border border-slate-100 outline-none focus:bg-white focus:ring-4 focus:ring-fw-green/5 transition-all font-bold text-slate-700"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              
              <div className="flex overflow-x-auto gap-3 w-full lg:w-auto pb-2 lg:pb-0 hide-scrollbar">
                {catalogSortOptions.map((filter) => (
                  <button 
                    key={filter.id}
                    type="button"
                    aria-pressed={activeFilter === filter.id}
                    onClick={() => setActiveFilter(filter.id)}
                    className={`whitespace-nowrap px-6 py-4 rounded-2xl font-black uppercase tracking-widest text-[10px] transition-all duration-300 ${
                      activeFilter === filter.id 
                        ? 'bg-fw-dark-blue text-white shadow-xl' 
                        : 'bg-white text-slate-400 hover:text-slate-600 border border-slate-100'
                    }`}
                  >
                    {t(`catalog.sort.${filter.id}`, { defaultValue: filter.label })}
                  </button>
                ))}
              </div>
            </div>
          </GuideBlock>

          {!loading && !isError && (
            <p className="mb-8 text-xs font-black uppercase tracking-[0.25em] text-slate-400">
              {t('catalog.places', { count: filteredDestinations.length })}
              {' '}
              {searchTerm ? t('catalog.matching', { term: searchTerm }) : t('catalog.readyToExplore')}
            </p>
          )}
          
          {isError ? (
            <StateBlock
              variant="error"
              eyebrow={t('catalog.destinationCatalog')}
              title={t('catalog.destinationsUnavailable')}
              description={getCatalogErrorMessage(error)}
              actionLabel={t('catalog.tryAgain')}
              onAction={() => refetch()}
            />
          ) : loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
              {[...Array(8)].map((_, i) => (
                <div key={i} className="glass-card p-4 space-y-6">
                  <Skeleton className="aspect-[4/5] w-full rounded-[2rem]" />
                  <div className="space-y-3 px-2">
                    <Skeleton className="h-6 w-3/4 rounded-lg" />
                    <Skeleton className="h-4 w-full rounded-lg" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
                {visibleDestinations.map(destination => (
                  <DestinationCard key={destination.id} destination={destination} />
                ))}
              </div>
              
              {visibleDestinations.length === 0 && (
                <StateBlock
                  variant="empty"
                  eyebrow={t('catalog.noMatches')}
                  title={t('catalog.noDestinations')}
                  description={t('catalog.noDestinationsDescription')}
                />
              )}
              
              {visibleDestinations.length > 0 && visibleCount < filteredDestinations.length && (
                <div className="mt-20 flex justify-center">
                  <button 
                    type="button"
                    onClick={handleLoadMore}
                    className="btn-secondary-premium inline-flex items-center"
                  >
                    {t('catalog.loadMorePlaces')}
                    <ChevronDown size={18} className="ml-2" />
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

export default Destinations;
