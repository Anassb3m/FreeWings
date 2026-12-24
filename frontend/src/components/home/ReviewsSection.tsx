import { useState, useEffect, useCallback } from 'react';
import { ChevronLeft, ChevronRight, Star } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import apiService from '../../services/api';
import type { Review as ApiReview } from '../../types';
import ResilientImage from '../common/ResilientImage';

const reviewTargetName = (review: ApiReview) => (
  review.reviewable?.name || review.reviewable?.title || review.reviewable_type?.split('\\').pop() || 'FreeWings'
);

const reviewDate = (value?: string) => {
  if (!value) return 'Recent stay';

  return new Intl.DateTimeFormat(undefined, {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(value));
};

const ReviewsSection = () => {
  const [activeIndex, setActiveIndex] = useState(0);
  const { data: reviews = [], isLoading } = useQuery<ApiReview[]>({
    queryKey: ['featuredReviews'],
    queryFn: () => apiService.getFeaturedReviews(),
  });
  
  const nextReview = useCallback(() => {
    if (reviews.length === 0) return;
    setActiveIndex(prev => (prev + 1) % reviews.length);
  }, [reviews.length]);
  
  const prevReview = useCallback(() => {
    if (reviews.length === 0) return;
    setActiveIndex(prev => (prev - 1 + reviews.length) % reviews.length);
  }, [reviews.length]);
  
  const goToReview = useCallback((index: number) => {
    setActiveIndex(index);
  }, []);

  useEffect(() => {
    setActiveIndex(0);
  }, [reviews.length]);
  
  // Auto-rotate reviews every 8 seconds
  useEffect(() => {
    if (reviews.length <= 1) return;

    const timer = setInterval(nextReview, 8000);
    return () => clearInterval(timer);
  }, [nextReview, reviews.length]);
  
  const currentReview = reviews[activeIndex];

  return (
    <section className="relative overflow-hidden bg-slate-900 px-5 py-20 sm:px-6 sm:py-28 lg:py-32" aria-labelledby="reviews-heading">
      {/* Decorative background elements */}
      <div className="absolute top-0 left-0 w-full h-full opacity-5 pointer-events-none">
        <svg className="w-full h-full" viewBox="0 0 100 100" preserveAspectRatio="none">
          <path d="M0 100 C 20 0 50 0 100 100" stroke="white" fill="transparent" strokeWidth="0.1" />
          <path d="M0 80 C 30 20 60 20 100 80" stroke="white" fill="transparent" strokeWidth="0.1" />
        </svg>
      </div>

      <div className="max-w-5xl mx-auto relative z-10">
        <div className="mb-12 text-center sm:mb-20" data-reveal="fade">
          <span className="text-fw-green font-black uppercase tracking-[0.3em] text-xs mb-4 block">
            Traveler Voice
          </span>
          <h2 id="reviews-heading" className="text-4xl font-black text-white tracking-tight leading-tight sm:text-5xl md:text-6xl">
            Our Guest <span className="text-fw-green">Experiences</span>
          </h2>
        </div>
        
        <div className="relative group" data-reveal="fade">
          <div className="glass-dark relative overflow-hidden rounded-2xl border-white/5 p-6 sm:p-12 md:p-20 lg:rounded-[3rem]">
            {/* Quote Icon Background */}
            <div className="absolute -top-10 -left-10 text-white/5 select-none pointer-events-none">
              <svg width="200" height="200" viewBox="0 0 24 24" fill="currentColor">
                <path d="M14.017 21L14.017 18C14.017 16.899 14.916 16 16.017 16H19.017C19.568 16 20.017 15.551 20.017 15V9C20.017 8.449 19.568 8 19.017 8H16.017C14.916 8 14.017 7.101 14.017 6V3H19.017C20.671 3 22.017 4.346 22.017 6V15C22.017 18.314 19.331 21 16.017 21H14.017ZM2.017 21L2.017 18C2.017 16.899 2.916 16 4.017 16H7.017C7.568 16 8.017 15.551 8.017 15V9C8.017 8.449 7.568 8 7.017 8H4.017C2.916 8 2.017 7.101 2.017 6V3H7.017C8.671 3 10.017 4.346 10.017 6V15C10.017 18.314 7.331 21 4.017 21H2.017Z" />
              </svg>
            </div>
            {isLoading && (
              <div className="relative z-10 flex flex-col items-center text-center">
                <div className="mb-10 h-28 w-28 animate-pulse rounded-[2rem] bg-white/10" />
                <div className="mb-8 h-5 w-36 animate-pulse rounded-full bg-white/10" />
                <div className="mb-5 h-8 w-full max-w-3xl animate-pulse rounded-full bg-white/10" />
                <div className="h-8 w-2/3 animate-pulse rounded-full bg-white/10" />
              </div>
            )}

            {!isLoading && currentReview && (
              <div className="flex flex-col items-center text-center relative z-10">
                <div className="relative mb-8 sm:mb-10">
                  <div className="absolute inset-0 bg-fw-green blur-2xl opacity-20 animate-pulse"></div>
                  <ResilientImage
                    src={currentReview.user_avatar}
                    alt={currentReview.user_name}
                    className="relative z-10 h-20 w-20 rounded-2xl object-cover grayscale shadow-2xl ring-4 ring-white/10 transition-all duration-700 hover:grayscale-0 sm:h-28 sm:w-28 sm:rounded-[2rem]"
                    fallbackKicker="Guest"
                  />
                </div>
                
                <div className="mb-6 flex items-center justify-center gap-1.5 sm:mb-8">
                  {[...Array(5)].map((_, i) => (
                    <Star 
                      key={i} 
                      size={20} 
                      className={`${i < currentReview.rating ? 'text-fw-accent fill-fw-accent' : 'text-white/10'}`}
                    />
                  ))}
                </div>
                
                <blockquote className="mb-8 text-xl font-medium italic leading-relaxed tracking-tight text-white/90 sm:mb-12 md:text-3xl">
                  "{currentReview.comment || currentReview.content}"
                </blockquote>
                
                <div className="flex flex-col items-center">
                  <p className="mb-1 text-xl font-black text-fw-green sm:text-2xl">{currentReview.user_name}</p>
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-white/40 sm:text-sm sm:tracking-[0.2em]">{reviewTargetName(currentReview)} - {reviewDate(currentReview.created_at)}</p>
                </div>
              </div>
            )}

            {!isLoading && reviews.length === 0 && (
              <div className="relative z-10 py-16 text-center">
                <p className="text-sm font-black uppercase tracking-[0.3em] text-white/40">Traveler stories will appear here after the first verified reviews.</p>
              </div>
            )}
          </div>
          
          {/* Elite Navigation Controls */}
          {reviews.length > 0 && (
          <div className="mt-8 flex items-center justify-between gap-5 px-1 sm:mt-12 sm:px-6">
            <div className="flex gap-3">
              {reviews.map((_, index) => (
                <button
                  key={index}
                  onClick={() => goToReview(index)}
                  className="flex h-10 min-w-10 items-center justify-center rounded-xl transition hover:bg-white/5"
                  aria-label={`Go to review ${index + 1}`}
                >
                  <span
                    aria-hidden="true"
                    className={`h-1.5 rounded-full transition-all duration-500 ${
                      index === activeIndex ? 'w-12 bg-fw-green' : 'w-4 bg-white/25'
                    }`}
                  />
                </button>
              ))}
            </div>

            <div className="flex gap-3 sm:gap-4">
              <button
                onClick={prevReview}
                className="flex h-12 w-12 items-center justify-center rounded-2xl border-white/5 text-white transition-all active:scale-90 glass-dark hover:bg-fw-green sm:h-14 sm:w-14"
                aria-label="Previous review"
              >
                <ChevronLeft size={24} />
              </button>
              <button
                onClick={nextReview}
                className="flex h-12 w-12 items-center justify-center rounded-2xl border-white/5 text-white transition-all active:scale-90 glass-dark hover:bg-fw-green sm:h-14 sm:w-14"
                aria-label="Next review"
              >
                <ChevronRight size={24} />
              </button>
            </div>
          </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default ReviewsSection;
