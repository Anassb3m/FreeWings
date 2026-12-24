import { useState, useEffect, useCallback, useMemo, type FormEvent } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { Star, Calendar, Users, Clock, Check } from 'lucide-react';
import { useMutation, useQuery } from '@tanstack/react-query';
import apiService from '../services/api';
import { Tour } from '../types';
import { Skeleton } from '../components/ui/skeleton';
import SEOHead from '../components/common/SEOHead';
import StateBlock from '../components/common/StateBlock';
import ReviewComposer from '../components/common/ReviewComposer';
import { useAuth } from '../context/AuthContext';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import FavoriteButton from '../components/common/FavoriteButton';
import { useBookingAvailability } from '../hooks/useBookingAvailability';
import BookingTrustPanel from '../components/common/BookingTrustPanel';
import ResilientImage from '../components/common/ResilientImage';
import Money from '../components/common/Money';

const isoDate = (date: Date) => date.toISOString().slice(0, 10);

const TourDetails = () => {
  const { t } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [mainImage, setMainImage] = useState('');
  const minimumDate = useMemo(() => isoDate(new Date(Date.now() + 24 * 60 * 60 * 1000)), []);
  const [bookingDate, setBookingDate] = useState(minimumDate);
  const [guestCount, setGuestCount] = useState(2);
  const [bookingError, setBookingError] = useState('');
  
  const { data: tour, isLoading: loading, isError, error, refetch } = useQuery<Tour>({
    queryKey: ['tour', id],
    queryFn: () => id ? apiService.getTour(id) : Promise.reject('No ID'),
    enabled: !!id
  });
  const availabilityQuery = useBookingAvailability({
    bookableId: tour?.id,
    bookableType: 'App\\Models\\Tour',
    startDate: bookingDate,
    guestsCount: guestCount,
    enabled: Boolean(tour),
  });

  useEffect(() => {
    if (tour && tour.image_urls && tour.image_urls.length > 0) {
      setMainImage(tour.image_urls[0]);
    }
  }, [tour]);

  const handleImageChange = useCallback((image: string) => {
    setMainImage(image);
  }, []);

  const handleTabChange = useCallback((tab: string) => {
    setActiveTab(tab);
  }, []);

  const bookingMutation = useMutation({
    mutationFn: () => {
      if (!tour) {
        throw new Error(t('details.tour.notAvailable'));
      }

      return apiService.createBooking({
        bookable_id: tour.id,
        bookable_type: 'App\\Models\\Tour',
        start_date: bookingDate,
        guests_count: guestCount,
      });
    },
    onSuccess: () => {
      setBookingError('');
      toast.success(t('details.tour.success'));
      navigate('/user', {
        state: {
          bookingConfirmed: {
            type: 'tour',
            title: tour?.title,
            date: bookingDate,
            guests: guestCount,
          },
        },
      });
    },
    onError: (error) => {
      const message = error instanceof Error ? error.message : t('details.booking.unableCreate');
      setBookingError(message);
      toast.error(message);
    },
  });

  const handleBookingSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!isAuthenticated) {
      toast.info(t('details.tour.login'));
      navigate('/auth/login');
      return;
    }

    if (!bookingDate || guestCount < 1) {
      setBookingError(t('details.booking.chooseDateGuests'));
      return;
    }

    if (availabilityQuery.data && !availabilityQuery.data.available) {
      setBookingError(availabilityQuery.data.reason || t('details.tour.dateUnavailable'));
      return;
    }

    setBookingError('');
    bookingMutation.mutate();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 py-20 px-6">
        <div className="max-w-7xl mx-auto space-y-12">
          <div className="max-w-3xl">
            <p className="mb-3 text-sm font-black uppercase tracking-[0.22em] text-fw-green">{t('details.tour.loadingEyebrow')}</p>
            <h1 className="text-4xl font-black leading-tight text-fw-dark-blue md:text-6xl">
              {t('details.tour.loadingTitle')}
            </h1>
          </div>
          <Skeleton className="h-[60vh] w-full rounded-[3rem]" />
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-16">
            <div className="lg:col-span-8 space-y-8">
              <Skeleton className="h-12 w-1/2 rounded-xl" />
              <Skeleton className="h-64 w-full rounded-3xl" />
            </div>
            <div className="lg:col-span-4">
              <Skeleton className="h-[400px] w-full rounded-[2.5rem]" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (isError || !tour) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-6 py-24">
        <StateBlock
          variant={isError ? 'error' : 'empty'}
          eyebrow={t('details.tour.errorEyebrow')}
          title={isError ? t('details.tour.errorTitle') : t('details.tour.emptyTitle')}
          description={isError && error instanceof Error ? error.message : t('details.tour.emptyDescription')}
          actionLabel={isError ? t('details.common.tryAgain') : t('details.tour.browse')}
          onAction={() => {
            if (isError) {
              refetch();
            } else {
              navigate('/tours');
            }
          }}
        />
      </div>
    );
  }

  const images = tour.image_urls || [];
  const reviews = tour.reviews || [];
  const bookingTotal = Number(tour.price || 0) * guestCount;
  const quotedTotal = availabilityQuery.data?.total_price ?? bookingTotal;
  const remainingGuests = availabilityQuery.data?.capacity.remaining_guests;
  const quoteUnavailable = availabilityQuery.data?.available === false;
  const tourSchema = {
    '@context': 'https://schema.org',
    '@type': 'TouristTrip',
    name: tour.title,
    description: tour.description,
    image: images,
    offers: {
      '@type': 'Offer',
      price: tour.price,
      priceCurrency: 'MAD',
      availability: 'https://schema.org/InStock',
    },
    aggregateRating: {
      '@type': 'AggregateRating',
      ratingValue: tour.rating,
      reviewCount: reviews.length,
      bestRating: 5,
      worstRating: 1,
    },
  };
  
  const durationDays = Math.max(1, Number(tour.duration_days || 1));
  const capacity = Math.max(1, Number(tour.capacity || 1));
  const highlights = [
    t('details.tour.highlightDays', { count: durationDays }),
    t('details.tour.highlightSmallGroup', { count: capacity }),
    tour.meeting_point ? t('details.tour.highlightMeeting', { point: tour.meeting_point }) : t('details.tour.highlightMeetingFallback'),
    t('details.tour.highlightPrice', { price: Number(tour.price || 0).toLocaleString() }),
  ];

  const inclusions = [
    t('details.tour.inclusionCoordination'),
    t('details.tour.inclusionStops'),
    t('details.tour.inclusionSupport'),
    t('details.tour.inclusionReviews'),
  ];

  const itineraryTitles = ['Arrival & Orientation', 'Local Immersion', 'Scenic Discovery', 'Cultural Deep Dive', 'Return & Reflection'];
  const itinerary = Array.from({ length: Math.min(durationDays, 5) }, (_, index) => ({
    day: index + 1,
    title: itineraryTitles[index] || t('details.tour.itineraryFallbackTitle', { day: index + 1 }),
    description: index === 0
      ? t('details.tour.itineraryFirstDescription', { point: tour.meeting_point || t('details.tour.itineraryFirstPoint') })
      : t('details.tour.itineraryDescription', { title: tour.title }),
  }));

  return (
    <div className="detail-page-main">
      <SEOHead
        title={tour.title}
        description={tour.description}
        image={images[0]}
        url={`/tours/${tour.id}`}
        schema={tourSchema}
      />
      {/* Elite Hero Section */}
      <div className="detail-hero">
        <ResilientImage
          src={mainImage || images[0]}
          alt={tour.title}
          className="detail-hero-image"
          width={1200}
          height={800}
          loading="eager"
          decoding="sync"
          fallbackLabel={t('details.tour.fallbackLabel')}
          fallbackKicker={t('details.tour.fallbackKicker')}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/40 to-transparent"></div>
        
        <div className="detail-hero-body">
          <div className="max-w-4xl animate-fade-in">
            <nav className="detail-breadcrumbs">
              <Link to="/" className="hover:text-fw-green transition-colors">{t('details.common.home')}</Link>
              <span className="w-1 h-1 rounded-full bg-white/30"></span>
              <Link to="/tours" className="hover:text-fw-green transition-colors">{t('details.tour.breadcrumb')}</Link>
              <span className="w-1 h-1 rounded-full bg-white/30"></span>
              <span className="truncate text-white">{tour.title}</span>
            </nav>
            
            <h1 className="detail-title">
              {tour.title}
            </h1>
            
            <div className="detail-meta-row">
              <div className="flex items-center gap-2">
                <div className="detail-meta-icon text-fw-accent">
                  <Star size={20} className="fill-fw-accent" />
                </div>
                <span className="text-base sm:text-xl">{tour.rating} <span className="text-xs font-medium text-white/40 sm:text-sm">({reviews.length} {t('details.common.reviews')})</span></span>
              </div>
              <div className="hidden h-8 w-[1px] bg-white/20 sm:block"></div>
              <div className="flex items-center gap-3">
                <Clock size={18} className="text-fw-green" />
                <span className="text-sm sm:text-lg">{t('details.tour.daysVoyage', { count: Number(tour.duration_days || 1) })}</span>
              </div>
            </div>
            <FavoriteButton
              favorableId={tour.id}
              favorableType="Tour"
              label={tour.title}
              variant="inline"
              className="mt-8 border-white/30 bg-white/15 text-white backdrop-blur-md hover:bg-white hover:text-rose-500"
            />
          </div>
        </div>
      </div>
      
      <section className="detail-floating-section">
        <div className="max-w-7xl mx-auto">
          
          {/* Elite Gallery Mini-Selector */}
          {images.length > 1 && (
            <div className="detail-gallery-strip">
              {images.map((image, index) => (
                <button 
                  key={index}
                  type="button"
                  aria-label={t('details.common.imageAria', { index: index + 1 })}
                  onClick={() => handleImageChange(image)} 
                  className={`relative flex-shrink-0 w-32 h-24 rounded-2xl overflow-hidden snap-start transition-all duration-500 ${mainImage === image ? 'ring-4 ring-fw-green shadow-2xl scale-110 z-10' : 'opacity-60 hover:opacity-100 hover:scale-105'}`}
                >
                  <ResilientImage
                    src={image}
                    alt={t('details.common.galleryAlt', { name: tour.title, index: index + 1 })}
                    className="w-full h-full object-cover"
                    decorative
                    fallbackLabel={`0${index + 1}`}
                    fallbackKicker={t('details.common.galleryKicker')}
                  />
                  {mainImage === image && <div className="absolute inset-0 bg-fw-green/10"></div>}
                </button>
              ))}
            </div>
          )}
          
          <div className="detail-layout-grid">
            <div className="lg:col-span-8">
              {/* Tabs Section */}
              <div className="detail-tabs">
                {['overview', 'itinerary', 'reviews'].map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    data-testid={`tour-tab-${tab}`}
                    onClick={() => handleTabChange(tab)}
                    className={`detail-tab ${
                      activeTab === tab 
                        ? 'detail-tab-active' 
                        : 'detail-tab-idle'
                    }`}
                  >
                    {t(`details.common.tabs.${tab}`)}
                  </button>
                ))}
              </div>

              <div className="detail-panel">
                {activeTab === 'overview' && (
                  <div className="animate-fade-in">
                    <h2 className="detail-section-title">{t('details.tour.sectionTitle')}</h2>
                    <div className="prose prose-slate prose-lg max-w-none text-slate-600 font-medium leading-relaxed mb-12">
                      <p>{tour.description}</p>
                    </div>
                    
                    <div className="grid gap-10 border-t border-slate-100 pt-10 md:grid-cols-2 md:gap-12 md:pt-12">
                      <div>
                        <h3 className="text-xl font-black text-fw-dark-blue uppercase tracking-widest mb-8">{t('details.tour.highlightsTitle')}</h3>
                        <div className="space-y-6">
                          {highlights.map((highlight, index) => (
                            <div key={index} className="flex items-start gap-4">
                              <div className="w-6 h-6 rounded-full bg-fw-green/10 flex items-center justify-center flex-shrink-0 mt-1">
                                <Check size={12} className="text-fw-green" />
                              </div>
                              <span className="text-slate-600 font-bold leading-tight">{highlight}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                      <div>
                        <h3 className="text-xl font-black text-fw-dark-blue uppercase tracking-widest mb-8">{t('details.tour.inclusionsTitle')}</h3>
                        <div className="space-y-6">
                          {inclusions.map((item, index) => (
                            <div key={index} className="flex items-start gap-4">
                              <div className="w-6 h-6 rounded-full bg-fw-green/10 flex items-center justify-center flex-shrink-0 mt-1">
                                <Check size={12} className="text-fw-green" />
                              </div>
                              <span className="text-slate-600 font-bold leading-tight">{item}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
                
                {activeTab === 'itinerary' && (
                  <div className="animate-fade-in">
                    <h2 className="text-4xl font-black text-fw-dark-blue mb-12 tracking-tight">{t('details.tour.itineraryTitle')}</h2>
                    <div className="space-y-12">
                      {itinerary.map((day) => (
                        <div key={day.day} className="relative pl-12 group">
                          <div className="absolute left-0 top-0 bottom-0 w-[2px] bg-slate-100 group-last:bottom-auto group-last:h-12"></div>
                          <div className="absolute left-[-11px] top-0 w-6 h-6 rounded-full bg-white border-4 border-fw-green shadow-xl group-hover:scale-125 transition-transform duration-500"></div>
                          
                          <div className="bg-slate-50 p-8 rounded-3xl border border-slate-100 group-hover:bg-white group-hover:shadow-2xl group-hover:shadow-emerald-500/5 transition-all duration-500">
                            <span className="text-fw-green font-black uppercase tracking-widest text-[10px] mb-2 block">{t('details.tour.itineraryDay', { day: day.day })}</span>
                            <h3 className="text-2xl font-black text-fw-dark-blue mb-4">{day.title}</h3>
                            <p className="text-slate-500 font-medium leading-relaxed">{day.description}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                
                {activeTab === 'reviews' && (
                  <div className="animate-fade-in">
                    <div className="flex items-end justify-between mb-12">
                      <h2 className="text-4xl font-black text-fw-dark-blue tracking-tight">{t('details.tour.testimonialsTitle')}</h2>
                      <ReviewComposer
                        reviewableId={tour.id}
                        reviewableType={'App\\Models\\Tour'}
                        queryKey={['tour', id]}
                        label={t('details.tour.reviewLabel')}
                      />
                    </div>
                    
                    <div className="space-y-8">
                      {reviews.length > 0 ? reviews.map(review => (
                        <div key={review.id} className="glass p-8 rounded-[2rem] border-slate-100 relative group">
                          <div className="flex items-start gap-6">
                            <ResilientImage
                              src={review.user_avatar}
                              alt={review.user_name}
                              className="w-16 h-16 rounded-2xl object-cover shadow-xl grayscale group-hover:grayscale-0 transition-all duration-500"
                              fallbackKicker={t('details.common.guestFallback')}
                            />
                            <div className="flex-1">
                              <div className="flex items-center justify-between mb-2">
                                <p className="font-black text-fw-dark-blue uppercase tracking-widest text-xs">{review.user_name}</p>
                                <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest">
                                  {new Date(review.created_at).toLocaleDateString()}
                                </span>
                              </div>
                              <div className="flex mt-1 mb-4 gap-1">
                                {[...Array(5)].map((_, i) => (
                                  <Star key={i} size={10} className={`${i < review.rating ? "text-fw-accent fill-fw-accent" : "text-slate-200"}`} />
                                ))}
                              </div>
                              <p className="text-slate-500 font-medium leading-relaxed italic">"{review.comment}"</p>
                            </div>
                          </div>
                        </div>
                      )) : (
                        <div className="text-center py-20 bg-slate-50 rounded-[2.5rem] border border-dashed border-slate-200">
                          <p className="text-slate-400 font-black uppercase tracking-widest text-xs">{t('details.tour.emptyReviews')}</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
            
            <div className="lg:col-span-4">
              <div className="sticky top-32 space-y-8">
                <div id="tour-booking-card" className="detail-booking-card group">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-fw-green/10 rounded-full blur-3xl group-hover:bg-fw-green/20 transition-all duration-700"></div>
                  
                  <div className="relative z-10">
                    <span className="text-fw-green font-black uppercase tracking-[0.2em] text-[10px] mb-4 block">{t('details.tour.pricing')}</span>
                    <div className="flex items-baseline gap-2 mb-8">
                      <span className="text-5xl font-black text-white"><Money amountMad={tour.price} /></span>
                      <span className="text-white/40 text-sm font-bold uppercase tracking-widest">{t('details.tour.perPerson')}</span>
                    </div>
                    
                    {bookingError && (
                      <div role="alert" aria-live="assertive" className="mb-6 rounded-2xl border border-rose-400/20 bg-rose-500/10 p-4 text-sm font-bold leading-relaxed text-rose-100">
                        {bookingError}
                      </div>
                    )}
                    <form className="space-y-6 mb-10" onSubmit={handleBookingSubmit} noValidate>
                      <div className="flex flex-col gap-2">
                        <label htmlFor="tour-booking-date" className="text-[10px] font-black text-white/40 uppercase tracking-widest ml-1">{t('details.tour.journeyDate')}</label>
                        <div className="glass p-4 rounded-2xl border-white/10 flex items-center justify-between group-hover:bg-white/5 transition-all">
                          <input
                            id="tour-booking-date"
                            type="date"
                            min={minimumDate}
                            value={bookingDate}
                            onChange={(event) => {
                              setBookingDate(event.target.value);
                              setBookingError('');
                            }}
                            className="w-full bg-transparent text-sm font-bold text-white outline-none [color-scheme:dark]"
                            required
                          />
                          <Calendar size={18} className="text-fw-green" />
                        </div>
                      </div>
                      <div className="flex flex-col gap-2">
                        <label htmlFor="tour-guest-count" className="text-[10px] font-black text-white/40 uppercase tracking-widest ml-1">{t('details.tour.travelers')}</label>
                        <div className="glass p-4 rounded-2xl border-white/10 flex items-center justify-between group-hover:bg-white/5 transition-all">
                          <input
                            id="tour-guest-count"
                            type="number"
                            min={1}
                            max={tour.capacity || 20}
                            value={guestCount}
                            onChange={(event) => {
                              setGuestCount(Math.max(1, Number(event.target.value)));
                              setBookingError('');
                            }}
                            className="w-full bg-transparent text-sm font-bold text-white outline-none"
                            required
                          />
                          <Users size={18} className="text-fw-green" />
                        </div>
                      </div>
                      <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                        <div className="flex items-center justify-between text-xs font-bold text-white/50">
                          <span>{guestCount} x <Money amountMad={tour.price} /></span>
                          <span><Money amountMad={quotedTotal} /></span>
                        </div>
                        <div className="mt-3 text-[10px] font-black uppercase tracking-widest text-white/40">
                          {availabilityQuery.isFetching
                            ? t('details.common.checkingAvailability')
                            : quoteUnavailable
                              ? availabilityQuery.data?.reason
                              : remainingGuests === null || remainingGuests === undefined
                                ? t('details.common.availableByRequest')
                                : t('details.tour.spotsRemaining', { count: remainingGuests })}
                        </div>
                      </div>
                      <button
                        type="submit"
                        data-testid="tour-booking-submit"
                        disabled={bookingMutation.isPending || availabilityQuery.isFetching || quoteUnavailable}
                        aria-busy={bookingMutation.isPending || availabilityQuery.isFetching}
                        className="btn-primary-premium w-full !rounded-2xl !py-5 shadow-2xl shadow-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {bookingMutation.isPending ? t('details.common.requesting') : quoteUnavailable ? t('details.common.unavailable') : t('details.tour.requestBooking')}
                      </button>
                    </form>
                    <BookingTrustPanel
                      settlementLabel={t('details.booking.trustTourSettlement')}
                      subtitle={t('details.booking.trustTourSubtitle')}
                    />
                    
                    <div className="mt-8 space-y-4 pt-8 border-t border-white/5">
                      <div className="flex items-center gap-3 text-white/60">
                        <Clock size={16} className="text-fw-green" />
                        <span className="text-xs font-bold">{t('details.tour.daysVoyage', { count: Number(tour.duration_days || 1) })}</span>
                      </div>
                      <div className="flex items-center gap-3 text-white/60">
                        <Users size={16} className="text-fw-green" />
                        <span className="text-xs font-bold">{t('details.tour.maxCapacity', { count: tour.capacity })}</span>
                      </div>
                      <div className="flex items-center gap-3 text-fw-green">
                        <Check size={16} />
                        <span className="text-[10px] font-black uppercase tracking-widest">{t('details.tour.freeCancellation')}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="glass-card p-10 relative overflow-hidden group">
                   <div className="relative z-10 text-center">
                    <Check size={32} className="mx-auto mb-6 text-slate-300 group-hover:text-fw-green transition-colors" />
                    <h3 className="text-sm font-black text-fw-dark-blue uppercase tracking-widest mb-4">{t('details.tour.conciergeTitle')}</h3>
                    <p className="text-xs font-bold text-slate-400 leading-relaxed">{t('details.tour.conciergeCopy')}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <a href="#tour-booking-card" className="mobile-conversion-dock lg:hidden" aria-label={t('details.tour.dockAria')}>
        <div className="mobile-booking-dock-grid">
          <div className="mobile-booking-dock-copy">
            <p className="mobile-booking-dock-label">{t('details.common.liveQuote')}</p>
            <p className="mobile-booking-dock-total"><Money amountMad={quotedTotal} /></p>
            <p className="mobile-booking-dock-meta">{quoteUnavailable ? t('details.common.unavailable') : t('details.common.tapConfigure')}</p>
          </div>
          <span className="mobile-booking-dock-action">{t('details.common.book')}</span>
        </div>
      </a>
    </div>
  );
};

export default TourDetails;
