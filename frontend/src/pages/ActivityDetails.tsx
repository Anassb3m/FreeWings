import { useMemo, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Calendar, Clock, MapPin, Star, Users } from 'lucide-react';
import { useMutation, useQuery } from '@tanstack/react-query';
import apiService from '../services/api';
import SEOHead from '../components/common/SEOHead';
import StateBlock from '../components/common/StateBlock';
import ReviewComposer from '../components/common/ReviewComposer';
import FavoriteButton from '../components/common/FavoriteButton';
import { Skeleton } from '../components/ui/skeleton';
import { useAuth } from '../context/AuthContext';
import { toast } from 'sonner';
import { useTranslation } from 'react-i18next';
import type { Activity } from '../types';
import { useBookingAvailability } from '../hooks/useBookingAvailability';
import BookingTrustPanel from '../components/common/BookingTrustPanel';
import ResilientImage from '../components/common/ResilientImage';
import Money from '../components/common/Money';

const isoDate = (date: Date) => date.toISOString().slice(0, 10);

const ActivityDetails = () => {
  const { t } = useTranslation();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const minimumDate = useMemo(() => isoDate(new Date(Date.now() + 24 * 60 * 60 * 1000)), []);
  const [bookingDate, setBookingDate] = useState(minimumDate);
  const [guestCount, setGuestCount] = useState(2);
  const [bookingError, setBookingError] = useState('');

  const { data: activity, isLoading, isError, error, refetch } = useQuery<Activity>({
    queryKey: ['activity', id],
    queryFn: () => id ? apiService.getActivity(id) : Promise.reject(new Error(t('details.activity.missingId'))),
    enabled: Boolean(id),
  });
  const availabilityQuery = useBookingAvailability({
    bookableId: activity?.id,
    bookableType: 'App\\Models\\Activity',
    startDate: bookingDate,
    guestsCount: guestCount,
    enabled: Boolean(activity),
  });

  const bookingMutation = useMutation({
    mutationFn: () => {
      if (!activity) {
        throw new Error(t('details.activity.notAvailable'));
      }

      return apiService.createBooking({
        bookable_id: activity.id,
        bookable_type: 'App\\Models\\Activity',
        start_date: bookingDate,
        guests_count: guestCount,
      });
    },
    onSuccess: () => {
      setBookingError('');
      toast.success(t('details.activity.success'));
      navigate('/user', {
        state: {
          bookingConfirmed: {
            type: 'activity',
            title: activity?.title,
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
      toast.info(t('details.activity.login'));
      navigate('/auth/login');
      return;
    }

    if (!bookingDate || guestCount < 1) {
      setBookingError(t('details.booking.chooseDateGuests'));
      return;
    }

    if (availabilityQuery.data && !availabilityQuery.data.available) {
      setBookingError(availabilityQuery.data.reason || t('details.activity.dateUnavailable'));
      return;
    }

    setBookingError('');
    bookingMutation.mutate();
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-50 px-6 py-32 dark:bg-slate-950">
        <div className="mx-auto max-w-7xl space-y-10">
          <div className="max-w-3xl">
            <p className="mb-3 text-sm font-black uppercase tracking-[0.22em] text-fw-green">{t('details.activity.loadingEyebrow')}</p>
            <h1 className="text-4xl font-black leading-tight text-fw-dark-blue dark:text-white md:text-6xl">
              {t('details.activity.loadingTitle')}
            </h1>
          </div>
          <Skeleton className="h-[55vh] w-full rounded-[3rem]" />
          <Skeleton className="h-56 w-full rounded-[2rem]" />
        </div>
      </div>
    );
  }

  if (isError || !activity) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-6 dark:bg-slate-950">
        <StateBlock
          variant={isError ? 'error' : 'empty'}
          eyebrow={t('details.activity.errorEyebrow')}
          title={isError ? t('details.activity.errorTitle') : t('details.activity.emptyTitle')}
          description={isError && error instanceof Error ? error.message : t('details.activity.emptyDescription')}
          actionLabel={isError ? t('details.common.tryAgain') : t('details.activity.browse')}
          onAction={() => {
            if (isError) {
              refetch();
            } else {
              navigate('/search');
            }
          }}
        />
      </div>
    );
  }

  const image = activity.image_urls?.[0];
  const reviews = activity.reviews || [];
  const durationHours = activity.duration_minutes ? Math.max(1, Math.round(activity.duration_minutes / 60)) : null;
  const bookingTotal = Number(activity.price || 0) * guestCount;
  const quotedTotal = availabilityQuery.data?.total_price ?? bookingTotal;
  const remainingGuests = availabilityQuery.data?.capacity.remaining_guests;
  const quoteUnavailable = availabilityQuery.data?.available === false;
  const activitySchema = {
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: activity.title,
    description: activity.description,
    image,
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    eventStatus: 'https://schema.org/EventScheduled',
    startDate: bookingDate,
    offers: {
      '@type': 'Offer',
      price: Number(activity.price || 0),
      priceCurrency: 'MAD',
      availability: quoteUnavailable ? 'https://schema.org/SoldOut' : 'https://schema.org/InStock',
    },
  };

  return (
    <div className="detail-page-main mobile-safe-bottom dark:bg-slate-950">
      <SEOHead
        title={activity.title}
        description={activity.description || t('details.activity.seoFallback', { title: activity.title })}
        image={image}
        url={`/activities/${activity.id}`}
        schema={activitySchema}
      />

      <section className="detail-hero">
        <ResilientImage
          src={image}
          alt={activity.title}
          width={1200}
          height={800}
          loading="eager"
          decoding="sync"
          className="detail-hero-image"
          fallbackLabel={t('details.activity.fallbackLabel')}
          fallbackKicker={t('details.activity.fallbackKicker')}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/45 to-transparent" />
        <div className="detail-hero-body">
          <nav className="detail-breadcrumbs">
            <Link to="/" className="transition hover:text-fw-green">{t('details.common.home')}</Link>
            <span className="h-1 w-1 rounded-full bg-white/30" />
            <Link to="/search" className="transition hover:text-fw-green">{t('details.activity.breadcrumb')}</Link>
            <span className="h-1 w-1 rounded-full bg-white/30" />
            <span className="truncate text-white">{activity.category || t('details.activity.activityFallback')}</span>
          </nav>
          <h1 className="detail-title max-w-5xl">
            {activity.title}
          </h1>
          <div className="detail-meta-row">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 backdrop-blur">
              <Star size={16} className="fill-fw-accent text-fw-accent" /> {activity.rating ?? 0}
            </span>
            {durationHours && (
              <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 backdrop-blur">
                <Clock size={16} className="text-fw-green" /> {durationHours}h
              </span>
            )}
            {activity.destination?.name && (
              <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2 backdrop-blur">
                <MapPin size={16} className="text-fw-green" /> {activity.destination.name}
              </span>
            )}
          </div>
          <FavoriteButton
            favorableId={activity.id}
            favorableType="Activity"
            label={activity.title}
            variant="inline"
            className="mt-8 border-white/30 bg-white/15 text-white backdrop-blur-md hover:bg-white hover:text-rose-500"
          />
        </div>
      </section>

      <section className="detail-floating-section">
        <div className="mx-auto max-w-7xl detail-layout-grid">
        <article className="detail-panel lg:col-span-8">
          <p className="mb-4 text-[10px] font-black uppercase tracking-[0.3em] text-fw-green">{t('details.activity.curated')}</p>
          <h2 className="mb-6 text-3xl font-black text-fw-dark-blue dark:text-white">{t('details.activity.expect')}</h2>
          <p className="text-lg font-medium leading-relaxed text-slate-600 dark:text-slate-300">
            {activity.description || t('details.activity.descriptionFallback')}
          </p>

          <div className="mt-12 border-t border-slate-100 pt-10 dark:border-white/10">
            <div className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="mb-2 text-[10px] font-black uppercase tracking-[0.3em] text-fw-green">{t('details.activity.feedback')}</p>
                <h2 className="text-3xl font-black text-fw-dark-blue dark:text-white">{t('details.activity.reviewsTitle')}</h2>
              </div>
              <ReviewComposer
                reviewableId={activity.id}
                reviewableType={'App\\Models\\Activity'}
                queryKey={['activity', id]}
                label={t('details.activity.reviewLabel')}
              />
            </div>
            <div className="space-y-5">
              {reviews.length > 0 ? reviews.map((review) => (
                <div key={review.id} className="rounded-[2rem] border border-slate-100 bg-white/60 p-6 dark:border-white/10 dark:bg-white/5">
                  <div className="mb-3 flex items-center justify-between gap-4">
                    <p className="text-xs font-black uppercase tracking-widest text-fw-dark-blue dark:text-white">{review.user_name}</p>
                    <div className="flex gap-1">
                      {[...Array(5)].map((_, index) => (
                        <Star key={index} size={11} className={index < review.rating ? 'fill-fw-accent text-fw-accent' : 'text-slate-300'} />
                      ))}
                    </div>
                  </div>
                  <p className="font-medium italic leading-relaxed text-slate-500 dark:text-slate-300">"{review.comment}"</p>
                </div>
              )) : (
                <div className="rounded-[2rem] border border-dashed border-slate-200 bg-slate-50 py-12 text-center dark:border-white/10 dark:bg-white/5">
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">{t('details.activity.emptyReviews')}</p>
                </div>
              )}
            </div>
          </div>
        </article>

        <aside id="activity-booking-card" className="glass-card h-fit scroll-mt-28 p-8 lg:col-span-4">
          <div className="mb-8">
            <p className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400">{t('details.activity.from')}</p>
            <p className="mt-2 text-4xl font-black text-fw-dark-blue dark:text-white">
              {activity.price ? <Money amountMad={activity.price} /> : t('details.activity.onRequest')}
            </p>
          </div>
          {bookingError && (
            <div role="alert" aria-live="assertive" className="mb-6 rounded-2xl border border-rose-100 bg-rose-50 p-4 text-sm font-bold text-rose-600">
              {bookingError}
            </div>
          )}
          <form className="mb-8 space-y-4 border-t border-slate-100 pt-8 dark:border-white/10" onSubmit={handleBookingSubmit} noValidate>
            <div>
              <label htmlFor="activity-booking-date" className="mb-2 block text-[10px] font-black uppercase tracking-[0.25em] text-slate-400">
                {t('details.activity.date')}
              </label>
              <div className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-white/70 px-4 py-3 dark:border-white/10 dark:bg-slate-900/70">
                <input
                  id="activity-booking-date"
                  type="date"
                  min={minimumDate}
                  value={bookingDate}
                  onChange={(event) => {
                    setBookingDate(event.target.value);
                    setBookingError('');
                  }}
                  className="w-full bg-transparent text-sm font-bold text-slate-700 outline-none dark:text-white"
                  required
                />
                <Calendar size={18} className="text-fw-green" />
              </div>
            </div>
            <div>
              <label htmlFor="activity-guest-count" className="mb-2 block text-[10px] font-black uppercase tracking-[0.25em] text-slate-400">
                {t('details.activity.guests')}
              </label>
              <div className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-white/70 px-4 py-3 dark:border-white/10 dark:bg-slate-900/70">
                <input
                  id="activity-guest-count"
                  type="number"
                  min={1}
                  max={activity.capacity || 20}
                  value={guestCount}
                  onChange={(event) => {
                    setGuestCount(Math.max(1, Number(event.target.value)));
                    setBookingError('');
                  }}
                  className="w-full bg-transparent text-sm font-bold text-slate-700 outline-none dark:text-white"
                  required
                />
                <Users size={18} className="text-fw-green" />
              </div>
            </div>
            <div className="rounded-2xl bg-slate-50 p-4 text-sm font-bold text-slate-500 dark:bg-white/5 dark:text-slate-300">
              <div className="flex items-center justify-between">
                <span>{guestCount} x <Money amountMad={activity.price || 0} /></span>
                <span className="text-fw-dark-blue dark:text-white"><Money amountMad={quotedTotal} /></span>
              </div>
              <div className="mt-3 text-[10px] font-black uppercase tracking-widest text-slate-400">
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
              data-testid="activity-booking-submit"
              disabled={bookingMutation.isPending || availabilityQuery.isFetching || quoteUnavailable}
              aria-busy={bookingMutation.isPending || availabilityQuery.isFetching}
              className="btn-primary-premium inline-flex w-full justify-center disabled:cursor-not-allowed disabled:opacity-60"
            >
              {bookingMutation.isPending ? t('details.common.requesting') : quoteUnavailable ? t('details.common.unavailable') : t('details.activity.requestActivity')}
            </button>
          </form>
          <BookingTrustPanel
            tone="light"
            settlementLabel={t('details.booking.trustActivitySettlement')}
            subtitle={t('details.booking.trustActivitySubtitle')}
          />
          <div className="mt-8 space-y-4 border-t border-slate-100 pt-8 dark:border-white/10">
            <div className="flex items-center gap-3 text-sm font-bold text-slate-600 dark:text-slate-300">
              <Calendar size={18} className="text-fw-green" /> {t('details.activity.flexible')}
            </div>
            <div className="flex items-center gap-3 text-sm font-bold text-slate-600 dark:text-slate-300">
              <Users size={18} className="text-fw-green" /> {t('details.activity.capacity', { capacity: activity.capacity || t('details.activity.smallGroup') })}
            </div>
            <div className="flex items-center gap-3 text-sm font-bold text-slate-600 dark:text-slate-300">
              <MapPin size={18} className="text-fw-green" /> {activity.destination?.region || activity.category || t('details.activity.morocco')}
            </div>
          </div>
        </aside>
        </div>
      </section>
      <a href="#activity-booking-card" className="mobile-conversion-dock lg:hidden" aria-label={t('details.activity.dockAria')}>
        <div className="mobile-booking-dock-grid">
          <div className="mobile-booking-dock-copy">
            <p className="mobile-booking-dock-label">{t('details.common.liveQuote')}</p>
            <p className="mobile-booking-dock-total"><Money amountMad={quotedTotal} /></p>
            <p className="mobile-booking-dock-meta">{quoteUnavailable ? t('details.common.unavailable') : t('details.activity.tapRequest')}</p>
          </div>
          <span className="mobile-booking-dock-action">{t('details.common.book')}</span>
        </div>
      </a>
    </div>
  );
};

export default ActivityDetails;
