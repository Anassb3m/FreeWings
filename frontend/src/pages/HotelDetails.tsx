import { useState, useEffect, useCallback, useMemo, type FormEvent } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ExternalLink, MapPin, Star, Calendar, Users, Check } from 'lucide-react';
import { useMutation, useQuery } from '@tanstack/react-query';
import apiService from '../services/api';
import { Hotel, Room } from '../types';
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

const HotelDetails = () => {
  const { t } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [mainImage, setMainImage] = useState('');
  const minimumStartDate = useMemo(() => isoDate(new Date(Date.now() + 24 * 60 * 60 * 1000)), []);
  const defaultEndDate = useMemo(() => isoDate(new Date(Date.now() + 3 * 24 * 60 * 60 * 1000)), []);
  const [arrivalDate, setArrivalDate] = useState(minimumStartDate);
  const [departureDate, setDepartureDate] = useState(defaultEndDate);
  const [guestCount, setGuestCount] = useState(2);
  const [selectedRoomId, setSelectedRoomId] = useState<string | null>(null);
  const [bookingError, setBookingError] = useState('');
  
  const { data: hotel, isLoading: loading, isError, error, refetch } = useQuery<Hotel>({
    queryKey: ['hotel', id],
    queryFn: () => id ? apiService.getHotel(id) : Promise.reject('No ID'),
    enabled: !!id
  });

  useEffect(() => {
    if (hotel && hotel.image_urls && hotel.image_urls.length > 0) {
      setMainImage(hotel.image_urls[0]);
    }
  }, [hotel]);

  const handleImageChange = useCallback((image: string) => {
    setMainImage(image);
  }, []);

  const handleTabChange = useCallback((tab: string) => {
    setActiveTab(tab);
  }, []);

  const nights = useMemo(() => {
    const start = new Date(arrivalDate);
    const end = new Date(departureDate);
    const diff = Math.round((end.getTime() - start.getTime()) / (24 * 60 * 60 * 1000));

    return Math.max(1, diff);
  }, [arrivalDate, departureDate]);
  const selectedRoom = useMemo(
    () => hotel?.rooms?.find((room) => room.id === selectedRoomId) ?? null,
    [hotel?.rooms, selectedRoomId]
  );
  const selectedBookable = selectedRoom ?? hotel ?? null;
  const selectedBookableType = selectedRoom ? 'App\\Models\\Room' : 'App\\Models\\Hotel';
  const availabilityQuery = useBookingAvailability({
    bookableId: selectedBookable?.id,
    bookableType: selectedBookableType,
    startDate: arrivalDate,
    endDate: departureDate,
    guestsCount: guestCount,
    enabled: Boolean(hotel && selectedBookable && arrivalDate && departureDate),
  });

  useEffect(() => {
    if (!hotel || !selectedRoomId) {
      return;
    }

    if (!hotel.rooms?.some((room) => room.id === selectedRoomId)) {
      setSelectedRoomId(null);
    }
  }, [hotel, selectedRoomId]);

  useEffect(() => {
    if (!selectedRoom) {
      return;
    }

    setGuestCount((currentGuests) => Math.min(currentGuests, Math.max(1, selectedRoom.capacity || 1)));
  }, [selectedRoom]);

  const selectRoomForBooking = useCallback((room: Room) => {
    setSelectedRoomId(room.id);
    setBookingError('');
    setGuestCount((currentGuests) => Math.min(currentGuests, Math.max(1, room.capacity || 1)));
    window.requestAnimationFrame(() => {
      document.getElementById('hotel-booking-card')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }, []);

  const bookingMutation = useMutation({
    mutationFn: () => {
      if (!hotel) {
        throw new Error(t('details.hotel.notAvailable'));
      }

      return apiService.createBooking({
        bookable_id: selectedBookable.id,
        bookable_type: selectedRoom ? 'App\\Models\\Room' : 'App\\Models\\Hotel',
        start_date: arrivalDate,
        end_date: departureDate,
        guests_count: guestCount,
      });
    },
    onSuccess: () => {
      setBookingError('');
      toast.success(t('details.hotel.success'));
      navigate('/user', {
        state: {
          bookingConfirmed: {
            type: 'hotel',
            title: selectedRoom ? `${hotel?.name} · ${selectedRoom.name}` : hotel?.name,
            date: arrivalDate,
            endDate: departureDate,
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
      toast.info(t('details.hotel.login'));
      navigate('/auth/login');
      return;
    }

    if (!arrivalDate || !departureDate || new Date(departureDate) <= new Date(arrivalDate)) {
      setBookingError(t('details.hotel.invalidDates'));
      return;
    }

    if (availabilityQuery.data && !availabilityQuery.data.available) {
      setBookingError(availabilityQuery.data.reason || t('details.hotel.dateUnavailable'));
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
            <p className="mb-3 text-sm font-black uppercase tracking-[0.22em] text-fw-green">{t('details.hotel.loadingEyebrow')}</p>
            <h1 className="text-4xl font-black leading-tight text-fw-dark-blue md:text-6xl">
              {t('details.hotel.loadingTitle')}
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

  if (isError || !hotel) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-6 py-24">
        <StateBlock
          variant={isError ? 'error' : 'empty'}
          eyebrow={t('details.hotel.errorEyebrow')}
          title={isError ? t('details.hotel.errorTitle') : t('details.hotel.emptyTitle')}
          description={isError && error instanceof Error ? error.message : t('details.hotel.emptyDescription')}
          actionLabel={isError ? t('details.common.tryAgain') : t('details.hotel.browse')}
          onAction={() => {
            if (isError) {
              refetch();
            } else {
              navigate('/hotels');
            }
          }}
        />
      </div>
    );
  }

  const images = hotel.image_urls || [];
  const amenities = hotel.amenities || [];
  const rooms = hotel.rooms || [];
  const reviews = hotel.reviews || [];
  const selectedNightlyRate = Number((selectedRoom?.price ?? hotel.price) || 0);
  const selectedCapacity = Math.max(1, selectedRoom?.capacity ?? 12);
  const bookingTotal = selectedNightlyRate * nights;
  const quotedTotal = availabilityQuery.data?.total_price ?? bookingTotal;
  const remainingGuests = availabilityQuery.data?.capacity.remaining_guests;
  const quoteUnavailable = availabilityQuery.data?.available === false;
  const hotelMapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(hotel.address || hotel.name)}`;
  const hotelSchema = {
    '@context': 'https://schema.org',
    '@type': 'Hotel',
    name: hotel.name,
    description: hotel.description,
    image: images,
    address: hotel.address,
    aggregateRating: {
      '@type': 'AggregateRating',
      ratingValue: hotel.rating,
      reviewCount: reviews.length,
      bestRating: 5,
      worstRating: 1,
    },
    priceRange: hotel.price ? `${hotel.price} MAD` : undefined,
  };

  return (
    <div className="detail-page-main">
      <SEOHead
        title={hotel.name}
        description={hotel.description}
        image={images[0]}
        url={`/hotels/${hotel.id}`}
        schema={hotelSchema}
      />
      {/* Elite Hero Section */}
      <div className="detail-hero">
        <ResilientImage
          src={mainImage || images[0]}
          alt={hotel.name}
          className="detail-hero-image"
          width={1200}
          height={800}
          loading="eager"
          decoding="sync"
          fallbackLabel={t('details.hotel.fallbackLabel')}
          fallbackKicker={t('details.hotel.fallbackKicker')}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/40 to-transparent"></div>
        
        <div className="detail-hero-body">
          <div className="max-w-4xl animate-fade-in">
            <nav className="detail-breadcrumbs">
              <Link to="/" className="hover:text-fw-green transition-colors">{t('details.common.home')}</Link>
              <span className="w-1 h-1 rounded-full bg-white/30"></span>
              <Link to="/hotels" className="hover:text-fw-green transition-colors">{t('details.hotel.breadcrumb')}</Link>
              <span className="w-1 h-1 rounded-full bg-white/30"></span>
              <span className="truncate text-white">{hotel.name}</span>
            </nav>
            
            <h1 className="detail-title">
              {hotel.name}
            </h1>
            
            <div className="detail-meta-row">
              <div className="flex items-center gap-2">
                <div className="detail-meta-icon text-fw-accent">
                  <Star size={20} className="fill-fw-accent" />
                </div>
                <span className="text-base sm:text-xl">{hotel.rating} <span className="text-xs font-medium text-white/40 sm:text-sm">({reviews.length} {t('details.common.reviews')})</span></span>
              </div>
              <div className="hidden h-8 w-[1px] bg-white/20 sm:block"></div>
              <div className="flex items-center gap-3">
                <MapPin size={18} className="text-fw-green" />
                <span className="line-clamp-1 text-sm sm:text-lg">{hotel.address}</span>
              </div>
            </div>
            <FavoriteButton
              favorableId={hotel.id}
              favorableType="Hotel"
              label={hotel.name}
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
                    alt={t('details.common.galleryAlt', { name: hotel.name, index: index + 1 })}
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
                {['overview', 'rooms', 'reviews'].map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    data-testid={`hotel-tab-${tab}`}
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
                    <h2 className="detail-section-title">{t('details.hotel.sectionTitle')}</h2>
                    <div className="prose prose-slate prose-lg max-w-none text-slate-600 font-medium leading-relaxed mb-12">
                      <p>{hotel.description}</p>
                    </div>
                    
                    <h3 className="text-xl font-black text-fw-dark-blue uppercase tracking-widest mb-8">{t('details.hotel.amenitiesTitle')}</h3>
                    <div className="grid grid-cols-1 gap-5 border-t border-slate-100 pt-8 sm:grid-cols-2 md:grid-cols-3 md:gap-8">
                      {amenities.map((amenity, index) => (
                        <div key={index} className="flex items-center gap-4">
                          <div className="w-8 h-8 rounded-xl bg-fw-green/5 flex items-center justify-center text-fw-green">
                            <Check size={14} />
                          </div>
                          <span className="text-slate-600 font-bold text-sm tracking-tight">{amenity}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                
                {activeTab === 'rooms' && (
                  <div className="animate-fade-in space-y-10">
                    <h2 className="text-4xl font-black text-fw-dark-blue mb-12 tracking-tight">{t('details.hotel.roomsTitle')}</h2>
                    {rooms.length > 0 ? rooms.map((room) => {
                      const isSelectedRoom = selectedRoomId === room.id;

                      return (
                      <div
                        key={room.id}
                        className={`group rounded-2xl p-5 transition-all duration-500 glass hover:shadow-2xl hover:shadow-emerald-500/5 sm:p-8 lg:rounded-[3rem] ${
                          isSelectedRoom ? 'border-fw-green shadow-2xl shadow-emerald-500/10' : 'border-slate-100'
                        }`}
                      >
                        <div className="flex flex-col gap-6 md:flex-row md:gap-10">
                          <div className="aspect-video overflow-hidden rounded-2xl shadow-xl md:w-2/5 lg:rounded-[2.5rem]">
                            <ResilientImage
                              src={room.image_url}
                              alt={room.name} 
                              className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-110"
                              fallbackLabel="Suite"
                              fallbackKicker="Room"
                            />
                          </div>
                          <div className="md:w-3/5 flex flex-col justify-center">
                            <span className="mb-2 text-[10px] font-black uppercase tracking-widest text-fw-green">{t('details.hotel.space', { size: room.size })}</span>
                            <div className="flex flex-wrap items-center gap-3 mb-4">
                              <h3 className="text-2xl font-black text-fw-dark-blue sm:text-3xl">{room.name}</h3>
                              {isSelectedRoom && (
                                <span className="rounded-full bg-fw-green/10 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-fw-green">
                                  {t('details.hotel.selected')}
                                </span>
                              )}
                            </div>
                            <p className="text-slate-500 font-medium leading-relaxed mb-8">{room.description}</p>
                            
                            <div className="flex flex-wrap gap-4 mb-8">
                              {room.amenities.slice(0, 4).map((amenity, index) => (
                                <span key={index} className="px-3 py-1 bg-slate-50 rounded-lg text-[10px] font-black uppercase tracking-widest text-slate-400 border border-slate-100">
                                  {amenity}
                                </span>
                              ))}
                            </div>

                            <div className="flex items-center justify-between pt-6 border-t border-slate-50">
                              <div className="flex flex-col">
                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{t('details.hotel.perNight')}</span>
                                <span className="text-2xl font-black text-fw-dark-blue"><Money amountMad={room.price} /></span>
                              </div>
                              <button
                                type="button"
                                data-testid="select-room-button"
                                aria-pressed={isSelectedRoom}
                                onClick={() => selectRoomForBooking(room)}
                                className={`btn-primary-premium !py-3 !px-8 !rounded-2xl !text-[10px] ${
                                  isSelectedRoom ? 'ring-4 ring-fw-green/20' : ''
                                }`}
                              >
                                {isSelectedRoom ? t('details.hotel.suiteSelected') : t('details.hotel.reserveSuite')}
                              </button>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                    }) : (
                      <div className="text-center py-20 bg-slate-50 rounded-[2.5rem] border border-dashed border-slate-200">
                        <p className="text-slate-400 font-black uppercase tracking-widest text-xs">{t('details.hotel.noSuites')}</p>
                      </div>
                    )}
                  </div>
                )}
                
                {activeTab === 'reviews' && (
                  <div className="animate-fade-in">
                    <div className="flex items-end justify-between mb-12">
                      <h2 className="text-4xl font-black text-fw-dark-blue tracking-tight">{t('details.hotel.reviewsTitle')}</h2>
                      <ReviewComposer
                        reviewableId={hotel.id}
                        reviewableType={'App\\Models\\Hotel'}
                        queryKey={['hotel', id]}
                        label={t('details.hotel.reviewLabel')}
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
                          <p className="text-slate-400 font-black uppercase tracking-widest text-xs">{t('details.hotel.emptyReviews')}</p>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
            
            <div className="lg:col-span-4">
              <div className="sticky top-32 space-y-8">
                <div id="hotel-booking-card" className="detail-booking-card group">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-fw-green/10 rounded-full blur-3xl group-hover:bg-fw-green/20 transition-all duration-700"></div>
                  
                  <div className="relative z-10">
                    <span className="text-fw-green font-black uppercase tracking-[0.2em] text-[10px] mb-4 block">
                      {selectedRoom ? t('details.hotel.selectedSuite') : t('details.hotel.exclusiveRate')}
                    </span>
                    {selectedRoom && (
                      <div className="mb-6 rounded-2xl border border-white/10 bg-white/5 p-4">
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <p className="text-sm font-black text-white">{selectedRoom.name}</p>
                            <p className="mt-1 text-[10px] font-bold uppercase tracking-widest text-white/40">
                              {t('details.hotel.upToGuests', { count: selectedCapacity })}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setSelectedRoomId(null)}
                            className="text-[10px] font-black uppercase tracking-widest text-fw-green hover:text-white"
                          >
                            {t('details.hotel.clear')}
                          </button>
                        </div>
                      </div>
                    )}
                    <div className="flex items-baseline gap-2 mb-8">
                      <span className="text-5xl font-black text-white"><Money amountMad={selectedNightlyRate} /></span>
                      <span className="text-white/40 text-sm font-bold uppercase tracking-widest">{t('details.hotel.perNightShort')}</span>
                    </div>
                    
                    {bookingError && (
                      <div role="alert" aria-live="assertive" className="mb-6 rounded-2xl border border-rose-400/20 bg-rose-500/10 p-4 text-sm font-bold leading-relaxed text-rose-100">
                        {bookingError}
                      </div>
                    )}
                    <form className="space-y-6 mb-10" onSubmit={handleBookingSubmit} noValidate>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="flex flex-col gap-2">
                          <label htmlFor="hotel-arrival-date" className="text-[10px] font-black text-white/40 uppercase tracking-widest ml-1">{t('details.hotel.arrival')}</label>
                          <div className="glass p-4 rounded-2xl border-white/10 flex items-center justify-between">
                            <input
                              id="hotel-arrival-date"
                              type="date"
                              min={minimumStartDate}
                              value={arrivalDate}
                              onChange={(event) => {
                                setArrivalDate(event.target.value);
                                setBookingError('');
                              }}
                              className="w-full bg-transparent text-[10px] font-bold text-white outline-none [color-scheme:dark]"
                              required
                            />
                            <Calendar size={14} className="text-fw-green" />
                          </div>
                        </div>
                        <div className="flex flex-col gap-2">
                          <label htmlFor="hotel-departure-date" className="text-[10px] font-black text-white/40 uppercase tracking-widest ml-1">{t('details.hotel.departure')}</label>
                          <div className="glass p-4 rounded-2xl border-white/10 flex items-center justify-between">
                            <input
                              id="hotel-departure-date"
                              type="date"
                              min={arrivalDate || minimumStartDate}
                              value={departureDate}
                              onChange={(event) => {
                                setDepartureDate(event.target.value);
                                setBookingError('');
                              }}
                              className="w-full bg-transparent text-[10px] font-bold text-white outline-none [color-scheme:dark]"
                              required
                            />
                            <Calendar size={14} className="text-fw-green" />
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-col gap-2">
                        <label htmlFor="hotel-guest-count" className="text-[10px] font-black text-white/40 uppercase tracking-widest ml-1">{t('details.hotel.guests')}</label>
                        <div className="glass p-4 rounded-2xl border-white/10 flex items-center justify-between group-hover:bg-white/5 transition-all">
                          <input
                            id="hotel-guest-count"
                            type="number"
                            min={1}
                            max={selectedCapacity}
                            value={guestCount}
                            onChange={(event) => {
                              const nextGuests = Math.max(1, Number(event.target.value));
                              setGuestCount(Math.min(nextGuests, selectedCapacity));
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
                          <span>{t('details.hotel.nights', { count: nights })} x <Money amountMad={selectedNightlyRate} /></span>
                          <span><Money amountMad={quotedTotal} /></span>
                        </div>
                        <div className="mt-3 text-[10px] font-black uppercase tracking-widest text-white/40">
                          {availabilityQuery.isFetching
                            ? t('details.common.checkingAvailability')
                            : quoteUnavailable
                              ? availabilityQuery.data?.reason
                              : selectedRoom
                                ? t('details.hotel.suiteAvailable')
                                : remainingGuests === null || remainingGuests === undefined
                                  ? t('details.common.availableByRequest')
                                  : t('details.hotel.capacityRemaining', { count: remainingGuests })}
                        </div>
                      </div>
                      <button
                        type="submit"
                        data-testid="hotel-booking-submit"
                        disabled={bookingMutation.isPending || availabilityQuery.isFetching || quoteUnavailable}
                        aria-busy={bookingMutation.isPending || availabilityQuery.isFetching}
                        className="btn-primary-premium w-full !rounded-2xl !py-5 shadow-2xl shadow-emerald-500/20 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {bookingMutation.isPending ? t('details.common.requesting') : quoteUnavailable ? t('details.common.unavailable') : selectedRoom ? t('details.hotel.requestSuite') : t('details.hotel.selectSuiteFirst')}
                      </button>
                    </form>
                    <BookingTrustPanel
                      settlementLabel={t('details.booking.trustStaySettlement')}
                      subtitle={t('details.booking.trustStaySubtitle')}
                    />
                    
                    <div className="mt-8 space-y-4 pt-8 border-t border-white/5">
                      <div className="flex items-center gap-3 text-fw-green">
                        <Check size={16} />
                        <span className="text-[10px] font-black uppercase tracking-widest">{t('details.hotel.noPrepayment')}</span>
                      </div>
                      <div className="flex items-center gap-3 text-white/60">
                        <Star size={16} className="text-fw-accent fill-fw-accent" />
                        <span className="text-[10px] font-black uppercase tracking-widest">{t('details.hotel.memberRate')}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="glass-card p-10 relative overflow-hidden group">
                   <div className="relative z-10 text-center">
                    <MapPin size={32} className="mx-auto mb-6 text-slate-300 group-hover:text-fw-green transition-colors" />
                    <h3 className="text-sm font-black text-fw-dark-blue uppercase tracking-widest mb-4">{t('details.hotel.location')}</h3>
                    <p className="text-xs font-bold text-slate-400 leading-relaxed mb-6">{hotel.address}</p>
                    <a
                      href={hotelMapsUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex min-h-10 min-w-10 items-center justify-center gap-2 rounded-xl px-4 text-[10px] font-black uppercase tracking-widest text-fw-green transition-colors hover:bg-slate-50 hover:text-fw-dark-blue focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-fw-green/30"
                    >
                      {t('details.hotel.viewMap')} <ExternalLink size={12} />
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <a href="#hotel-booking-card" className="mobile-conversion-dock lg:hidden" aria-label={t('details.hotel.dockAria')}>
        <div className="mobile-booking-dock-grid">
          <div className="mobile-booking-dock-copy">
            <p className="mobile-booking-dock-label">{selectedRoom ? selectedRoom.name : t('details.hotel.liveStayQuote')}</p>
            <p className="mobile-booking-dock-total"><Money amountMad={quotedTotal} /></p>
            <p className="mobile-booking-dock-meta">{quoteUnavailable ? t('details.common.unavailable') : t('details.hotel.tapConfigure')}</p>
          </div>
          <span className="mobile-booking-dock-action">{t('details.common.book')}</span>
        </div>
      </a>
    </div>
  );
};

export default HotelDetails;
