import { useState, useEffect, useCallback, useMemo, type FormEvent } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ExternalLink, MapPin, Star, Clock, Check } from 'lucide-react';
import { useMutation, useQuery } from '@tanstack/react-query';
import apiService from '../services/api';
import { Restaurant } from '../types';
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


const RestaurantDetails = () => {
  const { t } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [mainImage, setMainImage] = useState('');
  const minimumDate = useMemo(() => new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10), []);
  const [reservationDate, setReservationDate] = useState(() => new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10));
  const [guestCount, setGuestCount] = useState(2);
  const [bookingError, setBookingError] = useState('');
  
  const { data: restaurant, isLoading: loading, isError, error, refetch } = useQuery<Restaurant>({
    queryKey: ['restaurant', id],
    queryFn: () => id ? apiService.getRestaurant(id) : Promise.reject('No ID'),
    enabled: !!id
  });
  const availabilityQuery = useBookingAvailability({
    bookableId: restaurant?.id,
    bookableType: 'App\\Models\\Restaurant',
    startDate: reservationDate,
    guestsCount: guestCount,
    enabled: Boolean(restaurant),
  });

  useEffect(() => {
    if (restaurant && restaurant.image_urls && restaurant.image_urls.length > 0) {
      setMainImage(restaurant.image_urls[0]);
    }
  }, [restaurant]);

  const handleImageChange = useCallback((image: string) => {
    setMainImage(image);
  }, []);

  const handleTabChange = useCallback((tab: string) => {
    setActiveTab(tab);
  }, []);

  const bookingMutation = useMutation({
    mutationFn: () => {
      if (!restaurant) {
        throw new Error(t('details.restaurant.notAvailable'));
      }

      return apiService.createBooking({
        bookable_id: restaurant.id,
        bookable_type: 'App\\Models\\Restaurant',
        start_date: reservationDate,
        guests_count: guestCount,
      });
    },
    onSuccess: () => {
      setBookingError('');
      toast.success(t('details.restaurant.success'));
      navigate('/user', {
        state: {
          bookingConfirmed: {
            type: 'restaurant',
            title: restaurant?.name,
            date: reservationDate,
            guests: guestCount,
          },
        },
      });
    },
    onError: (error: Error) => {
      const message = error.message || t('details.restaurant.unableRequest');
      setBookingError(message);
      toast.error(message);
    }
  });

  const handleReservationSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!isAuthenticated) {
      toast.info(t('details.restaurant.login'));
      navigate('/auth/login');
      return;
    }

    if (!reservationDate || guestCount < 1) {
      setBookingError(t('details.restaurant.chooseDateGuests'));
      return;
    }

    if (availabilityQuery.data && !availabilityQuery.data.available) {
      setBookingError(availabilityQuery.data.reason || t('details.restaurant.dateUnavailable'));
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
            <p className="mb-3 text-sm font-black uppercase tracking-[0.22em] text-fw-green">{t('details.restaurant.loadingEyebrow')}</p>
            <h1 className="text-4xl font-black leading-tight text-fw-dark-blue md:text-6xl">
              {t('details.restaurant.loadingTitle')}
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

  if (isError || !restaurant) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-6 py-24">
        <StateBlock
          variant={isError ? 'error' : 'empty'}
          eyebrow={t('details.restaurant.errorEyebrow')}
          title={isError ? t('details.restaurant.errorTitle') : t('details.restaurant.emptyTitle')}
          description={isError && error instanceof Error ? error.message : t('details.restaurant.emptyDescription')}
          actionLabel={isError ? t('details.common.tryAgain') : t('details.restaurant.browse')}
          onAction={() => {
            if (isError) {
              refetch();
            } else {
              navigate('/restaurants');
            }
          }}
        />
      </div>
    );
  }

  const images = restaurant.image_urls || [];
  const reviews = restaurant.reviews || [];
  const restaurantSchema = {
    '@context': 'https://schema.org',
    '@type': 'Restaurant',
    name: restaurant.name,
    description: restaurant.description,
    image: images,
    servesCuisine: restaurant.cuisine_type,
    priceRange: restaurant.price_range,
    address: restaurant.location,
    aggregateRating: {
      '@type': 'AggregateRating',
      ratingValue: restaurant.rating,
      reviewCount: reviews.length,
      bestRating: 5,
      worstRating: 1,
    },
  };
  
  const features = [
    t('details.restaurant.featureCuisine', { type: restaurant.cuisine_type }),
    t('details.restaurant.featureTier', { tier: restaurant.price_range }),
    restaurant.opening_hours ? t('details.restaurant.featureOpen', { hours: restaurant.opening_hours }) : t('details.restaurant.featureOpenFallback'),
    restaurant.location ? t('details.restaurant.featureLocation', { location: restaurant.location }) : t('details.restaurant.featureLocationFallback'),
  ];

    const cuisineLabel = restaurant.cuisine_type || 'Moroccan';
    const restaurantMapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(restaurant.location || restaurant.name)}`;
  const depositTotal = availabilityQuery.data?.total_price ?? 0;

  return (
    <div className="detail-page-main mobile-safe-bottom">
      <SEOHead
        title={restaurant.name}
        description={restaurant.description}
        image={images[0]}
        url={`/restaurants/${restaurant.id}`}
        schema={restaurantSchema}
      />
      <div className="detail-hero">
        <ResilientImage
          src={mainImage || images[0]}
          alt={restaurant.name}
          width={1200}
          height={800}
          loading="eager"
          decoding="sync"
          className="detail-hero-image"
          fallbackLabel={t('details.restaurant.fallbackLabel')}
          fallbackKicker={t('details.restaurant.fallbackKicker')}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/40 to-transparent"></div>
        
        <div className="detail-hero-body">
          <div className="max-w-4xl animate-fade-in">
            <nav className="detail-breadcrumbs">
              <Link to="/" className="hover:text-fw-green transition-colors">{t('details.common.home')}</Link>
              <span className="w-1 h-1 rounded-full bg-white/30"></span>
              <Link to="/restaurants" className="hover:text-fw-green transition-colors">{t('details.restaurant.breadcrumb')}</Link>
              <span className="w-1 h-1 rounded-full bg-white/30"></span>
              <span className="truncate text-white">{restaurant.name}</span>
            </nav>
            
            <h1 className="detail-title">
              {restaurant.name}
            </h1>
            
            <div className="detail-meta-row">
              <div className="flex items-center gap-2">
                <div className="detail-meta-icon text-fw-accent">
                  <Star size={20} className="fill-fw-accent" />
                </div>
                <span className="text-xl">{restaurant.rating} <span className="text-white/40 text-sm font-medium">({reviews.length} {t('details.common.reviews')})</span></span>
              </div>
              <div className="w-[1px] h-8 bg-white/20"></div>
              <div className="flex items-center gap-3">
                <div className="px-4 py-2 glass rounded-xl flex items-center justify-center text-fw-green text-xs font-black">
                   {restaurant.price_range}
                </div>
                <span className="text-lg uppercase tracking-widest">{t('details.restaurant.cuisine', { type: restaurant.cuisine_type })}</span>
              </div>
            </div>
            <FavoriteButton
              favorableId={restaurant.id}
              favorableType="Restaurant"
              label={restaurant.name}
              variant="inline"
              className="mt-8 border-white/30 bg-white/15 text-white backdrop-blur-md hover:bg-white hover:text-rose-500"
            />
          </div>
        </div>
      </div>
      
      <section className="detail-floating-section">
        <div className="max-w-7xl mx-auto">
          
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
                    alt={t('details.common.galleryAlt', { name: restaurant.name, index: index + 1 })}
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
              <div className="detail-tabs">
                {['overview', 'reviews'].map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    data-testid={`restaurant-tab-${tab}`}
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
                    <h2 className="text-4xl font-black text-fw-dark-blue mb-8 tracking-tight">{t('details.restaurant.sectionTitle')}</h2>
                    <div className="prose prose-slate prose-lg max-w-none text-slate-600 font-medium leading-relaxed mb-12">
                      <p>{restaurant.description}</p>
                    </div>
                    
                    <div className="grid md:grid-cols-2 gap-12 pt-12 border-t border-slate-100">
                      <div>
                        <h3 className="text-xl font-black text-fw-dark-blue uppercase tracking-widest mb-8">{t('details.restaurant.featuresTitle')}</h3>
                        <div className="space-y-6">
                          {features.map((feature, index) => (
                            <div key={index} className="flex items-center gap-4">
                              <div className="w-6 h-6 rounded-full bg-fw-green/10 flex items-center justify-center flex-shrink-0 mt-1">
                                <Check size={12} className="text-fw-green" />
                              </div>
                              <span className="text-slate-600 font-bold leading-tight">{feature}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                      <div className="bg-slate-50 p-8 rounded-[2rem] border border-slate-100">
                        <h3 className="text-sm font-black text-fw-dark-blue uppercase tracking-[0.2em] mb-4">{t('details.restaurant.location')}</h3>
                        <p className="text-slate-500 font-bold text-xs mb-6">{restaurant.location}</p>
                        <a
                          href={restaurantMapsUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="flex aspect-video items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white text-[10px] font-black uppercase tracking-widest text-slate-400 transition-all duration-500 hover:border-fw-green hover:text-fw-green focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-fw-green/30"
                        >
                          <MapPin size={22} />
                          {t('details.restaurant.openMap')}
                          <ExternalLink size={12} />
                        </a>
                      </div>
                    </div>
                  </div>
                )}
                

                
                {activeTab === 'reviews' && (
                  <div className="animate-fade-in">
                    <div className="flex items-end justify-between mb-12">
                      <h2 className="text-4xl font-black text-fw-dark-blue tracking-tight">{t('details.restaurant.reviewsTitle')}</h2>
                      <ReviewComposer
                        reviewableId={restaurant.id}
                        reviewableType={'App\\Models\\Restaurant'}
                        queryKey={['restaurant', id]}
                        label={t('details.restaurant.reviewLabel')}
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
                          <p className="text-slate-400 font-black uppercase tracking-widest text-xs">{t('details.restaurant.emptyReviews')}</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
            
            <div className="lg:col-span-4">
              <div className="sticky top-32 space-y-8">
                <div id="restaurant-booking-card" className="detail-booking-card relative group">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-fw-green/10 rounded-full blur-3xl group-hover:bg-fw-green/20 transition-all duration-700"></div>
                  
                  <div className="relative z-10">
                    <span className="text-fw-green font-black uppercase tracking-[0.2em] text-[10px] mb-4 block">{t('details.restaurant.reservations')}</span>
                    <h3 className="text-3xl font-black mb-8 leading-tight">{t('details.restaurant.reserveTitle')}</h3>
                    
                    <div className="space-y-4 mb-10">
                       <div className="flex justify-between items-center text-xs font-bold py-2 border-b border-white/5">
                          <span className="text-white/40 uppercase tracking-widest">{t('details.restaurant.openingHours')}</span>
                          <span className="text-white/80 tracking-widest">{restaurant.opening_hours}</span>
                        </div>
                    </div>

                    {bookingError && (
                      <div role="alert" aria-live="assertive" className="mb-6 rounded-2xl border border-rose-400/20 bg-rose-500/10 p-4 text-sm font-bold leading-relaxed text-rose-100">
                        {bookingError}
                      </div>
                    )}
                    <form className="space-y-5 mb-8" onSubmit={handleReservationSubmit} noValidate>
                      <div>
                        <label htmlFor="restaurant-reservation-date" className="text-[10px] font-black text-white/40 uppercase tracking-widest ml-1">
                          {t('details.restaurant.diningDate')}
                        </label>
                        <input
                          id="restaurant-reservation-date"
                          type="date"
                          min={minimumDate}
                          value={reservationDate}
                          onChange={(event) => {
                            setReservationDate(event.target.value);
                            setBookingError('');
                          }}
                          className="mt-2 w-full bg-white/5 border border-white/10 rounded-2xl px-5 py-4 text-sm font-bold outline-none focus:border-fw-green transition-colors"
                          required
                        />
                      </div>
                      <div>
                        <label htmlFor="restaurant-guest-count" className="text-[10px] font-black text-white/40 uppercase tracking-widest ml-1">
                          {t('details.restaurant.guests')}
                        </label>
                        <input
                          id="restaurant-guest-count"
                          type="number"
                          min={1}
                          max={20}
                          value={guestCount}
                          onChange={(event) => {
                            setGuestCount(Math.max(1, Number(event.target.value)));
                            setBookingError('');
                          }}
                          className="mt-2 w-full bg-white/5 border border-white/10 rounded-2xl px-5 py-4 text-sm font-bold outline-none focus:border-fw-green transition-colors"
                          required
                        />
                      </div>
                      <div className="flex items-center justify-between rounded-2xl bg-white/5 p-4 text-xs font-black uppercase tracking-widest">
                        <span className="text-white/40">{t('details.restaurant.depositToday')}</span>
                        <span className="text-fw-green"><Money amountMad={depositTotal} /></span>
                      </div>
                      <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-[10px] font-black uppercase tracking-widest text-white/40">
                        {availabilityQuery.isFetching
                          ? t('details.restaurant.checkingTable')
                          : availabilityQuery.data?.available === false
                            ? availabilityQuery.data.reason
                            : t('details.restaurant.guestRequest', { count: guestCount })}
                      </div>
                      <button
                        type="submit"
                        data-testid="restaurant-booking-submit"
                        disabled={bookingMutation.isPending || availabilityQuery.isFetching || availabilityQuery.data?.available === false}
                        aria-busy={bookingMutation.isPending || availabilityQuery.isFetching}
                        className="btn-primary-premium w-full !rounded-2xl !py-5 shadow-2xl shadow-emerald-500/20 text-center block disabled:opacity-60"
                      >
                        {bookingMutation.isPending ? t('details.common.requesting') : availabilityQuery.data?.available === false ? t('details.common.unavailable') : t('details.restaurant.requestTable')}
                      </button>
                    </form>
                    <BookingTrustPanel
                      settlementLabel={t('details.booking.trustRestaurantSettlement')}
                      subtitle={t('details.booking.trustRestaurantSubtitle')}
                    />
                    
                    <div className="mt-8 space-y-4 pt-8 border-t border-white/5">
                      <div className="flex items-center gap-3 text-fw-green">
                        <Clock size={16} />
                        <span className="text-[10px] font-black uppercase tracking-widest">{t('details.restaurant.currentlyServing')}</span>
                      </div>
                      <div className="flex items-center gap-3 text-white/60">
                        <Check size={16} className="text-fw-green" />
                        <span className="text-[10px] font-black uppercase tracking-widest">{t('details.restaurant.valet')}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="glass-card p-10 relative overflow-hidden group">
                   <div className="relative z-10 text-center">
                    <Check size={32} className="mx-auto mb-6 text-fw-green transition-colors" />
                    <h3 className="text-sm font-black text-fw-dark-blue uppercase tracking-widest mb-4">{t('details.restaurant.partnerReady')}</h3>
                    <p className="text-xs font-bold text-slate-400 leading-relaxed mb-6">{t('details.restaurant.partnerCopy')}</p>
                    <Link to="/contact" className="inline-flex items-center justify-center gap-2 rounded-2xl bg-slate-50 px-5 py-4 text-[10px] font-black uppercase tracking-widest text-slate-500 transition hover:bg-fw-dark-blue hover:text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-fw-green/30">
                      {t('details.restaurant.conciergeInquiry')}
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
      <a href="#restaurant-booking-card" className="mobile-conversion-dock lg:hidden" aria-label={t('details.restaurant.dockAria')}>
        <div className="mobile-booking-dock-grid">
          <div className="mobile-booking-dock-copy">
            <p className="mobile-booking-dock-label">{t('details.restaurant.tableRequest')}</p>
            <p className="mobile-booking-dock-total"><Money amountMad={depositTotal} /></p>
            <p className="mobile-booking-dock-meta">{availabilityQuery.data?.available === false ? t('details.common.unavailable') : t('details.restaurant.tapReserve')}</p>
          </div>
          <span className="mobile-booking-dock-action">{t('details.restaurant.reserve')}</span>
        </div>
      </a>
    </div>
  );
};

export default RestaurantDetails;
