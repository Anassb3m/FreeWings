import { useEffect, useMemo } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { AlertCircle, ArrowRight, CheckCircle, Clock, CreditCard, Lock, RefreshCw, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import SEOHead from '../components/common/SEOHead';
import StateBlock from '../components/common/StateBlock';
import { useAuth } from '../context/AuthContext';
import apiService from '../services/api';
import { Booking } from '../types';
import { errorRequestId, friendlyErrorMessage, paymentSafetyNoteKeys, recoveryTipsForError } from '../lib/ux';

const CHECKOUT_MEMORY_KEY = 'freewings_cmi_checkout';

interface CheckoutMemory {
  order_id?: string;
  booking_id?: string;
  amount?: number;
  created_at?: string;
}

const readCheckoutMemory = (): CheckoutMemory => {
  try {
    return JSON.parse(localStorage.getItem(CHECKOUT_MEMORY_KEY) || '{}') as CheckoutMemory;
  } catch {
    return {};
  }
};

const formatMoney = (value?: number | null) => new Intl.NumberFormat('fr-MA', {
  style: 'currency',
  currency: 'MAD',
  maximumFractionDigits: 0,
}).format(value ?? 0);

const bookingTitle = (booking?: Booking) => {
  const bookable = booking?.bookable as { title?: string; name?: string } | undefined;

  return bookable?.title || bookable?.name || 'FreeWings booking';
};

const statusCopy = (t: ReturnType<typeof useTranslation>['t'], status?: Booking['payment_status'], isFailureReturn = false, virtualResult?: string | null) => {
  if (status === 'paid') {
    return {
      tone: 'success',
      icon: CheckCircle,
      eyebrow: t('payment.return.success.eyebrow'),
      title: t('payment.return.success.title'),
      body: t('payment.return.success.body'),
    } as const;
  }

  if (status === 'refunded') {
    return {
      tone: 'failure',
      icon: RefreshCw,
      eyebrow: t('payment.return.refunded.eyebrow'),
      title: t('payment.return.refunded.title'),
      body: t('payment.return.refunded.body'),
    } as const;
  }

  if (virtualResult === 'cancelled') {
    return {
      tone: 'failure',
      icon: AlertCircle,
      eyebrow: t('payment.return.cancelled.eyebrow'),
      title: t('payment.return.cancelled.title'),
      body: t('payment.return.cancelled.body'),
    } as const;
  }

  if (isFailureReturn) {
    return {
      tone: 'failure',
      icon: AlertCircle,
      eyebrow: t('payment.return.failed.eyebrow'),
      title: t('payment.return.failed.title'),
      body: t('payment.return.failed.body'),
    } as const;
  }

  return {
    tone: 'pending',
    icon: Clock,
    eyebrow: t('payment.return.pending.eyebrow'),
    title: t('payment.return.pending.title'),
    body: t('payment.return.pending.body'),
  } as const;
};

const CmiPaymentReturn = () => {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const { isAuthenticated, loading } = useAuth();
  const { t } = useTranslation();
  const isFailureReturn = location.pathname.includes('/failure');
  const virtualResult = searchParams.get('virtual_result');
  const memory = useMemo(readCheckoutMemory, []);

  const orderId = searchParams.get('oid')
    || searchParams.get('order_id')
    || searchParams.get('OrderId')
    || searchParams.get('orderId')
    || memory.order_id;
  const bookingId = searchParams.get('booking_id') || memory.booking_id;
  const hasLookup = Boolean(orderId || bookingId);

  const { data, isLoading, isFetching, error, refetch } = useQuery({
    queryKey: ['cmiPaymentStatus', orderId, bookingId],
    queryFn: () => apiService.getCmiPaymentStatus({
      ...(orderId ? { order_id: orderId } : {}),
      ...(bookingId ? { booking_id: bookingId } : {}),
    }),
    enabled: !loading && isAuthenticated && hasLookup,
    refetchInterval: (query) => query.state.data?.payment.status === 'unpaid' ? 5000 : false,
  });

  const copy = statusCopy(t, data?.payment.status, isFailureReturn, virtualResult);
  const Icon = copy.icon;
  const isSuccess = copy.tone === 'success';
  const isFailure = copy.tone === 'failure';
  const showSignedOut = !loading && !isAuthenticated;
  const showMissingContext = !loading && isAuthenticated && !hasLookup;
  const errorMessage = error ? friendlyErrorMessage(error, t('payment.return.errorFallback')) : null;
  const statusRequestId = errorRequestId(error);

  useEffect(() => {
    if (data?.payment.status === 'paid' || data?.payment.status === 'refunded') {
      localStorage.removeItem(CHECKOUT_MEMORY_KEY);
    }
  }, [data?.payment.status]);

  return (
    <div className="min-h-screen bg-slate-50 px-6 pb-24 pt-32 dark:bg-slate-950">
      <SEOHead
        title={isFailureReturn ? t('seo.payment.failureTitle') : t('seo.payment.successTitle')}
        description={t('seo.payment.description')}
        url={isFailureReturn ? '/payment/cmi/failure' : '/payment/cmi/success'}
      />

      <section className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-[1.05fr_0.95fr] lg:items-start">
        <div className={`relative overflow-hidden rounded-[2.5rem] p-10 text-white shadow-2xl ${
          isSuccess ? 'bg-fw-green' : isFailure ? 'bg-rose-600' : 'bg-fw-dark-blue'
        }`}>
          <div className="absolute inset-x-0 top-0 h-32 bg-white/10" />
          <div className="relative">
            <div className="mb-8 flex h-16 w-16 items-center justify-center rounded-3xl bg-white/15">
              <Icon size={30} />
            </div>
            <p className="mb-4 text-[10px] font-black uppercase tracking-[0.34em] text-white/70">{copy.eyebrow}</p>
            <h1 className="mb-6 max-w-2xl text-4xl font-black leading-tight tracking-tight md:text-6xl">{copy.title}</h1>
            <p className="max-w-2xl text-base font-bold leading-relaxed text-white/75 md:text-lg">{copy.body}</p>

            <div className="mt-10 grid gap-4 sm:grid-cols-3">
              {[
                { label: t('payment.return.labels.gateway'), value: 'CMI Maroc' },
                { label: t('payment.return.labels.order'), value: data?.payment.order_id || orderId || t('payment.return.labels.pending') },
                { label: t('payment.return.labels.amount'), value: formatMoney(data?.booking.total_price ?? memory.amount) },
              ].map((item) => (
                <div key={item.label} className="rounded-3xl bg-white/10 p-5">
                  <p className="mb-2 text-[10px] font-black uppercase tracking-widest text-white/55">{item.label}</p>
                  <p className="break-words text-sm font-black text-white">{item.value}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        <aside className="space-y-5">
          <div className="glass-card p-8">
            <div className="mb-6 flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-fw-green/10 text-fw-green">
                <CreditCard size={22} />
              </div>
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">{t('payment.return.labels.ledger')}</p>
                <h2 className="text-xl font-black text-fw-dark-blue dark:text-white">{bookingTitle(data?.booking)}</h2>
              </div>
            </div>

            {loading || isLoading ? (
              <StateBlock
                variant="loading"
                eyebrow={t('payment.return.labels.secureCheck')}
                title={t('payment.return.labels.checking')}
                description={t('payment.return.labels.checkingDescription')}
                className="!rounded-3xl !border-slate-100 !bg-slate-50 !p-6 !shadow-none dark:!border-white/10 dark:!bg-white/5"
              />
            ) : showSignedOut ? (
              <StateBlock
                variant="locked"
                eyebrow={t('payment.return.labels.protected')}
                title={t('payment.return.labels.signInTitle')}
                description={t('payment.return.labels.signInDescription')}
                actionLabel={t('nav.signIn')}
                onAction={() => { window.location.href = '/auth/login'; }}
                className="!rounded-3xl !border-slate-100 !bg-slate-50 !p-6 !shadow-none dark:!border-white/10 dark:!bg-white/5"
              />
            ) : showMissingContext ? (
              <StateBlock
                variant="empty"
                eyebrow={t('payment.return.labels.missing')}
                title={t('payment.return.labels.missingTitle')}
                description={t('payment.return.labels.missingDescription')}
                secondaryLabel={t('payment.return.labels.openDashboard')}
                onSecondary={() => { window.location.href = '/user'; }}
                className="!rounded-3xl !border-slate-100 !bg-slate-50 !p-6 !shadow-none dark:!border-white/10 dark:!bg-white/5"
              />
            ) : errorMessage ? (
              <StateBlock
                variant="error"
                eyebrow={t('payment.return.labels.statusUnavailable')}
                title={t('payment.return.labels.verifyFailed')}
                description={errorMessage}
                actionLabel={t('payment.return.labels.retryStatus')}
                onAction={() => refetch()}
                tips={recoveryTipsForError(error)}
                metaLabel={statusRequestId ? t('errors.reference') : undefined}
                metaValue={statusRequestId}
                className="!rounded-3xl !border-rose-100 !bg-rose-50 !p-6 !shadow-none"
              />
            ) : (
              <dl className="space-y-4">
                {[
                  { label: t('payment.return.labels.paymentStatus'), value: data?.payment.status || 'unpaid' },
                  { label: t('payment.return.labels.gatewayStatus'), value: data?.payment.gateway_status || t('payment.return.labels.waiting') },
                  { label: t('payment.return.labels.reference'), value: data?.payment.reference || t('payment.return.labels.notAssigned') },
                  { label: t('payment.return.labels.authorization'), value: data?.payment.authorization_code || t('payment.return.labels.notAssigned') },
                  { label: t('payment.return.labels.latestCallback'), value: data?.payment.latest_event_status || t('payment.return.labels.noCallback') },
                  { label: t('payment.return.labels.virtualResult'), value: virtualResult || t('payment.return.labels.liveGatewayReturn') },
                ].map((item) => (
                  <div key={item.label} className="flex items-start justify-between gap-5 border-b border-slate-100 pb-4 last:border-0 dark:border-white/10">
                    <dt className="text-[10px] font-black uppercase tracking-widest text-slate-400">{item.label}</dt>
                    <dd className="max-w-[13rem] break-words text-right text-sm font-black text-fw-dark-blue dark:text-white">{item.value}</dd>
                  </div>
                ))}
              </dl>
            )}

            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                onClick={() => refetch()}
                disabled={!isAuthenticated || !hasLookup || isFetching}
                className="btn-secondary-premium inline-flex items-center justify-center gap-2 !rounded-2xl disabled:cursor-not-allowed disabled:opacity-50"
              >
                <RefreshCw size={16} className={isFetching ? 'animate-spin' : ''} />
                {t('payment.return.labels.refresh')}
              </button>
              <Link to="/user" className="btn-primary-premium inline-flex items-center justify-center gap-2 !rounded-2xl">
                {t('payment.return.labels.dashboard')} <ArrowRight size={16} />
              </Link>
            </div>
          </div>

          <div className="glass-card p-8">
            <div className="mb-5 flex items-center gap-4">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-fw-dark-blue text-white">
                <ShieldCheck size={22} />
              </div>
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">{t('payment.return.labels.safety')}</p>
                <h2 className="text-lg font-black text-fw-dark-blue dark:text-white">{t('payment.return.labels.noCardData')}</h2>
              </div>
            </div>
            <div className="grid gap-3 text-sm font-bold leading-relaxed text-slate-500 dark:text-slate-300">
              {paymentSafetyNoteKeys.map((noteKey, index) => {
                const NoteIcon = [Lock, Clock, CreditCard][index] ?? ShieldCheck;

                return (
                  <p key={noteKey} className="flex gap-3">
                    <NoteIcon className="mt-0.5 shrink-0 text-fw-green" size={16} />
                    {t(noteKey)}
                  </p>
                );
              })}
            </div>
          </div>
        </aside>
      </section>
    </div>
  );
};

export default CmiPaymentReturn;
