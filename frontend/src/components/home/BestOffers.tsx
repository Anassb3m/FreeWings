import { useState, useCallback, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import apiService from '../../services/api';
import { Tour } from '../../types';
import ResilientImage from '../common/ResilientImage';

interface Offer {
  id: string;
  title: string;
  description: string;
  price: string;
  rating: number;
  reviews: number;
  image: string;
  href: string;
}

const BestOffers = () => {
  const [startIndex, setStartIndex] = useState(0);

  const { data: featuredTours = [], isLoading } = useQuery<Tour[]>({
    queryKey: ['featured-tours'],
    queryFn: () => apiService.getFeaturedTours(),
  });

  const offers: Offer[] = featuredTours.map((tour) => ({
    id: tour.id,
    title: tour.title,
    description: tour.description,
    price: `${Number(tour.price || 0).toLocaleString()} MAD`,
    rating: tour.rating || 0,
    reviews: tour.reviews_count ?? tour.reviews?.length ?? 0,
    image: tour.image_urls?.[0] || '',
    href: `/tours/${tour.id}`,
  }));

  const maxStartIndex = Math.max(offers.length - 3, 0);

  useEffect(() => {
    setStartIndex((current) => Math.min(current, maxStartIndex));
  }, [maxStartIndex]);
  
  const showPrev = useCallback(() => {
    setStartIndex(prev => Math.max(0, prev - 1));
  }, []);
  
  const showNext = useCallback(() => {
    setStartIndex(prev => Math.min(maxStartIndex, prev + 1));
  }, [maxStartIndex]);
  
  // Display 3 offers on desktop, fewer on smaller screens
  const visibleOffers = offers.slice(startIndex, startIndex + 3);
  
  return (
    <section className="relative overflow-hidden bg-slate-900 px-5 py-20 sm:px-6 sm:py-28 lg:py-32" aria-labelledby="offers-heading">
      <div className="max-w-7xl mx-auto relative z-10">
        <div className="mb-12 flex flex-col justify-between gap-6 md:mb-16 md:flex-row md:items-end md:gap-8" data-reveal="fade">
          <div>
            <span className="text-fw-green font-black uppercase tracking-[0.3em] text-xs mb-4 block">
              Exclusive Opportunities
            </span>
            <h2 id="offers-heading" className="text-4xl font-black text-white tracking-tight leading-tight sm:text-5xl md:text-6xl">
              Best <span className="text-fw-green">Offers</span>
            </h2>
            <p className="mt-5 max-w-2xl text-base font-medium leading-8 text-white/55 sm:text-lg">
              Verified trips with clear prices, real availability, and support-ready booking records.
            </p>
          </div>
          
          <div className="flex gap-3 sm:gap-4">
            <button 
              onClick={showPrev} 
              disabled={startIndex === 0}
              className={`flex h-12 w-12 items-center justify-center rounded-2xl border transition-all duration-300 sm:h-14 sm:w-14 ${
                startIndex === 0 
                  ? 'border-white/10 text-white/10 cursor-not-allowed' 
                  : 'border-white/20 text-white hover:bg-white/10 hover:border-white/40'
              }`}
              aria-label="Previous offers"
            >
              <ChevronLeft size={24} />
            </button>
            <button 
              onClick={showNext} 
              disabled={startIndex >= maxStartIndex}
              className={`flex h-12 w-12 items-center justify-center rounded-2xl border transition-all duration-300 sm:h-14 sm:w-14 ${
                startIndex >= maxStartIndex 
                  ? 'border-white/10 text-white/10 cursor-not-allowed' 
                  : 'border-white/20 text-white hover:bg-white/10 hover:border-white/40'
              }`}
              aria-label="Next offers"
            >
              <ChevronRight size={24} />
            </button>
          </div>
        </div>
        
        {isLoading && (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 md:gap-8 lg:grid-cols-3" aria-label="Loading featured offers" data-reveal="fade">
            {[0, 1, 2].map((item) => (
              <div key={item} className="overflow-hidden rounded-2xl border border-white/10 bg-white/5 animate-pulse sm:rounded-[2.5rem]">
                <div className="aspect-video bg-white/10" />
                <div className="space-y-5 p-6 sm:p-10">
                  <div className="h-3 w-28 bg-white/10 rounded-full" />
                  <div className="h-8 w-4/5 bg-white/10 rounded-xl" />
                  <div className="h-4 w-full bg-white/10 rounded-full" />
                  <div className="h-4 w-3/4 bg-white/10 rounded-full" />
                </div>
              </div>
            ))}
          </div>
        )}

        {!isLoading && offers.length === 0 && (
          <div className="rounded-2xl border border-white/10 bg-white/5 p-8 text-center sm:rounded-[2.5rem] sm:p-10" data-reveal="fade">
            <p className="text-white text-2xl font-black mb-3">Featured tours are being curated.</p>
            <p className="text-white/60 font-medium max-w-xl mx-auto">
              New verified offers will appear here as soon as professionals publish available experiences.
            </p>
          </div>
        )}

        {!isLoading && offers.length > 0 && (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 md:gap-8 lg:grid-cols-3">
            {visibleOffers.map((offer) => (
              <div key={offer.id} className="group relative overflow-hidden rounded-2xl border border-white/10 bg-white/5 shadow-2xl backdrop-blur-xl transition-all duration-700 hover:-translate-y-4 hover:border-fw-green/30 sm:rounded-[2.5rem]">
                <div className="relative aspect-video overflow-hidden">
                  <ResilientImage
                    src={offer.image}
                    alt={offer.title}
                    className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-110 opacity-80 group-hover:opacity-100"
                    loading="eager"
                    fallbackLabel="Offer"
                    fallbackKicker="Tour"
                  />
                  <div className="absolute left-4 top-4 rounded-full bg-rose-600 px-3 py-1.5 text-[9px] font-black uppercase tracking-widest text-white shadow-xl sm:left-6 sm:top-6 sm:px-4 sm:text-[10px]">
                    Featured Tour
                  </div>
                  <div className="absolute bottom-4 right-4 flex items-center gap-1.5 rounded-full px-3 py-1.5 glass sm:bottom-6 sm:right-6">
                    <Star size={12} className="fill-fw-accent text-fw-accent" />
                    <span className="text-[10px] font-black text-white">{offer.rating.toFixed(1)}</span>
                  </div>
                </div>

                <div className="p-6 sm:p-10">
                  <div className="flex items-center gap-2 mb-4">
                    <span className="w-2 h-2 rounded-full bg-fw-green animate-pulse"></span>
                    <span className="text-[10px] font-black text-fw-green uppercase tracking-[0.2em]">Verified Experience</span>
                  </div>

                  <h3 className="mb-4 text-xl font-black tracking-tight text-white transition-colors duration-300 group-hover:text-fw-green sm:text-2xl">
                    {offer.title}
                  </h3>

                  <p className="text-white/50 font-medium text-sm line-clamp-2 mb-8 leading-relaxed">
                    {offer.description}
                  </p>

                  <div className="flex items-center justify-between gap-4 border-t border-white/10 pt-6">
                    <div className="flex flex-col">
                      <span className="text-xs text-white/40 font-bold uppercase tracking-widest">{offer.reviews} reviews</span>
                      <span className="text-2xl font-black text-white">{offer.price}</span>
                    </div>
                    <Link
                      to={offer.href}
                      className="p-4 bg-fw-green text-white rounded-2xl hover:scale-110 active:scale-95 transition-all shadow-lg shadow-fw-green/20"
                      aria-label={`View ${offer.title}`}
                    >
                      <ChevronRight size={20} />
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

export default BestOffers;
