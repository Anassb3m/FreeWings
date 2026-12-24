import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { User, MapPin, Calendar, Star, Settings, LogOut, Trash2, CheckCircle, AlertCircle, ShieldCheck, Mail, LucideIcon, Search, X, ArrowRight, BookmarkCheck, ClipboardCheck, CreditCard, FileCheck2, Gauge, LifeBuoy, Plus, Sparkles, Ban, RotateCcw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext';
import ResilientImage from '../components/common/ResilientImage';

interface Favorite {
  id: string;
  favorableId: string;
  name: string;
  type: string;
  image?: string;
  route: string;
}

interface Review {
  id: string;
  itemName: string;
  itemType: string;
  rating: number;
  comment: string;
  date: string;
}

interface Trip {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  image?: string;
  status: string;
  paymentStatus: string;
  nextAction?: string;
  nextActionLabel?: string;
  timeline?: Array<{
    key: string;
    label: string;
    status: string;
    description: string;
  }>;
  totalPrice: number;
  paymentProvider?: string | null;
  paymentOrderId?: string | null;
  paymentGatewayStatus?: string | null;
  paymentReference?: string | null;
}

interface Listing {
  id: string;
  name: string;
  type: string;
  status: string;
  bookings: number;
  rating: number;
  image?: string;
}

interface Booking {
  id: string;
  tourName: string;
  customerName: string;
  date: string;
  people: number;
  status: string;
  paymentStatus: string;
  totalPrice: number;
  timeline?: ApiBooking['traveler_timeline'];
  paymentOrderId?: string | null;
  paymentGatewayStatus?: string | null;
  paymentReference?: string | null;
}

interface DashboardBookingConfirmation {
  type?: string;
  title?: string;
  date?: string;
  endDate?: string;
  guests?: number;
}

interface DashboardLocationState {
  bookingConfirmed?: DashboardBookingConfirmation;
}

interface AdminListing {
  id: string;
  title: string;
  type: string;
  author: string;
  status: string;
  date?: string;
}

interface MenuItem {
  id: string;
  label: string;
  icon: LucideIcon;
}

interface CommandAction {
  title: string;
  description: string;
  metric: string | number;
  label: string;
  icon: LucideIcon;
  onClick: () => void;
  tone?: 'green' | 'amber' | 'rose' | 'blue' | 'slate';
}

import { useQuery, useMutation, useQueryClient, type QueryKey } from '@tanstack/react-query';
import apiService from '../services/api';
import { toast } from 'sonner';
import { AdminBookingSummary, AdminStats, Booking as ApiBooking, CmiCheckoutPayload, CmiConfiguration, Favorite as ApiFavorite, PaginatedResponse, PaymentEventSummary, PendingListing, ProfessionalProfile, ProfessionalScheduleSlot, Review as ApiReview, Tour, User as ApiUser } from '../types';

const scheduleDays: ProfessionalScheduleSlot['day'][] = [
  'monday',
  'tuesday',
  'wednesday',
  'thursday',
  'friday',
  'saturday',
  'sunday',
];

const commandToneClass: Record<NonNullable<CommandAction['tone']>, string> = {
  green: 'bg-fw-green/10 text-fw-green ring-fw-green/10',
  amber: 'bg-fw-accent/10 text-fw-accent ring-fw-accent/10',
  rose: 'bg-rose-50 text-rose-500 ring-rose-100',
  blue: 'bg-blue-50 text-blue-600 ring-blue-100',
  slate: 'bg-slate-100 text-slate-500 ring-slate-200',
};

const DashboardEmptyState = ({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) => (
  <div className="dashboard-empty-state" role="status" aria-live="polite">
    <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-fw-green/10 text-fw-green shadow-lg shadow-emerald-500/10">
      <Icon size={22} />
    </div>
    <h3 className="text-lg font-black tracking-tight text-fw-dark-blue">{title}</h3>
    <p className="mx-auto mt-3 max-w-md text-sm font-bold leading-relaxed text-slate-500">{description}</p>
    {actionLabel && onAction && (
      <button
        type="button"
        onClick={onAction}
        className="btn-primary-premium mt-6 !rounded-2xl !px-7 !py-3 !text-[10px]"
      >
        {actionLabel}
      </button>
    )}
  </div>
);

const DashboardMedia = ({
  src,
  alt,
  className,
  label = 'FreeWings',
}: {
  src?: string;
  alt: string;
  className: string;
  label?: string;
}) => {
  if (!src) {
    return (
      <div className={`marketplace-media-fallback ${className}`} role="img" aria-label={alt}>
        <span>{label}</span>
      </div>
    );
  }

  return (
    <ResilientImage
      src={src}
      alt={alt}
      className={className}
      loading="lazy"
      width={480}
      height={320}
      fallbackLabel={label || 'FreeWings'}
      fallbackKicker="Morocco"
      timeoutMs={5500}
    />
  );
};

const DashboardDataNotice = ({
  issueCount,
  onRetry,
}: {
  issueCount: number;
  onRetry: () => void;
}) => {
  const { t } = useTranslation();

  if (issueCount === 0) return null;

  return (
    <div className="mb-8 rounded-2xl border border-amber-200 bg-amber-50/90 p-5 shadow-lg shadow-amber-100/40" role="alert">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-amber-600">
            <AlertCircle size={18} aria-hidden="true" />
          </div>
          <div>
            <p className="text-sm font-black text-fw-dark-blue">
              {t('dashboard.empty.dataIssueTitle')}
            </p>
            <p className="mt-1 text-xs font-bold leading-relaxed text-slate-600">
              {t('dashboard.empty.dataIssueDescription', { count: issueCount, plural: issueCount === 1 ? '' : 's' })}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 text-[10px] font-black uppercase tracking-widest text-fw-dark-blue shadow-sm transition hover:text-fw-green"
        >
          <RotateCcw size={14} aria-hidden="true" />
          {t('dashboard.empty.retryData')}
        </button>
      </div>
    </div>
  );
};

const CommandCenter = ({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow: string;
  title: string;
  description: string;
  actions: CommandAction[];
}) => (
  <CommandCenterInner eyebrow={eyebrow} title={title} description={description} actions={actions} />
);

const CommandCenterInner = ({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow: string;
  title: string;
  description: string;
  actions: CommandAction[];
}) => {
  const { t } = useTranslation();

  return (
  <section className="dashboard-command-center glass-card overflow-hidden p-0">
    <div className="grid gap-0 xl:grid-cols-[0.95fr_1.65fr]">
      <div className="relative overflow-hidden bg-fw-dark-blue p-8 text-white md:p-10">
        <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-fw-green/20 to-transparent" />
        <div className="relative">
          <div className="mb-8 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/10 px-4 py-2 text-[10px] font-black uppercase tracking-widest text-white/75">
            <Sparkles size={12} />
            {eyebrow}
          </div>
          <h2 className="max-w-lg text-3xl font-black tracking-tight !text-white md:text-4xl">{title}</h2>
          <p className="mt-4 max-w-xl text-sm font-medium leading-relaxed text-white/70">{description}</p>
        </div>
      </div>
      <div className="grid gap-4 p-5 sm:grid-cols-2 md:p-6">
        {actions.map((action) => (
          <button
            key={action.title}
            type="button"
            onClick={action.onClick}
            className="dashboard-action-card group rounded-2xl border border-slate-100 bg-white p-5 text-left shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-fw-green/30 hover:shadow-xl hover:shadow-slate-200/70"
          >
            <div className="mb-5 flex items-start justify-between gap-4">
              <div className={`flex h-11 w-11 items-center justify-center rounded-2xl ring-1 ${commandToneClass[action.tone || 'green']}`}>
                <action.icon size={18} />
              </div>
              <div className="text-right">
                <p className="text-2xl font-black text-fw-dark-blue">{action.metric}</p>
                <p className="text-[9px] font-black uppercase tracking-widest text-slate-300">{action.label}</p>
              </div>
            </div>
            <h3 className="text-sm font-black tracking-tight text-fw-dark-blue">{action.title}</h3>
            <p className="mt-2 min-h-[40px] text-xs font-semibold leading-relaxed text-slate-500">{action.description}</p>
            <div className="mt-5 flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-fw-green">
              {t('dashboard.command.open')}
              <ArrowRight size={13} className="transition-transform group-hover:translate-x-1" />
            </div>
          </button>
        ))}
      </div>
    </div>
  </section>
  );
};

const BookingLifecycleStrip = ({
  timeline,
  compact = false,
}: {
  timeline?: ApiBooking['traveler_timeline'];
  compact?: boolean;
}) => {
  if (!timeline || timeline.length === 0) return null;

  return (
    <div className={`booking-lifecycle-strip ${compact ? 'mt-3 grid gap-2 md:grid-cols-2' : 'mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-4'}`}>
      {timeline.slice(0, compact ? 3 : 4).map((step) => (
        <div key={step.key} className={`rounded-2xl border px-3 py-3 ${
          step.status === 'complete'
            ? 'border-fw-green/20 bg-fw-green/10'
            : step.status === 'current'
              ? 'border-fw-accent/20 bg-fw-accent/10'
              : step.status === 'blocked'
                ? 'border-rose-100 bg-rose-50'
                : 'border-slate-100 bg-white/70'
        }`}>
          <p className={`text-[9px] font-black uppercase tracking-widest ${
            step.status === 'complete'
              ? 'text-fw-green'
              : step.status === 'current'
                ? 'text-fw-accent'
                : step.status === 'blocked'
                  ? 'text-rose-500'
                  : 'text-slate-300'
          }`}>
            {step.status}
          </p>
          <p className="mt-1 text-xs font-black text-fw-dark-blue">{step.label}</p>
          <p className="mt-1 line-clamp-2 text-[10px] font-semibold leading-4 text-slate-400">{step.description}</p>
        </div>
      ))}
    </div>
  );
};

const Dashboard = () => {
  const dashboardWorkspaceRef = useRef<HTMLElement>(null);
  const [activeTab, setActiveTab] = useState('profile');
  const [adminUserSearch, setAdminUserSearch] = useState('');
  const [adminUserRoleFilter, setAdminUserRoleFilter] = useState<'all' | 'traveler' | 'professional' | 'admin'>('all');
  const [adminUserStatusFilter, setAdminUserStatusFilter] = useState<'all' | 'active' | 'suspended'>('all');
  const [adminReviewSearch, setAdminReviewSearch] = useState('');
  const [adminReviewTypeFilter, setAdminReviewTypeFilter] = useState<'all' | 'destination' | 'hotel' | 'restaurant' | 'tour' | 'activity'>('all');
  const [adminReviewRatingFilter, setAdminReviewRatingFilter] = useState<'all' | '1' | '2' | '3' | '4' | '5'>('all');
  const [adminBookingStatusFilter, setAdminBookingStatusFilter] = useState<'all' | 'pending' | 'confirmed' | 'cancelled' | 'completed' | 'rejected'>('all');
  const [adminBookingPaymentFilter, setAdminBookingPaymentFilter] = useState<'all' | 'unpaid' | 'paid' | 'refunded'>('all');

  useEffect(() => {
    const workspace = dashboardWorkspaceRef.current;
    if (!workspace) return;

    const decorateResponsiveTables = () => {
      workspace.querySelectorAll('table').forEach((table) => {
        const labels = Array.from(table.querySelectorAll('thead th')).map((header) => (
          header.textContent?.replace(/\s+/g, ' ').trim() || 'Details'
        ));

        table.querySelectorAll('tbody tr').forEach((row) => {
          Array.from(row.children).forEach((cell, index) => {
            if (cell instanceof HTMLTableCellElement && !cell.hasAttribute('colspan')) {
              cell.dataset.label = labels[index] || 'Details';
            }
          });
        });
      });
    };

    decorateResponsiveTables();
    const observer = new MutationObserver(decorateResponsiveTables);
    observer.observe(workspace, { childList: true, subtree: true });

    return () => observer.disconnect();
  }, []);
  const [adminBookingSearch, setAdminBookingSearch] = useState('');
  const [adminBookingStartFrom, setAdminBookingStartFrom] = useState('');
  const [adminBookingStartTo, setAdminBookingStartTo] = useState('');
  const [adminBookingMinTotal, setAdminBookingMinTotal] = useState('');
  const [adminBookingMaxTotal, setAdminBookingMaxTotal] = useState('');
  const [adminPaymentSearch, setAdminPaymentSearch] = useState('');
  const [adminPaymentStatusFilter, setAdminPaymentStatusFilter] = useState<'all' | 'received' | 'processed' | 'ignored' | 'failed'>('all');
  const [adminPaymentReceivedFrom, setAdminPaymentReceivedFrom] = useState('');
  const [adminPaymentReceivedTo, setAdminPaymentReceivedTo] = useState('');
  const [professionalBookingStatusFilter, setProfessionalBookingStatusFilter] = useState<'all' | 'pending' | 'confirmed' | 'rejected' | 'cancelled'>('all');
  const [professionalBookingPaymentFilter, setProfessionalBookingPaymentFilter] = useState<'all' | 'unpaid' | 'paid' | 'refunded'>('all');
  const [professionalBookingSearch, setProfessionalBookingSearch] = useState('');
  const [selectedProfessionalBookingIds, setSelectedProfessionalBookingIds] = useState<string[]>([]);
  const [selectedAdminBookingIds, setSelectedAdminBookingIds] = useState<string[]>([]);
  const [selectedPendingListingIds, setSelectedPendingListingIds] = useState<string[]>([]);
  const [cmiReplayBookingId, setCmiReplayBookingId] = useState('');
  const [cmiReplayScenario, setCmiReplayScenario] = useState<'approved' | 'declined' | 'authentication_failed'>('approved');
  const [cmiReplayAmount, setCmiReplayAmount] = useState('');
  const [professionalProfileOverride, setProfessionalProfileOverride] = useState<ProfessionalProfile | null>(null);
  const [scheduleDraft, setScheduleDraft] = useState<ProfessionalScheduleSlot[]>(() => (
    scheduleDays.map((day) => ({ day, hours: '' }))
  ));
  const [listingEditorOpen, setListingEditorOpen] = useState(false);
  const [editingTour, setEditingTour] = useState<Tour | null>(null);
  const [editingReviewId, setEditingReviewId] = useState<string | null>(null);
  const { user, userRole, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const { t } = useTranslation();
  const bookingConfirmed = (location.state as DashboardLocationState | null)?.bookingConfirmed;
  const professionalProfile = professionalProfileOverride ?? user?.professional ?? null;
  const isProfessionalVerified = professionalProfile?.verification_status === 'verified';
  const deferredAdminBookingSearch = useDeferredValue(adminBookingSearch);
  const deferredAdminPaymentSearch = useDeferredValue(adminPaymentSearch);

  useEffect(() => {
    if (!professionalProfile?.schedule) {
      return;
    }

    setScheduleDraft(
      scheduleDays.map((day) => ({
        day,
        hours: professionalProfile.schedule?.find((slot) => slot.day === day)?.hours ?? '',
      }))
    );
  }, [professionalProfile?.schedule]);

  // Role-specific menu items (at component scope for sidebar + mobile menu)
  const menuItems: MenuItem[] = userRole === 'traveler' ? [
    { id: 'profile', label: t('dashboard.menu.profile'), icon: User },
    { id: 'favorites', label: t('dashboard.menu.favorites'), icon: MapPin },
    { id: 'reviews', label: t('dashboard.menu.reviews'), icon: Star },
    { id: 'settings', label: t('dashboard.menu.settings'), icon: Settings },
  ] : userRole === 'professional' ? [
    { id: 'profile', label: t('dashboard.menu.profile'), icon: User },
    { id: 'listings', label: t('dashboard.menu.listings'), icon: MapPin },
    { id: 'bookings', label: t('dashboard.menu.bookings'), icon: Calendar },
    { id: 'settings', label: t('dashboard.menu.settings'), icon: Settings },
  ] : userRole === 'admin' ? [
    { id: 'profile', label: t('dashboard.menu.dashboard'), icon: User },
    { id: 'users', label: t('dashboard.menu.users'), icon: User },
    { id: 'manage-listings', label: t('dashboard.menu.manageListings'), icon: MapPin },
    { id: 'financials', label: t('dashboard.menu.financials'), icon: Calendar },
    { id: 'support-inbox', label: t('dashboard.menu.supportInbox'), icon: Mail },
    { id: 'verify-pros', label: t('dashboard.menu.verifyPartners'), icon: ShieldCheck },
    { id: 'audit-logs', label: t('dashboard.menu.auditLogs'), icon: Settings },
    { id: 'reviews', label: t('dashboard.menu.reviewManagement'), icon: Star },
  ] : [
    { id: 'profile', label: t('dashboard.menu.profile'), icon: User },
    { id: 'settings', label: t('dashboard.menu.settings'), icon: Settings },
  ];

  // Queries
  const { data: userBookings, isLoading: bookingsLoading, isError: userBookingsError } = useQuery({
    queryKey: ['userBookings'],
    queryFn: () => apiService.getUserBookings(),
    enabled: userRole === 'traveler',
  });

  const { data: professionalBookings, isLoading: profBookingsLoading, isError: professionalBookingsError } = useQuery({
    queryKey: ['professionalBookings'],
    queryFn: () => apiService.getProfessionalBookings(),
    enabled: userRole === 'professional',
  });

  const { data: destinations, isError: destinationsError } = useQuery({
    queryKey: ['destinations'],
    queryFn: () => apiService.getDestinations(),
    enabled: userRole === 'admin' || userRole === 'professional',
  });

  const { data: pendingListings, isError: pendingListingsError } = useQuery({
    queryKey: ['pendingListings'],
    queryFn: () => apiService.getPendingListings(),
    enabled: userRole === 'admin',
  });

  const { data: adminStats, isError: adminStatsError } = useQuery({
    queryKey: ['adminStats'],
    queryFn: () => apiService.getAdminStats(),
    enabled: userRole === 'admin',
  });

  const { data: adminHealth, isError: adminHealthError } = useQuery({
    queryKey: ['adminPlatformHealth'],
    queryFn: () => apiService.getAdminPlatformHealth(),
    enabled: userRole === 'admin',
    refetchInterval: 60000,
  });

  const { data: adminUsers, isLoading: adminUsersLoading, isError: adminUsersError } = useQuery({
    queryKey: ['adminUsers', adminUserSearch, adminUserRoleFilter, adminUserStatusFilter],
    queryFn: () => apiService.getUsers({
      per_page: '20',
      ...(adminUserSearch.trim() ? { search: adminUserSearch.trim() } : {}),
      ...(adminUserRoleFilter !== 'all' ? { role: adminUserRoleFilter } : {}),
      ...(adminUserStatusFilter !== 'all' ? { account_status: adminUserStatusFilter } : {}),
    }),
    enabled: userRole === 'admin',
  });

  const { data: adminReviews, isLoading: adminReviewsLoading, isError: adminReviewsError } = useQuery({
    queryKey: ['adminReviews', adminReviewSearch, adminReviewTypeFilter, adminReviewRatingFilter],
    queryFn: () => apiService.getAdminReviews({
      per_page: '20',
      ...(adminReviewSearch.trim() ? { search: adminReviewSearch.trim() } : {}),
      ...(adminReviewTypeFilter !== 'all' ? { type: adminReviewTypeFilter } : {}),
      ...(adminReviewRatingFilter !== 'all' ? { rating: adminReviewRatingFilter } : {}),
    }),
    enabled: userRole === 'admin',
  });

  const { data: pendingProfessionalVerifications, isError: pendingProfessionalVerificationsError } = useQuery({
    queryKey: ['pendingProfessionalVerifications'],
    queryFn: () => apiService.getPendingProfessionalVerifications(),
    enabled: userRole === 'admin',
  });

  const adminBookingParams = useMemo(() => ({
    per_page: '20',
    ...(adminBookingStatusFilter !== 'all' ? { status: adminBookingStatusFilter } : {}),
    ...(adminBookingPaymentFilter !== 'all' ? { payment_status: adminBookingPaymentFilter } : {}),
    ...(deferredAdminBookingSearch.trim() ? { search: deferredAdminBookingSearch.trim() } : {}),
    ...(adminBookingStartFrom ? { start_from: adminBookingStartFrom } : {}),
    ...(adminBookingStartTo ? { start_to: adminBookingStartTo } : {}),
    ...(adminBookingMinTotal ? { min_total: adminBookingMinTotal } : {}),
    ...(adminBookingMaxTotal ? { max_total: adminBookingMaxTotal } : {}),
  }), [
    adminBookingStatusFilter,
    adminBookingPaymentFilter,
    deferredAdminBookingSearch,
    adminBookingStartFrom,
    adminBookingStartTo,
    adminBookingMinTotal,
    adminBookingMaxTotal,
  ]);

  const { data: adminBookings, isError: adminBookingsError } = useQuery({
    queryKey: ['adminBookings', adminBookingParams],
    queryFn: () => apiService.getAdminBookings(adminBookingParams),
    enabled: userRole === 'admin',
  });

  const adminPaymentEventParams = useMemo(() => ({
    per_page: '12',
    provider: 'cmi',
    ...(adminPaymentStatusFilter !== 'all' ? { status: adminPaymentStatusFilter } : {}),
    ...(deferredAdminPaymentSearch.trim() ? { search: deferredAdminPaymentSearch.trim() } : {}),
    ...(adminPaymentReceivedFrom ? { received_from: adminPaymentReceivedFrom } : {}),
    ...(adminPaymentReceivedTo ? { received_to: adminPaymentReceivedTo } : {}),
  }), [
    adminPaymentStatusFilter,
    deferredAdminPaymentSearch,
    adminPaymentReceivedFrom,
    adminPaymentReceivedTo,
  ]);

  const { data: paymentEvents, isError: paymentEventsError } = useQuery({
    queryKey: ['paymentEvents', adminPaymentEventParams],
    queryFn: () => apiService.getPaymentEvents(adminPaymentEventParams),
    enabled: userRole === 'admin',
  });

  const { data: cmiConfiguration, isError: cmiConfigurationError } = useQuery({
    queryKey: ['cmiConfiguration'],
    queryFn: () => apiService.getCmiConfiguration(),
    enabled: userRole === 'admin',
  });

  const { data: auditLogs, isError: auditLogsError } = useQuery({
    queryKey: ['auditLogs'],
    queryFn: () => apiService.getAuditLogs({ per_page: '20' }),
    enabled: userRole === 'admin',
  });

  const { data: contactMessages, isError: contactMessagesError } = useQuery({
    queryKey: ['contactMessages'],
    queryFn: () => apiService.getContactMessages({ per_page: '20' }),
    enabled: userRole === 'admin',
  });

  const { data: userReviews, isError: userReviewsError } = useQuery({
    queryKey: ['userReviews'],
    queryFn: () => apiService.getUserReviews(),
    enabled: userRole === 'traveler',
  });

  const { data: favorites, isError: favoritesError } = useQuery({
    queryKey: ['favorites'],
    queryFn: () => apiService.getFavorites(),
    enabled: userRole === 'traveler',
  });

  const { data: professionalListings, isError: professionalListingsError } = useQuery({
    queryKey: ['professionalListings'],
    queryFn: () => apiService.getProfessionalListings(),
    enabled: userRole === 'professional',
  });

  const dashboardDataIssueCount = useMemo(() => {
    if (userRole === 'traveler') {
      return [userBookingsError, userReviewsError, favoritesError].filter(Boolean).length;
    }

    if (userRole === 'professional') {
      return [professionalBookingsError, professionalListingsError, destinationsError].filter(Boolean).length;
    }

    if (userRole === 'admin') {
      return [
        destinationsError,
        pendingListingsError,
        adminStatsError,
        adminHealthError,
        adminUsersError,
        adminReviewsError,
        pendingProfessionalVerificationsError,
        adminBookingsError,
        paymentEventsError,
        cmiConfigurationError,
        auditLogsError,
        contactMessagesError,
      ].filter(Boolean).length;
    }

    return 0;
  }, [
    adminBookingsError,
    adminHealthError,
    adminReviewsError,
    adminStatsError,
    adminUsersError,
    auditLogsError,
    cmiConfigurationError,
    contactMessagesError,
    destinationsError,
    favoritesError,
    paymentEventsError,
    pendingListingsError,
    pendingProfessionalVerificationsError,
    professionalBookingsError,
    professionalListingsError,
    userBookingsError,
    userReviewsError,
    userRole,
  ]);

  const retryDashboardData = () => {
    queryClient.invalidateQueries({ refetchType: 'active' });
  };

  const refreshAdminQueries = async (queryKeys: QueryKey[]) => {
    for (const queryKey of queryKeys) {
      await queryClient.invalidateQueries({ queryKey, refetchType: 'active' });
    }
  };

  // Mutations
  const removeFavoriteMutation = useMutation({
    mutationFn: (id: string) => apiService.removeFavorite(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['favorites'] });
      toast.success(t('dashboard.toasts.favoriteRemoved'));
    }
  });

  const deleteReviewMutation = useMutation({
    mutationFn: (id: string) => apiService.deleteReview(id),
    onMutate: async (deletedId) => {
      await queryClient.cancelQueries({ queryKey: ['userReviews'] });
      const previous = queryClient.getQueryData<PaginatedResponse<ApiReview>>(['userReviews']);

      queryClient.setQueryData<PaginatedResponse<ApiReview>>(['userReviews'], (old) => {
        if (!old) return old;
        return { ...old, data: old.data.filter((review) => review.id !== deletedId) };
      });

      return { previous };
    },
    onError: (_error, _deletedId, context) => {
      if (context?.previous) {
        queryClient.setQueryData(['userReviews'], context.previous);
      }
      toast.error(t('dashboard.toasts.reviewDeleteFailed'));
    },
    onSuccess: () => {
      toast.success(t('dashboard.toasts.reviewDeleted'));
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['userReviews'] });
    }
  });

  const updateReviewMutation = useMutation({
    mutationFn: ({ id, comment, rating }: { id: string; comment: string; rating: 1 | 2 | 3 | 4 | 5 }) => (
      apiService.updateReview(id, { content: comment, rating })
    ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['userReviews'] });
      setEditingReviewId(null);
      toast.success(t('dashboard.toasts.reviewUpdated'));
    },
    onError: (error: Error) => {
      toast.error(error.message || t('dashboard.toasts.reviewUpdateFailed'));
    }
  });

  const deleteAdminReviewMutation = useMutation({
    mutationFn: (id: string) => apiService.deleteAdminReview(id),
    onMutate: async (deletedId) => {
      await queryClient.cancelQueries({ queryKey: ['adminReviews'] });
      await queryClient.cancelQueries({ queryKey: ['adminStats'] });

      const previousReviews = queryClient.getQueriesData<PaginatedResponse<ApiReview>>({ queryKey: ['adminReviews'] });
      const previousStats = queryClient.getQueryData<AdminStats>(['adminStats']);

      queryClient.setQueriesData<PaginatedResponse<ApiReview>>({ queryKey: ['adminReviews'] }, (old) => {
        if (!old) return old;

        const nextData = old.data.filter((review) => review.id !== deletedId);

        return {
          ...old,
          data: nextData,
          meta: old.meta ? {
            ...old.meta,
            total: Math.max((old.meta.total ?? old.data.length) - (nextData.length < old.data.length ? 1 : 0), 0),
          } : old.meta,
        };
      });

      queryClient.setQueryData<AdminStats>(['adminStats'], (old) => (
        old ? { ...old, reviews_count: Math.max(old.reviews_count - 1, 0) } : old
      ));

      return { previousReviews, previousStats };
    },
    onSuccess: async () => {
      await refreshAdminQueries([
        ['adminReviews'],
        ['adminStats'],
        ['auditLogs'],
      ]);
      toast.success(t('dashboard.toasts.reviewRemoved'));
    },
    onError: (error: Error, _deletedId, context) => {
      context?.previousReviews?.forEach(([queryKey, data]) => {
        queryClient.setQueryData(queryKey, data);
      });
      if (context?.previousStats) {
        queryClient.setQueryData(['adminStats'], context.previousStats);
      }
      toast.error(error.message || t('dashboard.toasts.reviewRemoveFailed'));
    }
  });

  const updateAdminUserMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: { role?: ApiUser['role']; account_status?: 'active' | 'suspended'; note?: string } }) => (
      apiService.updateAdminUser(id, data)
    ),
    onSuccess: async () => {
      await refreshAdminQueries([
        ['adminUsers'],
        ['adminStats'],
        ['auditLogs'],
      ]);
      toast.success(t('dashboard.toasts.accountUpdated'));
    },
    onError: (error: Error) => {
      toast.error(error.message || t('dashboard.toasts.accountUpdateFailed'));
    }
  });

  const retireAdminUserMutation = useMutation({
    mutationFn: (id: string) => apiService.retireAdminUser(id),
    onSuccess: async () => {
      await refreshAdminQueries([
        ['adminUsers'],
        ['adminStats'],
        ['auditLogs'],
      ]);
      toast.success(t('dashboard.toasts.accountRetired'));
    },
    onError: (error: Error) => {
      toast.error(error.message || t('dashboard.toasts.accountRetireFailed'));
    }
  });

  const cancelBookingMutation = useMutation({
    mutationFn: (id: string) => apiService.cancelBooking(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['userBookings'] });
      toast.success(t('dashboard.toasts.bookingCancelled'));
    },
    onError: (error: Error) => {
      toast.error(error.message || t('dashboard.toasts.bookingCancelFailed'));
    }
  });

  const submitCmiCheckoutForm = (checkout: CmiCheckoutPayload) => {
    localStorage.setItem('freewings_cmi_checkout', JSON.stringify({
      order_id: checkout.booking.payment_order_id || checkout.fields.oid,
      booking_id: checkout.booking.id,
      amount: checkout.booking.total_price,
      created_at: new Date().toISOString(),
    }));

    const form = document.createElement('form');
    form.method = checkout.method;
    form.action = checkout.gateway_url;
    form.style.display = 'none';

    Object.entries(checkout.fields).forEach(([name, value]) => {
      const input = document.createElement('input');
      input.type = 'hidden';
      input.name = name;
      input.value = String(value);
      form.appendChild(input);
    });

    document.body.appendChild(form);
    form.submit();
  };

  const cmiCheckoutMutation = useMutation({
    mutationFn: (id: string) => apiService.createCmiCheckout(id),
    onSuccess: (checkout) => {
      toast.success(t('dashboard.toasts.cmiRedirect'));
      submitCmiCheckoutForm(checkout);
    },
    onError: (error: Error) => {
      toast.error(error.message || t('dashboard.toasts.cmiInitFailed'));
    }
  });

  const approveListingMutation = useMutation({
    mutationFn: ({ type, id }: { type: string, id: string }) => apiService.approveListing(type, id),
    onSuccess: async () => {
      await refreshAdminQueries([
        ['pendingListings'],
        ['auditLogs'],
      ]);
      toast.success(t('dashboard.toasts.listingApproved'));
    }
  });

  const rejectListingMutation = useMutation({
    mutationFn: ({ type, id }: { type: string, id: string }) => apiService.rejectListing(type, id),
    onSuccess: async () => {
      await refreshAdminQueries([
        ['pendingListings'],
        ['auditLogs'],
      ]);
      toast.success(t('dashboard.toasts.listingRejected'));
    }
  });

  const bulkListingMutation = useMutation({
    mutationFn: async ({ action, listings }: { action: 'approve' | 'reject'; listings: AdminListing[] }) => (
      Promise.all(listings.map((listing) => (
        action === 'approve'
          ? apiService.approveListing(listing.type, listing.id)
          : apiService.rejectListing(listing.type, listing.id)
      )))
    ),
    onSuccess: async (_result, variables) => {
      setSelectedPendingListingIds([]);
      await refreshAdminQueries([
        ['pendingListings'],
        ['auditLogs'],
      ]);
      toast.success(t('dashboard.toasts.bulkListingAction', { count: variables.listings.length }));
    },
    onError: (error: Error) => {
      toast.error(error.message || t('dashboard.toasts.bulkListingActionFailed'));
    }
  });

  const approveProfessionalVerificationMutation = useMutation({
    mutationFn: (id: string) => apiService.approveProfessionalVerification(id),
    onSuccess: async () => {
      await refreshAdminQueries([
        ['pendingProfessionalVerifications'],
        ['adminStats'],
        ['auditLogs'],
      ]);
      toast.success(t('dashboard.toasts.partnerVerified'));
    },
    onError: (error: Error) => {
      toast.error(error.message || t('dashboard.toasts.partnerVerifyFailed'));
    }
  });

  const rejectProfessionalVerificationMutation = useMutation({
    mutationFn: (id: string) => apiService.rejectProfessionalVerification(id),
    onSuccess: async () => {
      await refreshAdminQueries([
        ['pendingProfessionalVerifications'],
        ['adminStats'],
        ['auditLogs'],
      ]);
      toast.success(t('dashboard.toasts.partnerRejected'));
    },
    onError: (error: Error) => {
      toast.error(error.message || t('dashboard.toasts.partnerRejectFailed'));
    }
  });

  const markBookingPaidMutation = useMutation({
    mutationFn: (id: string) => apiService.markBookingPaid(id),
    onSuccess: async () => {
      await refreshAdminQueries([
        ['adminBookings'],
        ['adminStats'],
        ['auditLogs'],
      ]);
      toast.success(t('dashboard.toasts.bookingMarkedPaid'));
    },
    onError: (error: Error) => {
      toast.error(error.message || t('dashboard.toasts.bookingMarkedPaidFailed'));
    }
  });

  const confirmAdminBookingMutation = useMutation({
    mutationFn: (id: string) => apiService.confirmAdminBooking(id),
    onSuccess: async () => {
      await refreshAdminQueries([
        ['adminBookings'],
        ['auditLogs'],
      ]);
      toast.success(t('dashboard.toasts.bookingConfirmed'));
    },
    onError: (error: Error) => {
      toast.error(error.message || t('dashboard.toasts.bookingConfirmFailed'));
    }
  });

  const rejectAdminBookingMutation = useMutation({
    mutationFn: (id: string) => apiService.rejectAdminBooking(id),
    onSuccess: async () => {
      await refreshAdminQueries([
        ['adminBookings'],
        ['auditLogs'],
      ]);
      toast.success(t('dashboard.toasts.bookingRejected'));
    },
    onError: (error: Error) => {
      toast.error(error.message || t('dashboard.toasts.bookingRejectFailed'));
    }
  });

  const refundBookingMutation = useMutation({
    mutationFn: (id: string) => apiService.refundBooking(id),
    onSuccess: async () => {
      await refreshAdminQueries([
        ['adminBookings'],
        ['adminStats'],
        ['paymentEvents'],
        ['auditLogs'],
      ]);
      toast.success(t('dashboard.toasts.bookingRefunded'));
    },
    onError: (error: Error) => {
      toast.error(error.message || t('dashboard.toasts.bookingRefundFailed'));
    }
  });

  const bulkAdminBookingMutation = useMutation({
    mutationFn: async ({ action, ids }: { action: 'confirm' | 'reject' | 'mark_paid' | 'refund'; ids: string[] }) => {
      const actionMap = {
        confirm: apiService.confirmAdminBooking.bind(apiService),
        reject: apiService.rejectAdminBooking.bind(apiService),
        mark_paid: apiService.markBookingPaid.bind(apiService),
        refund: apiService.refundBooking.bind(apiService),
      };

      return Promise.all(ids.map((id) => actionMap[action](id)));
    },
    onSuccess: async (_result, variables) => {
      setSelectedAdminBookingIds([]);
      await refreshAdminQueries([
        ['adminBookings'],
        ['adminStats'],
        ['paymentEvents'],
        ['auditLogs'],
      ]);
      toast.success(t('dashboard.toasts.bulkBookingAction', { count: variables.ids.length }));
    },
    onError: (error: Error) => {
      toast.error(error.message || t('dashboard.toasts.bulkBookingActionFailed'));
    }
  });

  const exportPaymentEventsMutation = useMutation({
    mutationFn: () => apiService.exportPaymentEventsCsv(adminPaymentEventParams),
    onSuccess: ({ blob, filename }) => {
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');

      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      toast.success(t('dashboard.toasts.cmiExported'));
    },
    onError: (error: Error) => {
      toast.error(error.message || t('dashboard.toasts.cmiExportFailed'));
    }
  });

  const replayCmiCertificationMutation = useMutation({
    mutationFn: () => apiService.replayCmiCertification({
      booking_id: cmiReplayBookingId,
      scenario: cmiReplayScenario,
      ...(cmiReplayAmount ? { amount: Number(cmiReplayAmount) } : {}),
    }),
    onSuccess: async (result) => {
      await refreshAdminQueries([
        ['adminBookings'],
        ['paymentEvents'],
        ['adminPlatformHealth'],
        ['cmiConfiguration'],
      ]);
      toast.success(t('dashboard.toasts.cmiReplay', { result: result.gateway_result.body }));
    },
    onError: (error: Error) => {
      toast.error(error.message || t('dashboard.toasts.cmiReplayFailed'));
    }
  });

  const updateContactMessageMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: { status?: string; priority?: string } }) => apiService.updateContactMessage(id, data),
    onSuccess: async () => {
      await refreshAdminQueries([
        ['contactMessages'],
        ['auditLogs'],
      ]);
      toast.success(t('dashboard.toasts.supportUpdated'));
    },
    onError: (error: Error) => {
      toast.error(error.message || t('dashboard.toasts.supportUpdateFailed'));
    }
  });

  const confirmBookingMutation = useMutation({
    mutationFn: (id: string) => apiService.confirmProfessionalBooking(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['professionalBookings'] });
      toast.success(t('dashboard.toasts.bookingConfirmed'));
    },
    onError: (error: Error) => {
      toast.error(error.message || t('dashboard.toasts.bookingConfirmFailed'));
    }
  });

  const rejectBookingMutation = useMutation({
    mutationFn: (id: string) => apiService.rejectProfessionalBooking(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['professionalBookings'] });
      toast.success(t('dashboard.toasts.bookingRejected'));
    },
    onError: (error: Error) => {
      toast.error(error.message || t('dashboard.toasts.bookingRejectFailed'));
    }
  });

  const bulkProfessionalBookingMutation = useMutation({
    mutationFn: async ({ action, ids }: { action: 'confirm' | 'reject'; ids: string[] }) => {
      const actionHandler = action === 'confirm'
        ? apiService.confirmProfessionalBooking.bind(apiService)
        : apiService.rejectProfessionalBooking.bind(apiService);

      return Promise.all(ids.map((id) => actionHandler(id)));
    },
    onSuccess: (_result, variables) => {
      setSelectedProfessionalBookingIds([]);
      queryClient.invalidateQueries({ queryKey: ['professionalBookings'] });
      toast.success(t('dashboard.toasts.bulkBookingAction', { count: variables.ids.length }));
    },
    onError: (error: Error) => {
      toast.error(error.message || t('dashboard.toasts.bulkBookingActionFailed'));
    }
  });

  const createTourMutation = useMutation({
    mutationFn: (tourData: Partial<Tour> & { image_url?: string }) => apiService.createProfessionalTour(tourData),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['professionalListings'] });
      setListingEditorOpen(false);
      setEditingTour(null);
      toast.success(t('dashboard.toasts.tourSubmitted'));
    },
    onError: (error: Error) => {
      toast.error(error.message || t('dashboard.toasts.tourCreateFailed'));
    }
  });

  const updateTourMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: Partial<Tour> & { image_url?: string } }) => (
      apiService.updateProfessionalTour(id, data)
    ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['professionalListings'] });
      setListingEditorOpen(false);
      setEditingTour(null);
      toast.success(t('dashboard.toasts.tourChangesSubmitted'));
    },
    onError: (error: Error) => {
      toast.error(error.message || t('dashboard.toasts.tourUpdateFailed'));
    }
  });

  const deleteTourMutation = useMutation({
    mutationFn: (id: string) => apiService.deleteProfessionalTour(id),
    onSuccess: (tour) => {
      queryClient.invalidateQueries({ queryKey: ['professionalListings'] });
      toast.success(tour?.status === 'inactive' ? t('dashboard.toasts.tourArchived') : t('dashboard.toasts.tourRemoved'));
    },
    onError: (error: Error) => {
      toast.error(error.message || t('dashboard.toasts.tourRemoveFailed'));
    }
  });

  const submitVerificationMutation = useMutation({
    mutationFn: ({ licenseNumber, document }: { licenseNumber: string; document: File }) => (
      apiService.submitProfessionalVerification(licenseNumber, document)
    ),
    onSuccess: (profile) => {
      setProfessionalProfileOverride(profile);
      toast.success(t('dashboard.toasts.verificationSubmitted'));
    },
    onError: (error: Error) => {
      toast.error(error.message || t('dashboard.toasts.verificationSubmitFailed'));
    }
  });

  const updateScheduleMutation = useMutation({
    mutationFn: (schedule: ProfessionalScheduleSlot[]) => apiService.updateProfessionalSchedule(schedule),
    onSuccess: (profile) => {
      setProfessionalProfileOverride(profile);
      toast.success(t('dashboard.toasts.availabilityUpdated'));
    },
    onError: (error: Error) => {
      toast.error(error.message || t('dashboard.toasts.availabilityUpdateFailed'));
    }
  });

  const updateProfileMutation = useMutation({
    mutationFn: (data: { name: string; email: string }) => apiService.updateProfile(data),
    onSuccess: () => {
      toast.success(t('dashboard.toasts.profileUpdated'));
      // Update might affect other components depending on how useAuth manages state
      // but standard approach is to invalidate user query if there is one.
    },
    onError: () => {
      toast.error(t('dashboard.toasts.profileUpdateFailed'));
    }
  });

  const handleSettingsSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    updateProfileMutation.mutate({
      name: formData.get('name') as string,
      email: formData.get('email') as string,
    });
  };

  const handleVerificationSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const licenseNumber = String(formData.get('license_number') || '').trim();
    const document = formData.get('document');

    if (!licenseNumber || !(document instanceof File) || document.size === 0) {
      toast.error(t('dashboard.toasts.verificationMissing'));
      return;
    }

    submitVerificationMutation.mutate({ licenseNumber, document });
  };

  const handleScheduleChange = (day: ProfessionalScheduleSlot['day'], hours: string) => {
    setScheduleDraft((current) => (
      current.map((slot) => (slot.day === day ? { ...slot, hours } : slot))
    ));
  };

  const applyScheduleTemplate = (template: 'business' | 'full_week' | 'weekend' | 'clear') => {
    const hoursByTemplate: Record<typeof template, Partial<Record<ProfessionalScheduleSlot['day'], string>>> = {
      business: {
        monday: '09:00-17:00',
        tuesday: '09:00-17:00',
        wednesday: '09:00-17:00',
        thursday: '09:00-17:00',
        friday: '09:00-17:00',
      },
      full_week: Object.fromEntries(scheduleDays.map((day) => [day, '09:00-18:00'])) as Partial<Record<ProfessionalScheduleSlot['day'], string>>,
      weekend: {
        friday: '15:00-20:00',
        saturday: '09:00-18:00',
        sunday: '09:00-14:00',
      },
      clear: {},
    };

    const templateHours = hoursByTemplate[template];
    setScheduleDraft(scheduleDays.map((day) => ({ day, hours: templateHours[day] ?? '' })));
  };

  const handleScheduleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const schedule = scheduleDraft
      .map((slot) => ({ ...slot, hours: slot.hours.trim() }))
      .filter((slot) => slot.hours.length > 0);

    if (schedule.length === 0) {
      toast.error(t('dashboard.toasts.availabilityMissing'));
      return;
    }

    updateScheduleMutation.mutate(schedule);
  };

  const openCreateListing = () => {
    if (!isProfessionalVerified) {
      toast.info(t('dashboard.toasts.verificationRequiredCreate'));
      setActiveTab('profile');
      return;
    }

    setEditingTour(null);
    setListingEditorOpen(true);
  };

  const openEditListing = (tour: Tour) => {
    if (!isProfessionalVerified) {
      toast.info(t('dashboard.toasts.verificationRequiredEdit'));
      setActiveTab('profile');
      return;
    }

    setEditingTour(tour);
    setListingEditorOpen(true);
  };

  const handleListingSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!isProfessionalVerified) {
      toast.info(t('dashboard.toasts.verificationRequiredSubmit'));
      return;
    }

    const formData = new FormData(event.currentTarget);
    const imageUrl = String(formData.get('image_url') || '').trim();
    const payload: Partial<Tour> & { image_url?: string } = {
      title: String(formData.get('title') || '').trim(),
      description: String(formData.get('description') || '').trim(),
      price: Number(formData.get('price')),
      duration_days: Number(formData.get('duration_days')),
      capacity: Number(formData.get('capacity')),
      meeting_point: String(formData.get('meeting_point') || '').trim(),
      ...(imageUrl ? { image_url: imageUrl } : {}),
    };

    if (!payload.title || !payload.description || !payload.meeting_point) {
      toast.error(t('dashboard.toasts.tourRequiredFields'));
      return;
    }

    if (!editingTour) {
      const destinationId = String(formData.get('destination_id') || '');
      if (!destinationId) {
        toast.error(t('dashboard.toasts.tourDestinationRequired'));
        return;
      }

      createTourMutation.mutate({ ...payload, destination_id: destinationId });
      return;
    }

    updateTourMutation.mutate({ id: editingTour.id, data: payload });
  };

  const handleReviewEditSubmit = (event: React.FormEvent<HTMLFormElement>, reviewId: string) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const comment = String(formData.get('comment') || '').trim();
    const rating = Number(formData.get('rating')) as 1 | 2 | 3 | 4 | 5;

    if (comment.length < 10) {
      toast.error(t('dashboard.toasts.reviewTooShort'));
      return;
    }

    updateReviewMutation.mutate({ id: reviewId, comment, rating });
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const typeName = (className?: string) => className?.split('\\').pop()?.toLowerCase() ?? 'item';
  const favoriteEntityRoute = (favorite: ApiFavorite) => {
    const type = typeName(favorite.favorable_type);
    const routeBase: Record<string, string> = {
      destination: 'destinations',
      hotel: 'hotels',
      restaurant: 'restaurants',
      tour: 'tours',
      activity: 'activities',
      blog: 'blogs',
    };

    return `/${routeBase[type] || 'search'}/${favorite.favorable_id}`;
  };
  const favoriteEntityName = (favorite: ApiFavorite) => {
    const entity = favorite.favorable;
    if (entity && typeof entity === 'object' && !Array.isArray(entity)) {
      if ('name' in entity && typeof entity.name === 'string') return entity.name;
      if ('title' in entity && typeof entity.title === 'string') return entity.title;
    }

    return 'Unknown';
  };
  const favoriteEntityImage = (favorite: ApiFavorite) => {
    const entity = favorite.favorable;
    if (entity && typeof entity === 'object' && !Array.isArray(entity)) {
      if ('image_url' in entity && typeof entity.image_url === 'string') return entity.image_url;
      if ('image_urls' in entity && Array.isArray(entity.image_urls)) return entity.image_urls[0];
    }

    return undefined;
  };
  const bookingEntityImage = (bookable: unknown) => {
    if (bookable && typeof bookable === 'object' && !Array.isArray(bookable)) {
      if ('image_url' in bookable && typeof bookable.image_url === 'string') return bookable.image_url;
      if ('image_urls' in bookable && Array.isArray(bookable.image_urls)) return bookable.image_urls[0];
    }

    return undefined;
  };
  const bookingEntityName = (bookable: unknown, fallbackType: string) => {
    if (bookable && typeof bookable === 'object' && !Array.isArray(bookable)) {
      if ('title' in bookable && typeof bookable.title === 'string') return bookable.title;
      if ('name' in bookable && typeof bookable.name === 'string') return bookable.name;
    }

    return fallbackType.split('\\').pop() || 'Booking';
  };
  const formatDateTime = (value?: string | null) => {
    if (!value) return null;

    return new Intl.DateTimeFormat(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(value));
  };
  const formatMoney = (value: number | string | null | undefined) => `${Number(value ?? 0).toLocaleString()} MAD`;
  const accountStatus = (account: ApiUser) => (
    account.meta && typeof account.meta === 'object' && account.meta.account_status === 'suspended'
      ? 'suspended'
      : 'active'
  );

  const resetAdminUserFilters = () => {
    setAdminUserSearch('');
    setAdminUserRoleFilter('all');
    setAdminUserStatusFilter('all');
  };

  const resetAdminBookingFilters = () => {
    setAdminBookingSearch('');
    setAdminBookingStartFrom('');
    setAdminBookingStartTo('');
    setAdminBookingMinTotal('');
    setAdminBookingMaxTotal('');
    setAdminBookingStatusFilter('all');
    setAdminBookingPaymentFilter('all');
  };

  const resetAdminPaymentFilters = () => {
    setAdminPaymentSearch('');
    setAdminPaymentStatusFilter('all');
    setAdminPaymentReceivedFrom('');
    setAdminPaymentReceivedTo('');
  };

  const travelerData = {
    favorites: (favorites || []).map((f): Favorite => ({
      id: f.id,
      favorableId: f.favorable_id,
      name: favoriteEntityName(f),
      type: typeName(f.favorable_type),
      image: favoriteEntityImage(f),
      route: favoriteEntityRoute(f),
    })),
    recentReviews: (userReviews?.data || []).map((r): Review => ({
      id: r.id,
      itemName: r.reviewable?.name || r.reviewable?.title || 'Unknown',
      itemType: typeName(r.reviewable_type),
      rating: r.rating,
      comment: r.content || r.comment,
      date: r.created_at,
    })),
    upcomingTrips: (userBookings || []).filter(b => (
      ['pending', 'confirmed'].includes(b.status)
      || (b.status === 'cancelled' && ['paid', 'refunded'].includes(b.payment_status))
    )).map(b => ({
      id: b.id,
      name: bookingEntityName(b.bookable, b.bookable_type),
      startDate: b.start_date,
      endDate: b.end_date || b.start_date,
      image: bookingEntityImage(b.bookable),
      status: b.status,
      paymentStatus: b.payment_status,
      nextAction: b.next_action,
      nextActionLabel: b.next_action_label,
      timeline: b.traveler_timeline,
      totalPrice: b.total_price,
      paymentProvider: b.payment_provider,
      paymentOrderId: b.payment_order_id,
      paymentGatewayStatus: b.payment_gateway_status,
      paymentReference: b.payment_reference,
    })) || []
  };

  const professionalData = {
    listings: (professionalListings || []).map((l: Tour): Listing => ({
      id: l.id,
      name: l.title,
      type: 'Tour',
      status: l.status || 'active',
      bookings: 0,
      rating: l.rating || 0,
      image: l.image_urls?.[0],
    })),
    upcomingBookings: (professionalBookings || []).map(b => ({
      id: b.id,
      tourName: bookingEntityName(b.bookable, b.bookable_type),
      customerName: b.user?.name || b.user_id,
      date: b.start_date,
      people: b.guests_count,
      status: b.status,
      paymentStatus: b.payment_status,
      totalPrice: b.total_price,
      timeline: b.traveler_timeline,
      paymentOrderId: b.payment_order_id,
      paymentGatewayStatus: b.payment_gateway_status,
      paymentReference: b.payment_reference,
    })) || [],
    verificationStatus: String(professionalProfile?.verification_status || 'unverified')
  };
  const filteredProfessionalBookings = professionalData.upcomingBookings.filter((booking) => {
    const matchesStatus = professionalBookingStatusFilter === 'all' || booking.status === professionalBookingStatusFilter;
    const matchesPayment = professionalBookingPaymentFilter === 'all' || booking.paymentStatus === professionalBookingPaymentFilter;
    const needle = professionalBookingSearch.trim().toLowerCase();
    const matchesSearch = needle.length === 0
      || booking.tourName.toLowerCase().includes(needle)
      || booking.customerName.toLowerCase().includes(needle);

    return matchesStatus && matchesPayment && matchesSearch;
  });
  const professionalRevenuePipeline = professionalData.upcomingBookings.reduce((total, booking) => total + Number(booking.totalPrice || 0), 0);
  const professionalPaidRevenue = professionalData.upcomingBookings
    .filter((booking) => booking.paymentStatus === 'paid')
    .reduce((total, booking) => total + Number(booking.totalPrice || 0), 0);
  const professionalUnpaidConfirmed = professionalData.upcomingBookings.filter((booking) => (
    booking.status === 'confirmed' && booking.paymentStatus === 'unpaid'
  )).length;

  const pendingListingRows = pendingListings?.data ?? [];
  const pendingProfessionalRows = pendingProfessionalVerifications?.data ?? [];
  const adminBookingRows = useMemo(() => adminBookings?.data ?? [], [adminBookings?.data]);
  const selectedProfessionalBookingRows = filteredProfessionalBookings.filter((booking) => selectedProfessionalBookingIds.includes(booking.id));
  const selectedAdminBookingRows = adminBookingRows.filter((booking) => selectedAdminBookingIds.includes(booking.id));
  const selectedProfessionalPendingRows = selectedProfessionalBookingRows.filter((booking) => booking.status === 'pending');
  const selectedAdminPendingRows = selectedAdminBookingRows.filter((booking) => booking.status === 'pending');
  const selectedAdminConfirmedUnpaidRows = selectedAdminBookingRows.filter((booking) => booking.status === 'confirmed' && booking.payment_status === 'unpaid');
  const selectedAdminPaidRows = selectedAdminBookingRows.filter((booking) => booking.payment_status === 'paid');

  useEffect(() => {
    setSelectedProfessionalBookingIds((current) => (
      (() => {
        const next = current.filter((id) => filteredProfessionalBookings.some((booking) => booking.id === id));
        return next.length === current.length ? current : next;
      })()
    ));
  }, [filteredProfessionalBookings]);

  useEffect(() => {
    setSelectedAdminBookingIds((current) => (
      (() => {
        const next = current.filter((id) => adminBookingRows.some((booking) => booking.id === id));
        return next.length === current.length ? current : next;
      })()
    ));
  }, [adminBookingRows]);

  const adminBookingSummary: AdminBookingSummary = adminBookings?.summary ?? {
    total_bookings: adminBookingRows.length,
    pending_count: adminBookingRows.filter((booking) => booking.status === 'pending').length,
    confirmed_count: adminBookingRows.filter((booking) => booking.status === 'confirmed').length,
    unpaid_count: adminBookingRows.filter((booking) => booking.payment_status === 'unpaid').length,
    paid_count: adminBookingRows.filter((booking) => booking.payment_status === 'paid').length,
    refunded_count: adminBookingRows.filter((booking) => booking.payment_status === 'refunded').length,
    gross_paid: adminBookingRows
      .filter((booking) => booking.payment_status === 'paid')
      .reduce((total, booking) => total + Number(booking.total_price || 0), 0),
    outstanding_confirmed: adminBookingRows
      .filter((booking) => booking.status === 'confirmed' && booking.payment_status === 'unpaid')
      .reduce((total, booking) => total + Number(booking.total_price || 0), 0),
    refunded_total: adminBookingRows
      .filter((booking) => booking.payment_status === 'refunded')
      .reduce((total, booking) => total + Number(booking.total_price || 0), 0),
  };
  const paymentEventRows = paymentEvents?.data ?? [];
  const paymentEventSummary: PaymentEventSummary = paymentEvents?.summary ?? {
    total: paymentEventRows.length,
    received: paymentEventRows.filter((event) => event.status === 'received').length,
    processed: paymentEventRows.filter((event) => event.status === 'processed').length,
    ignored: paymentEventRows.filter((event) => event.status === 'ignored').length,
    failed: paymentEventRows.filter((event) => event.status === 'failed').length,
  };
  const cmiConfig: CmiConfiguration | null = cmiConfiguration ?? null;
  const cmiFixtureReplayAvailable = Boolean(
    cmiConfig
    && cmiConfig.environment !== 'production'
    && (cmiConfig.virtual_account_enabled || cmiConfig.certification_enabled)
  );
  const cmiBlockingChecks = cmiConfig?.checks.filter((check) => check.severity === 'blocking') ?? [];
  const cmiWarningChecks = cmiConfig?.checks.filter((check) => check.severity === 'warning') ?? [];
  const cmiReplayBookings = useMemo(() => (
    adminBookingRows.filter((booking) => (
      booking.status === 'confirmed'
      && booking.payment_status === 'unpaid'
      && Boolean(booking.payment_order_id)
    ))
  ), [adminBookingRows]);

  useEffect(() => {
    if (cmiReplayBookingId && cmiReplayBookings.some((booking) => booking.id === cmiReplayBookingId)) {
      return;
    }

    setCmiReplayBookingId(cmiReplayBookings[0]?.id ?? '');
  }, [cmiReplayBookingId, cmiReplayBookings]);

  const auditLogRows = auditLogs?.data ?? [];
  const contactMessageRows = contactMessages?.data ?? [];
  const adminUserRows = adminUsers?.data ?? [];
  const adminReviewRows = adminReviews?.data ?? [];
  const healthChecks = Object.entries(adminHealth?.checks ?? {});
  const degradedHealthChecks = healthChecks.filter(([, check]) => check.status !== 'ok').length;
  const operationalHealthStatus = adminHealth?.status ?? 'unknown';

  const adminData = {
    stats: {
      users: adminStats?.users_count || 0,
      bookings: adminStats?.bookings_count || 0,
      destinations: adminStats?.destinations_count || destinations?.meta?.total || 0,
      reviews: adminStats?.reviews_count || 0,
      verifications: adminStats?.professional_verifications_pending || pendingProfessionalVerifications?.meta?.total || 0,
      revenue: adminStats?.revenue_total || 0,
      inbox: contactMessages?.meta?.total || 0
    },
    recentListings: pendingListingRows.map((l: PendingListing): AdminListing => ({
      id: l.id,
      title: 'name' in l ? l.name : l.title,
      type: l.listing_type,
      author: 'Unknown',
      status: l.status || 'pending',
      date: l.created_at
    }))
  };
  const selectedPendingListingRows = adminData.recentListings.filter((listing) => selectedPendingListingIds.includes(listing.id));

  useEffect(() => {
    setSelectedPendingListingIds((current) => {
      const next = current.filter((id) => adminData.recentListings.some((listing) => listing.id === id));
      return next.length === current.length ? current : next;
    });
  }, [adminData.recentListings]);

  const travelerCommandActions: CommandAction[] = [
    {
      title: t('dashboard.command.planTrip'),
      description: t('dashboard.command.planTripDescription'),
      metric: travelerData.upcomingTrips.length,
      label: t('dashboard.labels.confirmed'),
      icon: Calendar,
      tone: travelerData.upcomingTrips.length > 0 ? 'green' : 'amber',
      onClick: () => navigate('/tours'),
    },
    {
      title: t('dashboard.command.refineSaved'),
      description: t('dashboard.command.refineSavedDescription'),
      metric: travelerData.favorites.length,
      label: t('dashboard.labels.saved'),
      icon: BookmarkCheck,
      tone: 'blue',
      onClick: () => setActiveTab('favorites'),
    },
    {
      title: t('dashboard.command.credibility'),
      description: t('dashboard.command.credibilityDescription'),
      metric: travelerData.recentReviews.length,
      label: t('dashboard.labels.reviews'),
      icon: Star,
      tone: 'green',
      onClick: () => setActiveTab('reviews'),
    },
    {
      title: t('dashboard.command.verifyAccount'),
      description: t('dashboard.command.verifyAccountDescription'),
      metric: user?.email ? t('dashboard.labels.ready') : t('dashboard.labels.check'),
      label: t('dashboard.labels.profile'),
      icon: ShieldCheck,
      tone: user?.email ? 'green' : 'amber',
      onClick: () => setActiveTab('settings'),
    },
  ];

  const professionalPendingBookings = professionalData.upcomingBookings.filter((booking) => booking.status === 'pending').length;
  const professionalScheduleWindows = scheduleDraft.filter((slot) => slot.hours.trim().length > 0).length;
  const professionalCommandActions: CommandAction[] = [
    {
      title: t('dashboard.command.professionalVerification'),
      description: isProfessionalVerified
        ? t('dashboard.command.professionalVerifiedDescription')
        : t('dashboard.command.professionalUnverifiedDescription'),
      metric: professionalData.verificationStatus,
      label: t('dashboard.labels.status'),
      icon: FileCheck2,
      tone: isProfessionalVerified ? 'green' : 'amber',
      onClick: () => setActiveTab('profile'),
    },
    {
      title: t('dashboard.command.growPortfolio'),
      description: t('dashboard.command.growPortfolioDescription'),
      metric: professionalData.listings.length,
      label: t('dashboard.labels.listings'),
      icon: MapPin,
      tone: professionalData.listings.length > 0 ? 'green' : 'blue',
      onClick: () => setActiveTab('listings'),
    },
    {
      title: t('dashboard.command.responseTime'),
      description: t('dashboard.command.responseTimeDescription'),
      metric: professionalPendingBookings,
      label: t('dashboard.labels.pending'),
      icon: ClipboardCheck,
      tone: professionalPendingBookings > 0 ? 'amber' : 'green',
      onClick: () => setActiveTab('bookings'),
    },
    {
      title: t('dashboard.command.availability'),
      description: t('dashboard.command.availabilityDescription'),
      metric: `${professionalScheduleWindows}/7`,
      label: t('dashboard.labels.days'),
      icon: Gauge,
      tone: professionalScheduleWindows >= 5 ? 'green' : 'amber',
      onClick: () => setActiveTab('profile'),
    },
  ];

  const highPriorityMessages = contactMessageRows.filter((message) => message.priority === 'high' || message.status === 'new').length;
  const adminCommandActions: CommandAction[] = [
    {
      title: t('dashboard.command.clearVerification'),
      description: t('dashboard.command.clearVerificationDescription'),
      metric: pendingProfessionalRows.length,
      label: t('dashboard.labels.waiting'),
      icon: ShieldCheck,
      tone: pendingProfessionalRows.length > 0 ? 'amber' : 'green',
      onClick: () => setActiveTab('verify-pros'),
    },
    {
      title: t('dashboard.command.curation'),
      description: t('dashboard.command.curationDescription'),
      metric: pendingListingRows.length,
      label: t('dashboard.labels.listings'),
      icon: FileCheck2,
      tone: pendingListingRows.length > 0 ? 'amber' : 'green',
      onClick: () => setActiveTab('manage-listings'),
    },
    {
      title: t('dashboard.command.paymentExposure'),
      description: t('dashboard.command.paymentExposureDescription'),
      metric: formatMoney(adminBookingSummary.outstanding_confirmed),
      label: t('dashboard.labels.outstanding'),
      icon: CreditCard,
      tone: adminBookingSummary.outstanding_confirmed > 0 ? 'rose' : 'green',
      onClick: () => setActiveTab('financials'),
    },
    {
      title: t('dashboard.command.supportQuality'),
      description: t('dashboard.command.supportQualityDescription'),
      metric: highPriorityMessages,
      label: t('dashboard.labels.priority'),
      icon: LifeBuoy,
      tone: highPriorityMessages > 0 ? 'rose' : 'green',
      onClick: () => setActiveTab('support-inbox'),
    },
  ];
  
  const renderTravelerDashboard = () => (
    <div className="space-y-12 animate-fade-in">
      {activeTab === 'profile' && (
        <CommandCenter
          eyebrow={t('dashboard.command.travelerEyebrow')}
          title={t('dashboard.command.travelerTitle')}
          description={t('dashboard.command.travelerDescription')}
          actions={travelerCommandActions}
        />
      )}

      {activeTab === 'profile' && bookingConfirmed && (
        <div className="rounded-[2rem] border border-emerald-200 bg-emerald-50/90 p-6 shadow-xl shadow-emerald-100/50" role="status" aria-live="polite">
          <div className="flex flex-col gap-5 md:flex-row md:items-start md:justify-between">
            <div className="flex gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-fw-green text-white">
                <CheckCircle size={20} aria-hidden="true" />
              </div>
              <div>
                <p className="mb-2 text-[10px] font-black uppercase tracking-[0.28em] text-fw-green">
                  {t('dashboard.bookingConfirmation.eyebrow')}
                </p>
                <h2 className="text-2xl font-black tracking-tight text-fw-dark-blue">
                  {t('dashboard.bookingConfirmation.title', { title: bookingConfirmed.title || t('dashboard.bookingConfirmation.fallbackTitle') })}
                </h2>
                <p className="mt-2 max-w-3xl text-sm font-bold leading-relaxed text-slate-600">
                  {t('dashboard.bookingConfirmation.description', {
                    date: bookingConfirmed.date || t('dashboard.bookingConfirmation.datePending'),
                    guests: bookingConfirmed.guests || 1,
                  })}
                </p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {[
                    t('dashboard.bookingConfirmation.stepPartner'),
                    t('dashboard.bookingConfirmation.stepPayment'),
                    t('dashboard.bookingConfirmation.stepSupport'),
                  ].map((step) => (
                    <span key={step} className="rounded-full bg-white px-4 py-2 text-[10px] font-black uppercase tracking-widest text-slate-500 shadow-sm">
                      {step}
                    </span>
                  ))}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate(location.pathname, { replace: true, state: null })}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-white px-4 py-3 text-[10px] font-black uppercase tracking-widest text-fw-dark-blue shadow-sm transition hover:text-fw-green"
            >
              <X size={14} aria-hidden="true" />
              {t('dashboard.bookingConfirmation.dismiss')}
            </button>
          </div>
        </div>
      )}

      {activeTab === 'profile' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="glass-card p-10 flex flex-col items-center text-center group hover:shadow-2xl transition-all duration-700">
            <div className="relative mb-6">
              <div className="absolute -inset-2 bg-gradient-to-tr from-fw-green to-fw-accent rounded-full blur opacity-20 group-hover:opacity-40 transition-opacity"></div>
              <ResilientImage src={user?.avatar} alt={user?.name || 'Traveler'} className="relative w-32 h-32 rounded-3xl object-cover border-4 border-white shadow-2xl" fallbackKicker="Traveler" />
            </div>
            <h3 className="text-2xl font-black text-fw-dark-blue mb-1">{user?.name}</h3>
            <p className="text-slate-400 font-bold text-[10px] uppercase tracking-widest mb-6">{user?.email}</p>
            <span className="px-4 py-1 rounded-full bg-fw-green/10 text-fw-green text-[10px] font-black uppercase tracking-widest mb-8">Elite Traveler</span>
            <button 
              type="button"
              onClick={() => navigate('/user/edit-profile')} 
              className="btn-primary-premium w-full !py-4 !rounded-2xl !text-[10px]"
            >
              Update Dossier
            </button>
          </div>
          
          <div className="md:col-span-2 space-y-8">
            <div className="grid grid-cols-2 gap-6">
              {[
                { label: 'Experiences', value: travelerData.recentReviews.length, icon: Star },
                { label: 'Saved Destinations', value: travelerData.favorites.length, icon: MapPin },
                { label: 'Upcoming Voyages', value: travelerData.upcomingTrips.length, icon: Calendar },
                { label: 'Club Points', value: '1,250', icon: CheckCircle }
              ].map((stat, i) => (
                <div key={i} className="glass-card p-8 flex items-center gap-6 group hover:bg-fw-dark-blue hover:text-white transition-all duration-500">
                  <div className="w-12 h-12 rounded-2xl bg-slate-50 flex items-center justify-center text-fw-green group-hover:bg-white/10 transition-colors">
                    <stat.icon size={20} />
                  </div>
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 group-hover:text-white/60 mb-1">{stat.label}</p>
                    <p className="text-2xl font-black group-hover:text-white">{stat.value}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="glass-card p-10">
              <div className="flex items-end justify-between mb-8">
                <h3 className="text-xl font-black text-fw-dark-blue tracking-tight">Active <span className="text-gradient">Itineraries</span></h3>
                <button type="button" onClick={() => navigate('/tours')} className="text-[10px] font-black uppercase tracking-widest text-fw-green hover:text-fw-dark-blue transition-colors">Discover More</button>
              </div>
              
              {travelerData.upcomingTrips.length > 0 ? (
                <div className="space-y-4">
                  {travelerData.upcomingTrips.map(trip => (
                    <article key={trip.id} className="traveler-trip-card group glass hover:shadow-xl">
                      <div className="traveler-trip-layout">
                      <DashboardMedia
                        src={trip.image}
                        alt={trip.name}
                        label="Trip"
                        className="traveler-trip-media object-cover shadow-lg transition-transform group-hover:scale-[1.025]"
                      />
                      <div className="traveler-trip-content">
                        <h4 className="font-black text-fw-dark-blue text-lg mb-1">{trip.name}</h4>
                        <div className="flex items-center gap-2 text-slate-400 font-bold text-[10px] uppercase tracking-widest">
                          <Calendar size={12} className="text-fw-green" />
                          <span>{new Date(trip.startDate).toLocaleDateString()} — {new Date(trip.endDate).toLocaleDateString()}</span>
                        </div>
                        <div className="mt-3 flex flex-wrap items-center gap-3">
                          <span className={`rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-widest ${
                            trip.status === 'confirmed' ? 'bg-fw-green/10 text-fw-green' : 'bg-slate-100 text-slate-500'
                          }`}>
                            {trip.status}
                          </span>
                          <span className={`rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-widest ${
                            trip.paymentStatus === 'paid'
                              ? (trip.status === 'cancelled' ? 'bg-rose-50 text-rose-500' : 'bg-fw-green/10 text-fw-green')
                              : trip.paymentStatus === 'refunded'
                                ? 'bg-slate-100 text-slate-500'
                                : 'bg-fw-accent/10 text-fw-accent'
                          }`}>
                            {trip.paymentStatus === 'paid'
                              ? (trip.status === 'cancelled' ? 'Refund pending' : 'Paid')
                              : trip.paymentStatus === 'refunded'
                                ? 'Refunded'
                                : 'Payment pending'}
                          </span>
                          <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">
                            {formatMoney(trip.totalPrice)}
                          </span>
                        </div>
                        {trip.nextActionLabel && (
                          <div className="traveler-trip-next-step mt-3 rounded-2xl border border-slate-100 bg-slate-50 px-4 py-3">
                            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Next step</p>
                            <p className="mt-1 text-sm font-black text-fw-dark-blue">{trip.nextActionLabel}</p>
                          </div>
                        )}
                        <BookingLifecycleStrip timeline={trip.timeline} />
                        {(trip.paymentOrderId || trip.paymentGatewayStatus || trip.paymentReference) && (
                          <div className="traveler-trip-ledger mt-3 flex flex-wrap items-center gap-2 text-[10px] font-black uppercase tracking-widest text-slate-400">
                            {trip.paymentProvider && <span>{trip.paymentProvider}</span>}
                            {trip.paymentGatewayStatus && <span>Gateway: {trip.paymentGatewayStatus}</span>}
                            {trip.paymentReference && <span>Ref: {trip.paymentReference}</span>}
                          </div>
                        )}
                      </div>
                      <div className="traveler-trip-actions">
                      {trip.status === 'confirmed' && trip.paymentStatus === 'unpaid' && trip.totalPrice > 0 ? (
                        <div className="flex w-full flex-col gap-2 sm:w-auto">
                          <button
                            type="button"
                            onClick={() => cmiCheckoutMutation.mutate(trip.id)}
                            className="inline-flex items-center justify-center rounded-xl bg-fw-green px-4 py-3 text-[10px] font-black uppercase tracking-widest text-white shadow-lg shadow-emerald-500/20 transition hover:bg-fw-dark-blue disabled:cursor-not-allowed disabled:opacity-60"
                            disabled={cmiCheckoutMutation.isPending}
                          >
                            Pay CMI
                          </button>
                          {trip.paymentOrderId && (
                            <Link
                              to={`/payment/cmi/success?order_id=${encodeURIComponent(trip.paymentOrderId)}`}
                              className="text-center text-[10px] font-black uppercase tracking-widest text-slate-400 transition hover:text-fw-green"
                            >
                              Payment Ledger
                            </Link>
                          )}
                        </div>
                      ) : trip.status === 'confirmed' && trip.paymentStatus === 'unpaid' ? (
                        <span className="inline-flex w-full items-center justify-center rounded-xl bg-fw-green/10 px-4 py-3 text-center text-[10px] font-black uppercase tracking-widest text-fw-green sm:max-w-[10rem]">
                          Confirmed
                        </span>
                      ) : trip.status === 'pending' ? (
                        <span className="inline-flex w-full items-center justify-center rounded-xl bg-slate-100 px-4 py-3 text-center text-[10px] font-black uppercase tracking-widest text-slate-500 sm:max-w-[9rem]">
                          Waiting Confirm
                        </span>
                      ) : trip.paymentOrderId ? (
                        <Link
                          to={`/payment/cmi/success?order_id=${encodeURIComponent(trip.paymentOrderId)}`}
                          className="inline-flex items-center justify-center rounded-xl bg-fw-dark-blue px-4 py-3 text-[10px] font-black uppercase tracking-widest text-white shadow-lg transition hover:bg-fw-green"
                        >
                          Payment Ledger
                        </Link>
                      ) : null}
                      {['pending', 'confirmed'].includes(trip.status) && trip.paymentStatus !== 'refunded' && (
                        <button 
                          type="button"
                          onClick={() => cancelBookingMutation.mutate(trip.id)}
                          className="h-10 w-full rounded-xl flex items-center justify-center text-slate-300 hover:text-rose-500 hover:bg-rose-50 transition-all sm:w-10"
                          disabled={cancelBookingMutation.isPending}
                          aria-label={`Cancel ${trip.name}`}
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                      </div>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <DashboardEmptyState
                  icon={Calendar}
                  title="No active trips yet"
                  description="Reserve an available stay, table, tour, or activity, then your itinerary, payment status, cancellation window, and support trail will appear here."
                  actionLabel="Browse Tours"
                  onAction={() => navigate('/tours')}
                />
              )}
            </div>
          </div>
        </div>
      )}
      
      {activeTab === 'favorites' && (
        <div className="animate-fade-in">
          <h2 className="text-3xl font-black text-fw-dark-blue mb-10 tracking-tight">Curated <span className="text-gradient">Collection</span></h2>
          {travelerData.favorites.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
              {travelerData.favorites.map(item => (
              <Link 
                key={item.id} 
                to={item.route}
                data-testid="favorite-card"
                className="group glass-card !p-0 overflow-hidden hover:shadow-2xl transition-all duration-700"
              >
                <div className="h-56 overflow-hidden relative">
                  <DashboardMedia
                    src={item.image}
                    alt={item.name}
                    label={item.type}
                    className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-110"
                  />
                  <div className="absolute top-4 left-4">
                    <span className="px-3 py-1 rounded-lg glass border-white/20 text-white text-[8px] font-black uppercase tracking-widest">{item.type}</span>
                  </div>
                </div>
                <div className="p-8">
                  <h3 className="text-xl font-black text-fw-dark-blue group-hover:text-fw-green transition-colors mb-4">{item.name}</h3>
                  <button 
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      removeFavoriteMutation.mutate(item.id);
                    }}
                    className="flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-slate-300 hover:text-rose-500 transition-colors"
                  >
                    <Trash2 size={12} /> Remove from collection
                  </button>
                </div>
              </Link>
              ))}
            </div>
          ) : (
            <DashboardEmptyState
              icon={BookmarkCheck}
              title="Your collection is ready to be shaped"
              description="Save destinations, stays, restaurants, and tours while browsing. This becomes your personal planning board."
              actionLabel="Discover Destinations"
              onAction={() => navigate('/destinations')}
            />
          )}
        </div>
      )}
      
      {activeTab === 'reviews' && (
        <div className="animate-fade-in">
          <h2 className="text-3xl font-black text-fw-dark-blue mb-10 tracking-tight">Personal <span className="text-gradient">Reviews</span></h2>
          {travelerData.recentReviews.length > 0 ? (
            <div className="grid md:grid-cols-2 gap-8">
              {travelerData.recentReviews.map(review => (
              <div key={review.id} className="glass-card p-10 group hover:shadow-2xl transition-all duration-700">
                <div className="flex justify-between items-start mb-6">
                  <div>
                    <span className="text-[10px] font-black text-fw-green uppercase tracking-widest mb-1 block">{review.itemType}</span>
                    <h3 className="text-xl font-black text-fw-dark-blue group-hover:text-fw-green transition-colors">{review.itemName}</h3>
                  </div>
                  <div className="flex gap-1">
                    {[...Array(5)].map((_, i) => (
                      <Star key={i} size={12} className={`${i < review.rating ? 'text-fw-accent fill-fw-accent' : 'text-slate-200'}`} />
                    ))}
                  </div>
                </div>
                {editingReviewId === review.id ? (
                  <form
                    className="mb-8 space-y-4"
                    onSubmit={(event) => handleReviewEditSubmit(event, review.id)}
                    data-testid="review-edit-form"
                  >
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-[120px_1fr]">
                      <div className="space-y-2">
                        <label htmlFor={`review-rating-${review.id}`} className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Rating</label>
                        <select
                          id={`review-rating-${review.id}`}
                          name="rating"
                          defaultValue={review.rating}
                          className="w-full glass p-3 rounded-2xl border-slate-200 focus:border-fw-green outline-none text-sm font-bold text-fw-dark-blue"
                        >
                          {[5, 4, 3, 2, 1].map((rating) => (
                            <option key={rating} value={rating}>{rating}</option>
                          ))}
                        </select>
                      </div>
                      <div className="space-y-2">
                        <label htmlFor={`review-comment-${review.id}`} className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Comment</label>
                        <textarea
                          id={`review-comment-${review.id}`}
                          name="comment"
                          defaultValue={review.comment}
                          rows={4}
                          minLength={10}
                          className="w-full glass p-3 rounded-2xl border-slate-200 focus:border-fw-green outline-none text-sm font-bold text-fw-dark-blue resize-none"
                          required
                        />
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-3">
                      <button
                        type="submit"
                        disabled={updateReviewMutation.isPending}
                        className="btn-primary-premium !py-3 !px-6 !rounded-xl !text-[10px] disabled:opacity-60"
                      >
                        {updateReviewMutation.isPending ? 'Saving...' : 'Save Review'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingReviewId(null)}
                        className="btn-secondary-premium !py-3 !px-6 !rounded-xl !text-[10px]"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                ) : (
                  <p className="text-slate-500 font-medium italic mb-8">"{review.comment}"</p>
                )}
                <div className="flex items-center justify-between pt-6 border-t border-slate-50">
                  <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest">{new Date(review.date).toLocaleDateString()}</span>
                  <div className="flex gap-4">
                    <button
                      type="button"
                      onClick={() => setEditingReviewId(review.id)}
                      data-testid="review-edit-button"
                      className="text-[10px] font-black text-slate-400 uppercase tracking-widest hover:text-fw-dark-blue transition-colors"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteReviewMutation.mutate(review.id)}
                      disabled={deleteReviewMutation.isPending}
                      className="text-[10px] font-black text-slate-400 uppercase tracking-widest hover:text-rose-500 transition-colors disabled:opacity-50"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              </div>
              ))}
            </div>
          ) : (
            <DashboardEmptyState
              icon={Star}
              title="No reviews written yet"
              description="After a verified experience, leave a review to improve recommendations and help other travelers choose with confidence."
              actionLabel="Explore Experiences"
              onAction={() => navigate('/tours')}
            />
          )}
        </div>
      )}
    </div>
  );
  
  const renderProfessionalDashboard = () => (
    <div className="space-y-12 animate-fade-in">
      {activeTab === 'profile' && (
        <CommandCenter
          eyebrow={t('dashboard.command.professionalEyebrow')}
          title={t('dashboard.command.professionalTitle')}
          description={t('dashboard.command.professionalDescription')}
          actions={professionalCommandActions}
        />
      )}

      {activeTab === 'profile' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
           <div className="glass-card p-10 flex flex-col items-center text-center group hover:shadow-2xl transition-all duration-700">
            <div className="relative mb-6">
              <div className="absolute -inset-2 bg-gradient-to-tr from-fw-green to-fw-accent rounded-full blur opacity-20 group-hover:opacity-40 transition-opacity"></div>
              <ResilientImage src={user?.avatar} alt={user?.name || 'Professional'} className="relative w-32 h-32 rounded-3xl object-cover border-4 border-white shadow-2xl" fallbackKicker="Partner" />
            </div>
            <h3 className="text-2xl font-black text-fw-dark-blue mb-1">{user?.name}</h3>
            <p className="text-slate-400 font-bold text-[10px] uppercase tracking-widest mb-6">{user?.email}</p>
            <span className="px-4 py-1 rounded-full bg-blue-50 text-blue-600 text-[10px] font-black uppercase tracking-widest mb-8">Professional Partner</span>
            <button 
              type="button"
              onClick={() => navigate('/professional/edit-profile')} 
              className="btn-primary-premium w-full !py-4 !rounded-2xl !text-[10px]"
            >
              Business Settings
            </button>
          </div>

          <div className="md:col-span-2 space-y-8">
            <div className="glass-card p-10">
              <h3 className="text-sm font-black text-fw-dark-blue uppercase tracking-widest mb-8">Verification Status</h3>
              <div className="flex items-center gap-8 p-8 bg-slate-50 rounded-[2.5rem] border border-slate-100">
                <div className={`w-20 h-20 rounded-[2rem] flex items-center justify-center shadow-2xl ${
                  professionalData.verificationStatus === 'verified' ? 'bg-fw-green text-white shadow-emerald-500/20' : 'bg-fw-accent text-white shadow-fw-accent/20'
                }`}>
                  {professionalData.verificationStatus === 'verified' ? <CheckCircle size={32} /> : <AlertCircle size={32} />}
                </div>
                <div>
                  <h4 className="text-xl font-black text-fw-dark-blue mb-2 capitalize">{professionalData.verificationStatus}</h4>
                  <p className="text-slate-500 font-medium text-sm leading-relaxed">
                    {professionalData.verificationStatus === 'verified' 
                      ? 'Your establishment is fully certified and visible to elite travelers worldwide.' 
                      : 'Our curation team is currently reviewing your application for the FreeWings collection.'}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
              <div className="glass-card p-10">
                <h3 className="text-sm font-black text-fw-dark-blue uppercase tracking-widest mb-8">Verification Dossier</h3>
                <form className="space-y-6" onSubmit={handleVerificationSubmit} data-testid="professional-verification-form">
                  <div className="space-y-2">
                    <label htmlFor="professional-license-number" className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">License Number</label>
                    <input
                      id="professional-license-number"
                      name="license_number"
                      type="text"
                      defaultValue={professionalProfile?.license_number ?? ''}
                      placeholder="MA-TRAVEL-2026"
                      className="w-full glass p-4 rounded-2xl border-slate-200 focus:border-fw-green outline-none font-bold text-fw-dark-blue"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <label htmlFor="professional-verification-document" className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Document</label>
                    <input
                      id="professional-verification-document"
                      name="document"
                      type="file"
                      accept=".pdf,.jpg,.png,application/pdf,image/jpeg,image/png"
                      className="w-full glass p-4 rounded-2xl border-slate-200 text-sm font-bold text-slate-500 file:mr-4 file:rounded-xl file:border-0 file:bg-fw-dark-blue file:px-4 file:py-2 file:text-[10px] file:font-black file:uppercase file:tracking-widest file:text-white"
                      required
                    />
                    {professionalProfile?.verification_document && (
                      <p className="truncate text-[10px] font-black uppercase tracking-widest text-slate-300">
                        Current file: {professionalProfile.verification_document}
                      </p>
                    )}
                  </div>
                  <button
                    type="submit"
                    disabled={submitVerificationMutation.isPending}
                    className="btn-primary-premium !py-4 !px-8 !rounded-2xl !text-[10px] disabled:opacity-60"
                  >
                    {submitVerificationMutation.isPending ? 'Submitting...' : 'Submit Verification'}
                  </button>
                </form>
              </div>

              <div className="glass-card p-10">
                <h3 className="text-sm font-black text-fw-dark-blue uppercase tracking-widest mb-8">Weekly Availability</h3>
                <div className="mb-6 rounded-2xl border border-slate-100 bg-slate-50 p-4">
                  <div className="mb-4 flex flex-wrap gap-2">
                    {[
                      ['business', 'Weekdays'],
                      ['full_week', 'Full week'],
                      ['weekend', 'Weekend'],
                      ['clear', 'Clear'],
                    ].map(([template, label]) => (
                      <button
                        key={template}
                        type="button"
                        onClick={() => applyScheduleTemplate(template as 'business' | 'full_week' | 'weekend' | 'clear')}
                        className="rounded-xl bg-white px-3 py-2 text-[10px] font-black uppercase tracking-widest text-slate-500 shadow-sm transition hover:text-fw-green"
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <div className="grid grid-cols-7 gap-2" aria-label="Weekly availability coverage">
                    {scheduleDraft.map((slot) => (
                      <div
                        key={slot.day}
                        className={`rounded-xl px-2 py-3 text-center ${
                          slot.hours.trim() ? 'bg-fw-green/10 text-fw-green' : 'bg-white text-slate-300'
                        }`}
                        title={slot.hours || 'Unavailable'}
                      >
                        <p className="text-[9px] font-black uppercase tracking-widest">{slot.day.slice(0, 3)}</p>
                        <p className="mt-1 truncate text-[9px] font-bold">{slot.hours || 'off'}</p>
                      </div>
                    ))}
                  </div>
                </div>
                <form className="space-y-4" onSubmit={handleScheduleSubmit} data-testid="professional-schedule-form">
                  {scheduleDraft.map((slot) => (
                    <div key={slot.day} className="grid grid-cols-[120px_1fr] items-center gap-4">
                      <label htmlFor={`professional-schedule-${slot.day}`} className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
                        {slot.day}
                      </label>
                      <input
                        id={`professional-schedule-${slot.day}`}
                        value={slot.hours}
                        onChange={(event) => handleScheduleChange(slot.day, event.target.value)}
                        placeholder="09:00-17:00"
                        className="w-full glass p-3 rounded-2xl border-slate-200 focus:border-fw-green outline-none text-sm font-bold text-fw-dark-blue"
                      />
                    </div>
                  ))}
                  <button
                    type="submit"
                    disabled={updateScheduleMutation.isPending}
                    className="btn-secondary-premium !mt-4 !py-4 !px-8 !rounded-2xl !text-[10px] disabled:opacity-60"
                  >
                    {updateScheduleMutation.isPending ? 'Saving...' : 'Save Availability'}
                  </button>
                </form>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-6">
              {[
                { label: 'Total Assets', value: professionalData.listings.length },
                { label: 'Active Bookings', value: professionalData.upcomingBookings.length },
                { label: 'Paid Revenue', value: formatMoney(professionalPaidRevenue) }
              ].map((stat, i) => (
                <div key={i} className="glass-card p-8 text-center group hover:bg-fw-dark-blue transition-all duration-500">
                  <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 group-hover:text-white/60 mb-2">{stat.label}</p>
                  <p className="text-2xl font-black text-fw-dark-blue group-hover:text-white">{stat.value}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
      
      {activeTab === 'listings' && (
        <div className="animate-fade-in">
          <div className="flex items-end justify-between mb-10">
            <h2 className="text-3xl font-black text-fw-dark-blue tracking-tight">Your <span className="text-gradient">Portfolio</span></h2>
            <button 
              type="button"
              onClick={openCreateListing}
              disabled={!isProfessionalVerified}
              title={isProfessionalVerified ? 'Create a tour' : 'Verification approval is required before creating tours.'}
              data-testid="open-professional-listing-form"
              className="btn-primary-premium !py-3 !px-8 !rounded-2xl !text-[10px] disabled:cursor-not-allowed disabled:opacity-50"
            >
              Add New Asset
            </button>
          </div>

          {!isProfessionalVerified && (
            <div className="mb-10 rounded-2xl border border-fw-accent/20 bg-fw-accent/10 p-6">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-widest text-fw-accent">Verification Required</p>
                  <p className="mt-1 text-sm font-bold leading-relaxed text-slate-500">
                    Tour creation and edits unlock after admin approval. Existing tours stay visible here for review or removal.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('profile')}
                  className="btn-secondary-premium !py-3 !px-6 !rounded-xl !text-[10px]"
                >
                  Open Verification
                </button>
              </div>
            </div>
          )}

          {listingEditorOpen && (
            <div className="glass-card p-10 mb-10">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between mb-8">
                <div>
                  <h3 className="text-xl font-black text-fw-dark-blue tracking-tight">
                    {editingTour ? 'Edit Tour' : 'Create Tour'}
                  </h3>
                  <p className="mt-2 text-sm font-medium text-slate-500">
                    {editingTour ? 'Changes stay with your listing and can be reviewed by travelers immediately.' : 'New tours enter the curation queue before they appear publicly.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setListingEditorOpen(false);
                    setEditingTour(null);
                  }}
                  className="text-[10px] font-black uppercase tracking-widest text-slate-400 hover:text-fw-dark-blue"
                >
                  Close
                </button>
              </div>

              <form className="grid grid-cols-1 gap-6 lg:grid-cols-2" onSubmit={handleListingSubmit} data-testid="professional-listing-form" key={editingTour?.id ?? 'new-tour'}>
                {!editingTour && (
                  <div className="space-y-2">
                    <label htmlFor="professional-tour-destination" className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Destination</label>
                    <select
                      id="professional-tour-destination"
                      name="destination_id"
                      required
                      className="w-full glass p-4 rounded-2xl border-slate-200 focus:border-fw-green outline-none font-bold text-fw-dark-blue"
                    >
                      <option value="">Choose destination</option>
                      {(destinations?.data ?? []).map((destination) => (
                        <option key={destination.id} value={destination.id}>{destination.name}</option>
                      ))}
                    </select>
                  </div>
                )}
                <div className="space-y-2">
                  <label htmlFor="professional-tour-title" className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Title</label>
                  <input id="professional-tour-title" name="title" defaultValue={editingTour?.title ?? ''} required className="w-full glass p-4 rounded-2xl border-slate-200 focus:border-fw-green outline-none font-bold text-fw-dark-blue" />
                </div>
                <div className="space-y-2 lg:col-span-2">
                  <label htmlFor="professional-tour-description" className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Description</label>
                  <textarea id="professional-tour-description" name="description" defaultValue={editingTour?.description ?? ''} required rows={4} className="w-full glass p-4 rounded-2xl border-slate-200 focus:border-fw-green outline-none font-bold text-fw-dark-blue resize-none" />
                </div>
                <div className="space-y-2">
                  <label htmlFor="professional-tour-price" className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Price MAD</label>
                  <input id="professional-tour-price" name="price" type="number" min={0} defaultValue={editingTour?.price ?? 250} required className="w-full glass p-4 rounded-2xl border-slate-200 focus:border-fw-green outline-none font-bold text-fw-dark-blue" />
                </div>
                <div className="space-y-2">
                  <label htmlFor="professional-tour-duration" className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Duration Days</label>
                  <input id="professional-tour-duration" name="duration_days" type="number" min={1} defaultValue={editingTour?.duration_days ?? 1} required className="w-full glass p-4 rounded-2xl border-slate-200 focus:border-fw-green outline-none font-bold text-fw-dark-blue" />
                </div>
                <div className="space-y-2">
                  <label htmlFor="professional-tour-capacity" className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Capacity</label>
                  <input id="professional-tour-capacity" name="capacity" type="number" min={1} defaultValue={editingTour?.capacity ?? 8} required className="w-full glass p-4 rounded-2xl border-slate-200 focus:border-fw-green outline-none font-bold text-fw-dark-blue" />
                </div>
                <div className="space-y-2">
                  <label htmlFor="professional-tour-meeting-point" className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Meeting Point</label>
                  <input id="professional-tour-meeting-point" name="meeting_point" defaultValue={editingTour?.meeting_point ?? ''} required className="w-full glass p-4 rounded-2xl border-slate-200 focus:border-fw-green outline-none font-bold text-fw-dark-blue" />
                </div>
                <div className="space-y-2 lg:col-span-2">
                  <label htmlFor="professional-tour-image-url" className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Hero Image URL</label>
                  <input id="professional-tour-image-url" name="image_url" type="url" defaultValue={editingTour?.image_urls?.[0] ?? ''} className="w-full glass p-4 rounded-2xl border-slate-200 focus:border-fw-green outline-none font-bold text-fw-dark-blue" />
                </div>
                <div className="lg:col-span-2 flex flex-wrap gap-4">
                  <button
                    type="submit"
                    disabled={createTourMutation.isPending || updateTourMutation.isPending}
                    className="btn-primary-premium !py-4 !px-10 !rounded-2xl !text-[10px] disabled:opacity-60"
                  >
                    {createTourMutation.isPending || updateTourMutation.isPending ? 'Saving...' : editingTour ? 'Save Tour' : 'Submit Tour'}
                  </button>
                  {editingTour && (
                    <button
                      type="button"
                      onClick={() => deleteTourMutation.mutate(editingTour.id)}
                      disabled={deleteTourMutation.isPending}
                      title="Tours with active bookings are archived instead of permanently deleted."
                      className="btn-secondary-premium !py-4 !px-10 !rounded-2xl !text-[10px] !text-rose-500 disabled:opacity-60"
                    >
                      {deleteTourMutation.isPending ? 'Removing...' : 'Remove Tour'}
                    </button>
                  )}
                </div>
              </form>
            </div>
          )}
          
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {professionalData.listings.map(listing => (
              <div key={listing.id} className="group glass-card !p-0 overflow-hidden hover:shadow-2xl transition-all duration-700">
                <div className="h-56 overflow-hidden relative">
                  <DashboardMedia
                    src={listing.image}
                    alt={listing.name}
                    label={listing.type}
                    className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-110"
                  />
                  <div className="absolute top-4 right-4">
                    <span className={`px-3 py-1 rounded-lg glass border-white/20 text-white text-[8px] font-black uppercase tracking-widest ${listing.status === 'active' ? 'bg-fw-green/80' : 'bg-slate-900/80'}`}>
                      {listing.status}
                    </span>
                  </div>
                </div>
                <div className="p-8">
                  <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest mb-2 block">{listing.type}</span>
                  <h3 className="text-xl font-black text-fw-dark-blue mb-6">{listing.name}</h3>
                  <div className="flex items-center gap-6 mb-8 text-[10px] font-black text-slate-400 uppercase tracking-widest">
                    <div className="flex items-center gap-2"><Star size={12} className="text-fw-accent fill-fw-accent" /> {listing.rating}</div>
                    <div className="flex items-center gap-2"><Calendar size={12} /> {listing.bookings} Bookings</div>
                  </div>
                  <div className="flex gap-4">
                    <button
                      type="button"
                      onClick={() => {
                        const tour = professionalListings?.find((item) => item.id === listing.id);
                        if (tour) openEditListing(tour);
                      }}
                      disabled={!isProfessionalVerified}
                      title={isProfessionalVerified ? 'Edit tour' : 'Verification approval is required before editing tours.'}
                      className="flex-1 btn-secondary-premium !py-3 !rounded-xl !text-[10px] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteTourMutation.mutate(listing.id)}
                      disabled={deleteTourMutation.isPending}
                      title="Tours with active bookings are archived instead of permanently deleted."
                      className="flex-1 glass p-3 rounded-xl text-[10px] font-black uppercase tracking-widest text-rose-400 hover:text-rose-600 transition-all disabled:opacity-50"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            ))}
            {professionalData.listings.length === 0 && !listingEditorOpen && (
              <div className="lg:col-span-3">
                <DashboardEmptyState
                  icon={Plus}
                  title={isProfessionalVerified ? 'Create your first market-ready tour' : 'Verification unlocks portfolio creation'}
                  description={isProfessionalVerified
                    ? 'Start with one exceptional experience: clear meeting point, capacity, pricing, and a strong visual identity.'
                    : 'Submit your license and document so admins can approve your partner account before new tours go live.'}
                  actionLabel={isProfessionalVerified ? 'Create Tour' : 'Open Verification'}
                  onAction={isProfessionalVerified ? openCreateListing : () => setActiveTab('profile')}
                />
              </div>
            )}
          </div>
        </div>
      )}
      
      {activeTab === 'bookings' && (
        <div className="animate-fade-in">
          <div className="mb-10 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h2 className="text-3xl font-black text-fw-dark-blue tracking-tight">Active <span className="text-gradient">Reservations</span></h2>
              <p className="mt-2 text-sm font-bold text-slate-400">
                {filteredProfessionalBookings.length} of {professionalData.upcomingBookings.length} reservation{professionalData.upcomingBookings.length === 1 ? '' : 's'} in the current view
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-3 lg:min-w-[620px]">
              <input
                type="search"
                value={professionalBookingSearch}
                onChange={(event) => setProfessionalBookingSearch(event.target.value)}
                placeholder="Search guest or tour"
                className="min-h-12 rounded-2xl border border-slate-200 bg-white px-4 text-sm font-bold text-fw-dark-blue outline-none transition-colors placeholder:text-slate-300 focus:border-fw-green"
              />
              <select
                value={professionalBookingStatusFilter}
                onChange={(event) => setProfessionalBookingStatusFilter(event.target.value as typeof professionalBookingStatusFilter)}
                className="min-h-12 rounded-2xl border border-slate-200 bg-white px-4 text-sm font-black text-fw-dark-blue outline-none transition-colors focus:border-fw-green"
                aria-label="Filter professional bookings by status"
              >
                <option value="all">All statuses</option>
                <option value="pending">Pending</option>
                <option value="confirmed">Confirmed</option>
                <option value="rejected">Rejected</option>
                <option value="cancelled">Cancelled</option>
              </select>
              <select
                value={professionalBookingPaymentFilter}
                onChange={(event) => setProfessionalBookingPaymentFilter(event.target.value as typeof professionalBookingPaymentFilter)}
                className="min-h-12 rounded-2xl border border-slate-200 bg-white px-4 text-sm font-black text-fw-dark-blue outline-none transition-colors focus:border-fw-green"
                aria-label="Filter professional bookings by payment status"
              >
                <option value="all">All payments</option>
                <option value="unpaid">Unpaid</option>
                <option value="paid">Paid</option>
                <option value="refunded">Refunded</option>
              </select>
            </div>
          </div>

          <div className="mb-8 grid gap-4 md:grid-cols-4">
            {[
              { label: 'Pending response', value: professionalPendingBookings, tone: professionalPendingBookings > 0 ? 'text-fw-accent' : 'text-fw-green' },
              { label: 'Confirmed unpaid', value: professionalUnpaidConfirmed, tone: professionalUnpaidConfirmed > 0 ? 'text-rose-500' : 'text-fw-green' },
              { label: 'Pipeline', value: formatMoney(professionalRevenuePipeline), tone: 'text-fw-dark-blue' },
              { label: 'Paid', value: formatMoney(professionalPaidRevenue), tone: 'text-fw-green' },
            ].map((item) => (
              <div key={item.label} className="glass-card p-5">
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">{item.label}</p>
                <p className={`mt-2 text-2xl font-black ${item.tone}`}>{item.value}</p>
              </div>
            ))}
          </div>

          <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
            <label className="inline-flex items-center gap-3 text-[10px] font-black uppercase tracking-widest text-slate-500">
              <input
                type="checkbox"
                checked={filteredProfessionalBookings.length > 0 && selectedProfessionalBookingIds.length === filteredProfessionalBookings.length}
                onChange={(event) => {
                  setSelectedProfessionalBookingIds(event.target.checked ? filteredProfessionalBookings.map((booking) => booking.id) : []);
                }}
                className="h-4 w-4 rounded border-slate-300 text-fw-green focus:ring-fw-green"
              />
              {selectedProfessionalBookingIds.length} selected
            </label>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => bulkProfessionalBookingMutation.mutate({ action: 'confirm', ids: selectedProfessionalPendingRows.map((booking) => booking.id) })}
                disabled={selectedProfessionalPendingRows.length === 0 || bulkProfessionalBookingMutation.isPending}
                className="rounded-xl bg-fw-green px-4 py-3 text-[10px] font-black uppercase tracking-widest text-white shadow-lg shadow-emerald-500/10 transition hover:bg-fw-dark-blue disabled:cursor-not-allowed disabled:opacity-40"
              >
                Confirm selected pending
              </button>
              <button
                type="button"
                onClick={() => bulkProfessionalBookingMutation.mutate({ action: 'reject', ids: selectedProfessionalPendingRows.map((booking) => booking.id) })}
                disabled={selectedProfessionalPendingRows.length === 0 || bulkProfessionalBookingMutation.isPending}
                className="rounded-xl bg-rose-50 px-4 py-3 text-[10px] font-black uppercase tracking-widest text-rose-500 transition hover:bg-rose-500 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
              >
                Reject selected pending
              </button>
            </div>
          </div>

          <div className="glass-card !p-0 overflow-hidden shadow-2xl">
            <div className="overflow-x-auto">
            <table className="w-full min-w-[1040px] text-left border-collapse">
              <thead>
                <tr className="bg-fw-dark-blue text-white">
                  <th className="px-6 py-6 text-[10px] font-black uppercase tracking-widest">
                    <span className="sr-only">Select</span>
                  </th>
                  <th className="px-8 py-6 text-[10px] font-black uppercase tracking-widest">Experience</th>
                  <th className="px-8 py-6 text-[10px] font-black uppercase tracking-widest">Guest</th>
                  <th className="px-8 py-6 text-[10px] font-black uppercase tracking-widest">Date</th>
                  <th className="px-8 py-6 text-[10px] font-black uppercase tracking-widest">Party</th>
                  <th className="px-8 py-6 text-[10px] font-black uppercase tracking-widest">Status</th>
                  <th className="px-8 py-6 text-[10px] font-black uppercase tracking-widest">Payment</th>
                  <th className="px-8 py-6 text-[10px] font-black uppercase tracking-widest text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredProfessionalBookings.map(booking => (
                  <tr key={booking.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-6">
                      <input
                        type="checkbox"
                        checked={selectedProfessionalBookingIds.includes(booking.id)}
                        onChange={(event) => {
                          setSelectedProfessionalBookingIds((current) => (
                            event.target.checked
                              ? Array.from(new Set([...current, booking.id]))
                              : current.filter((id) => id !== booking.id)
                          ));
                        }}
                        aria-label={`Select booking for ${booking.tourName}`}
                        className="h-4 w-4 rounded border-slate-300 text-fw-green focus:ring-fw-green"
                      />
                    </td>
                    <td className="px-8 py-6 font-black text-fw-dark-blue text-sm">{booking.tourName}</td>
                    <td className="px-8 py-6 font-bold text-slate-500 text-sm">{booking.customerName}</td>
                    <td className="px-8 py-6 font-bold text-slate-400 text-xs uppercase tracking-widest">{new Date(booking.date).toLocaleDateString()}</td>
                    <td className="px-8 py-6 font-black text-fw-dark-blue text-sm">{booking.people} Persons</td>
                    <td className="px-8 py-6">
                      <span className={`px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${
                        booking.status === 'confirmed' ? 'bg-fw-green/10 text-fw-green' : 'bg-fw-accent/10 text-fw-accent'
                      }`}>
                        {booking.status}
                      </span>
                    </td>
                    <td className="px-8 py-6">
                      <span className={`px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${
                        booking.paymentStatus === 'paid' ? 'bg-fw-green/10 text-fw-green' : 'bg-slate-100 text-slate-400'
                      }`}>
                        {booking.paymentStatus}
                      </span>
                      <BookingLifecycleStrip timeline={booking.timeline} compact />
                      {(booking.paymentOrderId || booking.paymentGatewayStatus || booking.paymentReference) && (
                        <div className="mt-3 space-y-1 text-[10px] font-black uppercase tracking-widest text-slate-300">
                          {booking.paymentOrderId && <p className="font-mono">{booking.paymentOrderId}</p>}
                          {booking.paymentGatewayStatus && <p>Gateway: {booking.paymentGatewayStatus}</p>}
                          {booking.paymentReference && <p>Ref: {booking.paymentReference}</p>}
                        </div>
                      )}
                    </td>
                    <td className="px-8 py-6 text-right">
                      {booking.status === 'pending' ? (
                        <div className="flex justify-end gap-3">
                          <button
                            type="button"
                            onClick={() => confirmBookingMutation.mutate(booking.id)}
                            disabled={confirmBookingMutation.isPending || rejectBookingMutation.isPending}
                            className="text-[10px] font-black text-fw-green uppercase tracking-widest hover:text-fw-dark-blue disabled:opacity-40 transition-colors"
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => rejectBookingMutation.mutate(booking.id)}
                            disabled={confirmBookingMutation.isPending || rejectBookingMutation.isPending}
                            className="text-[10px] font-black text-rose-500 uppercase tracking-widest hover:text-fw-dark-blue disabled:opacity-40 transition-colors"
                          >
                            Reject
                          </button>
                        </div>
                      ) : (
                        <span className="text-[10px] font-black uppercase tracking-widest text-slate-300">Locked</span>
                      )}
                    </td>
                  </tr>
                ))}
                {filteredProfessionalBookings.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-8 py-12">
                      <DashboardEmptyState
                        icon={Calendar}
                        title={professionalData.upcomingBookings.length === 0 ? 'No guest reservations yet' : 'No reservations match these filters'}
                        description={professionalData.upcomingBookings.length === 0
                          ? 'Once travelers request your experiences, this board becomes the place to confirm, reject, and monitor payment status.'
                          : 'Clear the search, status, or payment filters to return to the full booking queue.'}
                        actionLabel={professionalData.upcomingBookings.length === 0 ? 'Review Listings' : 'Clear Filters'}
                        onAction={professionalData.upcomingBookings.length === 0 ? () => setActiveTab('listings') : () => {
                          setProfessionalBookingSearch('');
                          setProfessionalBookingStatusFilter('all');
                          setProfessionalBookingPaymentFilter('all');
                        }}
                      />
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
  
  const renderAdminDashboard = () => (
    <div className="space-y-12 animate-fade-in">
      {activeTab === 'profile' && (
        <CommandCenter
          eyebrow={t('dashboard.command.adminEyebrow')}
          title={t('dashboard.command.adminTitle')}
          description={t('dashboard.command.adminDescription')}
          actions={adminCommandActions}
        />
      )}

      {activeTab === 'profile' && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          {[
            { label: 'Elite Members', value: adminData.stats.users, icon: User, color: 'bg-blue-500' },
            { label: 'Royal Bookings', value: adminData.stats.bookings, icon: Calendar, color: 'bg-emerald-500' },
            { label: 'Destinations', value: adminData.stats.destinations, icon: MapPin, color: 'bg-fw-accent' },
            { label: 'Support Inbox', value: adminData.stats.inbox, icon: Mail, color: 'bg-purple-500' }
          ].map((stat, i) => (
            <div key={i} className="glass-card p-8 group hover:bg-fw-dark-blue transition-all duration-500">
               <p className="text-[10px] font-black uppercase tracking-widest text-slate-400 group-hover:text-white/60 mb-2">{stat.label}</p>
               <p className="text-3xl font-black text-fw-dark-blue group-hover:text-white">{stat.value}</p>
            </div>
          ))}

          <div className="md:col-span-4 rounded-[2rem] bg-fw-dark-blue p-8 text-white shadow-2xl shadow-slate-900/20">
            <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div>
                <p className="mb-3 text-[10px] font-black uppercase tracking-[0.28em] text-fw-green">Platform Health</p>
                <h3 className="text-3xl font-black tracking-tight text-white">Operations integrity layer</h3>
                <p className="mt-3 max-w-2xl text-sm font-bold leading-6 text-white/55">
                  Live diagnostics for infrastructure checks, payment exposure, partner verification, and support queues.
                </p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/5 px-5 py-4">
                <p className="text-[10px] font-black uppercase tracking-widest text-white/40">Status</p>
                <p className={`mt-1 text-2xl font-black capitalize ${operationalHealthStatus === 'ok' ? 'text-fw-green' : 'text-fw-accent'}`}>
                  {operationalHealthStatus}
                </p>
              </div>
            </div>

            <div className="grid gap-4 lg:grid-cols-4">
              {(healthChecks.length > 0 ? healthChecks : [['database', { status: 'unknown' }], ['cache', { status: 'unknown' }], ['storage', { status: 'unknown' }], ['queue', { status: 'unknown' }]]).map(([name, check]) => (
                <div key={name} className="rounded-2xl border border-white/10 bg-white/5 p-5">
                  <p className="text-[10px] font-black uppercase tracking-widest text-white/40">{name.replace('-', ' ')}</p>
                  <p className={`mt-3 text-xl font-black capitalize ${check.status === 'ok' ? 'text-fw-green' : 'text-fw-accent'}`}>
                    {check.status}
                  </p>
                  {'latency_ms' in check && (
                    <p className="mt-1 text-[10px] font-black uppercase tracking-widest text-white/35">{String(check.latency_ms)} ms</p>
                  )}
                </div>
              ))}
            </div>

            <div className="mt-6 grid gap-4 md:grid-cols-4">
              {[
                { label: 'Confirmed unpaid', value: adminHealth?.operations?.confirmed_unpaid_bookings ?? 0 },
                { label: 'Pending bookings', value: adminHealth?.operations?.pending_bookings ?? 0 },
                { label: 'Partner verifications', value: adminHealth?.operations?.pending_partner_verifications ?? 0 },
                { label: 'Health exceptions', value: degradedHealthChecks },
              ].map((item) => (
                <div key={item.label} className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
                  <p className="text-[10px] font-black uppercase tracking-widest text-white/40">{item.label}</p>
                  <p className="mt-2 text-2xl font-black text-white">{item.value}</p>
                </div>
              ))}
            </div>

            {adminHealth?.request_id && (
              <p className="mt-6 font-mono text-[10px] font-bold uppercase tracking-wider text-white/35">
                Last diagnostic request: {adminHealth.request_id}
              </p>
            )}
          </div>
          
          <div className="md:col-span-4 glass-card p-10">
            <h3 className="text-xl font-black text-fw-dark-blue mb-8 tracking-tight">System <span className="text-gradient">Oversight</span></h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <button type="button" onClick={() => setActiveTab('users')} className="glass p-6 rounded-[2rem] border-slate-100 text-[10px] font-black uppercase tracking-widest text-slate-400 hover:text-fw-dark-blue hover:border-fw-green transition-all">Manage Users</button>
              <button type="button" onClick={() => setActiveTab('financials')} className="glass p-6 rounded-[2rem] border-slate-100 text-[10px] font-black uppercase tracking-widest text-slate-400 hover:text-fw-dark-blue hover:border-fw-green transition-all">Financials</button>
              <button type="button" onClick={() => setActiveTab('audit-logs')} className="glass p-6 rounded-[2rem] border-slate-100 text-[10px] font-black uppercase tracking-widest text-slate-400 hover:text-fw-dark-blue hover:border-fw-green transition-all">Logs</button>
              <button type="button" onClick={() => setActiveTab('support-inbox')} className="glass p-6 rounded-[2rem] border-slate-100 text-[10px] font-black uppercase tracking-widest text-slate-400 hover:text-fw-dark-blue hover:border-fw-green transition-all">Support</button>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'users' && (
        <div className="animate-fade-in">
          <div className="mb-10 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <h2 className="text-3xl font-black text-fw-dark-blue tracking-tight">User <span className="text-gradient">Operations</span></h2>
              <p className="mt-2 text-sm font-medium text-slate-500">
                {adminUsers?.meta?.total ?? 0} account{(adminUsers?.meta?.total ?? 0) === 1 ? '' : 's'} matching current filters
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                type="search"
                value={adminUserSearch}
                onChange={(event) => setAdminUserSearch(event.target.value)}
                placeholder="Search name or email"
                className="h-12 min-w-[260px] rounded-2xl border border-slate-200 bg-white px-5 text-sm font-bold text-fw-dark-blue outline-none transition-colors placeholder:text-slate-300 focus:border-fw-green"
              />
              <div className="flex rounded-2xl border border-slate-200 bg-white p-1">
                {(['all', 'traveler', 'professional', 'admin'] as const).map((role) => (
                  <button
                    key={role}
                    type="button"
                    onClick={() => setAdminUserRoleFilter(role)}
                    className={`rounded-xl px-4 py-3 text-[10px] font-black uppercase tracking-widest transition-all ${
                      adminUserRoleFilter === role ? 'bg-fw-dark-blue text-white shadow-lg' : 'text-slate-400 hover:text-fw-dark-blue'
                    }`}
                  >
                    {role}
                  </button>
                ))}
              </div>
              <select
                value={adminUserStatusFilter}
                onChange={(event) => setAdminUserStatusFilter(event.target.value as typeof adminUserStatusFilter)}
                className="h-12 rounded-2xl border border-slate-200 bg-white px-4 text-sm font-black text-fw-dark-blue outline-none transition-colors focus:border-fw-green"
                aria-label="Filter accounts by status"
              >
                <option value="all">All statuses</option>
                <option value="active">Active</option>
                <option value="suspended">Suspended</option>
              </select>
            </div>
          </div>

          <div className="mb-8 grid grid-cols-1 gap-6 md:grid-cols-3">
            {[
              { label: 'Travelers', value: adminStats?.travelers_count ?? 0 },
              { label: 'Professionals', value: adminStats?.professionals_count ?? 0 },
              { label: 'Pending Verifications', value: adminData.stats.verifications },
            ].map((stat) => (
              <div key={stat.label} className="glass-card p-8">
                <p className="mb-2 text-[10px] font-black uppercase tracking-widest text-slate-400">{stat.label}</p>
                <p className="text-3xl font-black text-fw-dark-blue">{stat.value}</p>
              </div>
            ))}
          </div>

          <div className="glass-card !p-0 overflow-hidden shadow-2xl">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left border-collapse">
                <thead>
                  <tr className="bg-fw-dark-blue text-white">
                    <th className="px-8 py-6 text-[10px] font-black uppercase tracking-widest">Member</th>
                    <th className="px-8 py-6 text-[10px] font-black uppercase tracking-widest">Role</th>
                    <th className="px-8 py-6 text-[10px] font-black uppercase tracking-widest">Status</th>
                    <th className="px-8 py-6 text-[10px] font-black uppercase tracking-widest">Joined</th>
                    <th className="px-8 py-6 text-[10px] font-black uppercase tracking-widest">Partner Status</th>
                    <th className="px-8 py-6 text-[10px] font-black uppercase tracking-widest text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {adminUserRows.map((account: ApiUser) => (
                    <tr key={account.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-8 py-6">
                        <div className="flex items-center gap-4">
                          <ResilientImage
                            src={account.avatar}
                            alt={account.name}
                            className="h-12 w-12 rounded-2xl object-cover shadow-lg"
                            fallbackKicker="User"
                          />
                          <div>
                            <p className="font-black text-fw-dark-blue text-sm">{account.name}</p>
                            <p className="font-bold text-slate-400 text-xs">{account.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-8 py-6">
                        <select
                          value={account.role}
                          onChange={(event) => updateAdminUserMutation.mutate({
                            id: account.id,
                            data: {
                              role: event.target.value as ApiUser['role'],
                              note: `Role changed from ${account.role} to ${event.target.value} from dashboard.`,
                            },
                          })}
                          disabled={updateAdminUserMutation.isPending || account.id === user?.id}
                          className={`min-h-10 rounded-2xl border px-4 text-[10px] font-black uppercase tracking-widest outline-none transition focus:border-fw-green disabled:cursor-not-allowed disabled:opacity-50 ${
                            account.role === 'admin' ? 'border-fw-dark-blue bg-fw-dark-blue text-white' : account.role === 'professional' ? 'border-blue-100 bg-blue-50 text-blue-600' : 'border-fw-green/10 bg-fw-green/10 text-fw-green'
                          }`}
                          aria-label={`Change role for ${account.name}`}
                        >
                          <option value="traveler">traveler</option>
                          <option value="professional">professional</option>
                          <option value="admin">admin</option>
                        </select>
                      </td>
                      <td className="px-8 py-6">
                        <span className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-[10px] font-black uppercase tracking-widest ${
                          accountStatus(account) === 'suspended' ? 'bg-rose-50 text-rose-500' : 'bg-fw-green/10 text-fw-green'
                        }`}>
                          {accountStatus(account) === 'suspended' ? <Ban size={12} /> : <CheckCircle size={12} />}
                          {accountStatus(account)}
                        </span>
                      </td>
                      <td className="px-8 py-6 font-bold text-slate-400 text-xs uppercase tracking-widest">
                        {account.created_at ? new Date(account.created_at).toLocaleDateString() : 'Unknown'}
                      </td>
                      <td className="px-8 py-6">
                        {account.professional ? (
                          <span className="px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-widest bg-slate-100 text-slate-500">
                            {account.professional.verification_status}
                          </span>
                        ) : (
                          <span className="text-[10px] font-black uppercase tracking-widest text-slate-300">Not applicable</span>
                        )}
                      </td>
                      <td className="px-8 py-6 text-right">
                        <div className="flex flex-wrap justify-end gap-3">
                          {accountStatus(account) === 'suspended' ? (
                            <button
                              type="button"
                              onClick={() => updateAdminUserMutation.mutate({
                                id: account.id,
                                data: {
                                  account_status: 'active',
                                  note: 'Account reactivated from admin dashboard.',
                                },
                              })}
                              disabled={updateAdminUserMutation.isPending}
                              className="inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-fw-green transition-colors hover:text-fw-dark-blue disabled:opacity-40"
                            >
                              <RotateCcw size={13} />
                              Reactivate
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => updateAdminUserMutation.mutate({
                                id: account.id,
                                data: {
                                  account_status: 'suspended',
                                  note: 'Account suspended from admin dashboard.',
                                },
                              })}
                              disabled={updateAdminUserMutation.isPending || account.id === user?.id}
                              className="inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-rose-500 transition-colors hover:text-fw-dark-blue disabled:opacity-40"
                            >
                              <Ban size={13} />
                              Suspend
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => retireAdminUserMutation.mutate(account.id)}
                            disabled={retireAdminUserMutation.isPending || account.id === user?.id || accountStatus(account) === 'suspended'}
                            className="inline-flex items-center gap-2 text-[10px] font-black uppercase tracking-widest text-slate-400 transition-colors hover:text-rose-500 disabled:opacity-40"
                            title="Retire preserves booking and audit history while revoking access."
                          >
                            <Trash2 size={13} />
                            Retire
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {!adminUsersLoading && adminUserRows.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-8 py-12">
                        <DashboardEmptyState
                          icon={User}
                          title="No users match this view"
                          description="Adjust the search text or role filter to widen the account operations view."
                          actionLabel="Reset Filters"
                          onAction={resetAdminUserFilters}
                        />
                      </td>
                    </tr>
                  )}
                  {adminUsersLoading && (
                    <tr>
                      <td colSpan={6} className="px-8 py-12 text-center text-[10px] font-black uppercase tracking-widest text-slate-300">
                        Loading users
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'support-inbox' && (
        <div className="animate-fade-in">
          <h2 className="text-3xl font-black text-fw-dark-blue mb-10 tracking-tight">Support <span className="text-gradient">Inbox</span></h2>
          <div className="grid md:grid-cols-2 gap-8">
            {contactMessageRows.map((message) => (
              <div key={message.id} className="glass-card p-8">
                <div className="flex items-start justify-between gap-4 mb-6">
                  <div>
                    <p className="text-[10px] font-black text-fw-green uppercase tracking-widest mb-2">{message.category}</p>
                    <h3 className="text-xl font-black text-fw-dark-blue">{message.subject}</h3>
                    <p className="text-xs font-bold text-slate-400 mt-2">{message.name} • {message.email}</p>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest ${
                    message.priority === 'high' ? 'bg-rose-50 text-rose-500' : 'bg-slate-100 text-slate-500'
                  }`}>
                    {message.priority}
                  </span>
                </div>
                <p className="text-slate-500 font-medium leading-relaxed mb-8 line-clamp-4">{message.message}</p>
                <div className="flex flex-wrap items-center justify-between gap-4 pt-6 border-t border-slate-100">
                  <span className="px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-widest bg-fw-accent/10 text-fw-accent">
                    {message.status.replace('_', ' ')}
                  </span>
                  <div className="flex gap-4">
                    {message.status === 'new' && (
                      <button
                        type="button"
                        onClick={() => updateContactMessageMutation.mutate({ id: message.id, data: { status: 'in_progress' } })}
                        disabled={updateContactMessageMutation.isPending}
                        className="text-[10px] font-black text-fw-green uppercase tracking-widest hover:text-fw-dark-blue disabled:opacity-40 transition-colors"
                      >
                        Start
                      </button>
                    )}
                    {message.priority !== 'high' && (
                      <button
                        type="button"
                        onClick={() => updateContactMessageMutation.mutate({ id: message.id, data: { priority: 'high' } })}
                        disabled={updateContactMessageMutation.isPending}
                        className="text-[10px] font-black text-rose-500 uppercase tracking-widest hover:text-fw-dark-blue disabled:opacity-40 transition-colors"
                      >
                        Escalate
                      </button>
                    )}
                    {message.status !== 'resolved' && (
                      <button
                        type="button"
                        onClick={() => updateContactMessageMutation.mutate({ id: message.id, data: { status: 'resolved' } })}
                        disabled={updateContactMessageMutation.isPending}
                        className="text-[10px] font-black text-slate-400 uppercase tracking-widest hover:text-fw-dark-blue disabled:opacity-40 transition-colors"
                      >
                        Resolve
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
            {contactMessageRows.length === 0 && (
              <div className="md:col-span-2">
                <DashboardEmptyState
                  icon={LifeBuoy}
                  title="Support inbox is clear"
                  description="New, escalated, and resolved traveler or partner messages will appear here for triage."
                  actionLabel="Open Audit Trail"
                  onAction={() => setActiveTab('audit-logs')}
                />
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'financials' && (
        <div className="animate-fade-in">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              <h2 className="text-3xl font-black text-fw-dark-blue tracking-tight">Payment <span className="text-gradient">Reconciliation</span></h2>
              <p className="text-sm font-bold text-slate-400 mt-2">
                {adminBookings?.meta?.total ?? 0} booking{(adminBookings?.meta?.total ?? 0) === 1 ? '' : 's'} matching current filters
              </p>
            </div>
            <div className="glass px-6 py-4 rounded-2xl border-slate-100">
              <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Paid Revenue</p>
              <p className="text-2xl font-black text-fw-dark-blue">{formatMoney(adminData.stats.revenue)}</p>
            </div>
          </div>

          <div className="mb-6 grid gap-4 md:grid-cols-4">
            {[
              { label: 'Filtered paid', value: formatMoney(adminBookingSummary.gross_paid), tone: 'text-fw-green' },
              { label: 'Outstanding', value: formatMoney(adminBookingSummary.outstanding_confirmed), tone: 'text-fw-accent' },
              { label: 'Refunded', value: formatMoney(adminBookingSummary.refunded_total), tone: 'text-rose-500' },
              { label: 'Needs action', value: `${adminBookingSummary.pending_count + adminBookingSummary.unpaid_count}`, tone: 'text-fw-dark-blue' },
            ].map((item) => (
              <div key={item.label} className="glass-card p-5">
                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">{item.label}</p>
                <p className={`mt-2 text-2xl font-black ${item.tone}`}>{item.value}</p>
              </div>
            ))}
          </div>

          <div className="mb-8 grid gap-5 xl:grid-cols-[0.9fr_1.1fr]">
            <div className="glass-card border-fw-green/10 p-6">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.24em] text-fw-green">CMI Virtual Account</p>
                  <h3 className="mt-2 text-2xl font-black tracking-tight text-fw-dark-blue">Gateway readiness</h3>
                  <p className="mt-2 max-w-xl text-sm font-semibold leading-6 text-slate-500">
                    Mock mode gives FreeWings a complete virtual CMI account for demos and QA. Production remains separate until live merchant credentials are issued.
                  </p>
                </div>
                <span className={`inline-flex min-h-10 items-center justify-center rounded-full px-4 text-[10px] font-black uppercase tracking-widest ${
                  cmiConfig?.ready_for_production
                    ? 'bg-fw-green/10 text-fw-green'
                    : cmiConfig?.ready_for_checkout
                      ? 'bg-amber-50 text-amber-600'
                      : 'bg-rose-50 text-rose-500'
                }`}>
                  {cmiConfig?.ready_for_production ? 'Production ready' : cmiConfig?.virtual_account_enabled ? 'Virtual ready' : cmiConfig?.ready_for_checkout ? 'Staging ready' : 'Blocked'}
                </span>
              </div>

              <div className="mt-6 grid gap-3 sm:grid-cols-3">
                {[
                  { label: 'Mode', value: cmiConfig?.environment ?? 'unknown' },
                  { label: 'Blockers', value: String(cmiConfig?.blocking_count ?? 0) },
                  { label: 'Account', value: cmiConfig?.public_config.virtual_account ?? (cmiConfig?.certification_enabled ? 'Certification fixtures' : 'Live CMI') },
                ].map((item) => (
                  <div key={item.label} className="rounded-2xl border border-slate-100 bg-white/75 p-4">
                    <p className="text-[9px] font-black uppercase tracking-widest text-slate-400">{item.label}</p>
                    <p className="mt-2 break-words text-sm font-black text-fw-dark-blue">{item.value}</p>
                  </div>
                ))}
              </div>

              <div className="mt-5 rounded-2xl border border-slate-100 bg-slate-50 p-4">
                <p className="text-[9px] font-black uppercase tracking-widest text-slate-400">Public gateway config</p>
                <div className="mt-3 space-y-2 text-xs font-bold leading-5 text-slate-600">
                  <p className="break-all">Gateway: {cmiConfig?.public_config.gateway_url ?? 'not configured'}</p>
                  <p className="break-all">Callback: {cmiConfig?.public_config.callback_url ?? 'not configured'}</p>
                  <p>Currency: {cmiConfig?.public_config.currency ?? 'n/a'} · Store: {cmiConfig?.public_config.store_type ?? 'n/a'} · Type: {cmiConfig?.public_config.transaction_type ?? 'n/a'}</p>
                </div>
              </div>

              <div className="mt-5 rounded-2xl border border-slate-100 bg-white p-4">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <p className="text-[9px] font-black uppercase tracking-widest text-slate-400">Certification replay</p>
                    <p className="mt-1 text-xs font-bold leading-5 text-slate-500">
                      Replay a signed virtual callback against the real CMI reconciliation path.
                    </p>
                  </div>
                  <span className={`rounded-full px-3 py-2 text-[9px] font-black uppercase tracking-widest ${
                    cmiFixtureReplayAvailable
                      ? 'bg-fw-green/10 text-fw-green'
                      : 'bg-slate-100 text-slate-400'
                  }`}>
                    {cmiFixtureReplayAvailable ? 'Available' : 'Disabled'}
                  </span>
                </div>

                <div className="mt-4 grid gap-3 lg:grid-cols-[1.4fr_0.9fr_0.75fr_auto]">
                  <select
                    value={cmiReplayBookingId}
                    onChange={(event) => setCmiReplayBookingId(event.target.value)}
                    disabled={!cmiFixtureReplayAvailable}
                    data-testid="admin-cmi-replay-booking"
                    className="min-h-11 rounded-2xl border border-slate-100 bg-slate-50 px-4 text-xs font-bold text-fw-dark-blue outline-none focus:border-fw-green disabled:cursor-not-allowed disabled:opacity-60"
                    aria-label="Select booking for CMI certification replay"
                  >
                    <option value="">Select confirmed unpaid booking</option>
                    {cmiReplayBookings.map((booking) => (
                      <option key={booking.id} value={booking.id}>
                        {bookingEntityName(booking.bookable, booking.bookable_type)} · {formatMoney(booking.total_price)}
                      </option>
                    ))}
                  </select>
                  <select
                    value={cmiReplayScenario}
                    onChange={(event) => setCmiReplayScenario(event.target.value as typeof cmiReplayScenario)}
                    disabled={!cmiFixtureReplayAvailable}
                    data-testid="admin-cmi-replay-scenario"
                    className="min-h-11 rounded-2xl border border-slate-100 bg-slate-50 px-4 text-xs font-bold text-fw-dark-blue outline-none focus:border-fw-green disabled:cursor-not-allowed disabled:opacity-60"
                    aria-label="Select CMI certification replay scenario"
                  >
                    <option value="approved">Approved</option>
                    <option value="declined">Declined</option>
                    <option value="authentication_failed">3DS failed</option>
                  </select>
                  <input
                    type="number"
                    min="1"
                    value={cmiReplayAmount}
                    onChange={(event) => setCmiReplayAmount(event.target.value)}
                    placeholder="Override MAD"
                    disabled={!cmiFixtureReplayAvailable}
                    data-testid="admin-cmi-replay-amount"
                    className="min-h-11 rounded-2xl border border-slate-100 bg-slate-50 px-4 text-xs font-bold text-fw-dark-blue outline-none focus:border-fw-green disabled:cursor-not-allowed disabled:opacity-60"
                    aria-label="Optional CMI replay amount override"
                  />
                  <button
                    type="button"
                    onClick={() => replayCmiCertificationMutation.mutate()}
                    disabled={
                      replayCmiCertificationMutation.isPending
                      || !cmiReplayBookingId
                      || !cmiFixtureReplayAvailable
                    }
                    data-testid="admin-cmi-replay-submit"
                    className="inline-flex min-h-11 items-center justify-center rounded-2xl bg-fw-dark-blue px-5 text-[10px] font-black uppercase tracking-widest text-white transition hover:bg-fw-green disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Replay
                  </button>
                </div>
              </div>
            </div>

            <div className="glass-card p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[10px] font-black uppercase tracking-[0.24em] text-slate-400">Certification checklist</p>
                  <h3 className="mt-2 text-xl font-black tracking-tight text-fw-dark-blue">What must be fixed before live CMI</h3>
                </div>
                <span className="rounded-full bg-slate-100 px-3 py-2 text-[10px] font-black uppercase tracking-widest text-slate-500">
                  {cmiBlockingChecks.length + cmiWarningChecks.length} open
                </span>
              </div>

              <div className="mt-5 space-y-3">
                {[...cmiBlockingChecks, ...cmiWarningChecks].slice(0, 5).map((check) => (
                  <div key={check.key} className={`rounded-2xl border p-4 ${
                    check.severity === 'blocking'
                      ? 'border-rose-100 bg-rose-50 text-rose-700'
                      : 'border-amber-100 bg-amber-50 text-amber-700'
                  }`}>
                    <p className="text-[9px] font-black uppercase tracking-widest">{check.severity}</p>
                    <p className="mt-1 text-sm font-black leading-6">{check.message}</p>
                  </div>
                ))}

                {cmiBlockingChecks.length === 0 && cmiWarningChecks.length === 0 && (
                  <DashboardEmptyState
                    icon={ShieldCheck}
                    title="CMI configuration checks are clean"
                    description="The configured mode passes all current gateway, callback, currency, signing, and credential safety checks."
                  />
                )}
              </div>
            </div>
          </div>

          <div className="mb-8 grid gap-6 xl:grid-cols-[0.85fr_1.15fr]">
            <div className="rounded-[2rem] bg-fw-dark-blue p-8 text-white shadow-2xl shadow-slate-900/20">
              <div className="mb-6 flex items-start justify-between gap-4">
                <div>
                  <p className="mb-2 text-[10px] font-black uppercase tracking-[0.28em] text-fw-green">CMI Ledger</p>
                  <h3 className="text-2xl font-black tracking-tight text-white">Callback health</h3>
                </div>
                <span className={`rounded-2xl px-4 py-2 text-[10px] font-black uppercase tracking-widest ${
                  paymentEventSummary.failed > 0 ? 'bg-rose-500/15 text-rose-200' : 'bg-fw-green/15 text-fw-green'
                }`}>
                  {paymentEventSummary.failed > 0 ? `${paymentEventSummary.failed} failed` : 'Clean'}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-3">
                {[
                  { label: 'Total', value: paymentEventSummary.total },
                  { label: 'Processed', value: paymentEventSummary.processed },
                  { label: 'Ignored', value: paymentEventSummary.ignored },
                  { label: 'Received', value: paymentEventSummary.received },
                ].map((item) => (
                  <div key={item.label} className="rounded-2xl border border-white/10 bg-white/5 p-4">
                    <p className="text-[10px] font-black uppercase tracking-widest text-white/40">{item.label}</p>
                    <p className="mt-2 text-2xl font-black text-white">{item.value}</p>
                  </div>
                ))}
              </div>
              <p className="mt-5 text-xs font-bold leading-6 text-white/45">
                CMI callbacks are stored once, signed before processing, and linked back to the booking ledger for support traceability.
              </p>
            </div>

            <div className="glass-card !p-0 overflow-hidden">
              <div className="border-b border-slate-100 px-6 py-5">
                <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                  <div>
                    <h3 className="text-lg font-black text-fw-dark-blue">CMI Event Console</h3>
                    <p className="mt-1 text-xs font-bold text-slate-400">
                      {paymentEvents?.meta?.total ?? 0} callback{(paymentEvents?.meta?.total ?? 0) === 1 ? '' : 's'} matching ledger filters
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => exportPaymentEventsMutation.mutate()}
                    disabled={exportPaymentEventsMutation.isPending}
                    className="inline-flex items-center justify-center gap-2 rounded-2xl bg-fw-dark-blue px-5 py-3 text-[10px] font-black uppercase tracking-widest text-white shadow-lg shadow-slate-900/10 transition-all hover:-translate-y-0.5 hover:bg-fw-green disabled:cursor-not-allowed disabled:opacity-60"
                    data-testid="admin-payment-events-export"
                  >
                    <FileCheck2 size={15} />
                    {exportPaymentEventsMutation.isPending ? 'Exporting' : 'Export CSV'}
                  </button>
                </div>

                <div className="grid gap-3 lg:grid-cols-[1.4fr_minmax(0,0.85fr)_minmax(0,0.85fr)_minmax(0,0.85fr)_auto]">
                  <div className="relative">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={18} />
                    <input
                      type="search"
                      value={adminPaymentSearch}
                      onChange={(event) => setAdminPaymentSearch(event.target.value)}
                      placeholder="Search order, reference, callback..."
                      className="w-full rounded-2xl border border-slate-100 bg-white py-3 pl-11 pr-4 text-sm font-bold text-fw-dark-blue outline-none transition-all placeholder:text-slate-300 focus:border-fw-green focus:ring-4 focus:ring-fw-green/10"
                      data-testid="admin-payment-search"
                    />
                  </div>
                  <select
                    value={adminPaymentStatusFilter}
                    onChange={(event) => setAdminPaymentStatusFilter(event.target.value as typeof adminPaymentStatusFilter)}
                    className="rounded-2xl border border-slate-100 bg-white px-4 py-3 text-sm font-black text-fw-dark-blue outline-none transition-all focus:border-fw-green focus:ring-4 focus:ring-fw-green/10"
                    data-testid="admin-payment-status-filter"
                  >
                    {(['all', 'received', 'processed', 'ignored', 'failed'] as const).map((status) => (
                      <option key={status} value={status}>{status === 'all' ? 'All statuses' : status}</option>
                    ))}
                  </select>
                  <input
                    type="date"
                    value={adminPaymentReceivedFrom}
                    onChange={(event) => setAdminPaymentReceivedFrom(event.target.value)}
                    className="rounded-2xl border border-slate-100 bg-white px-4 py-3 text-sm font-black text-fw-dark-blue outline-none transition-all focus:border-fw-green focus:ring-4 focus:ring-fw-green/10"
                    data-testid="admin-payment-received-from"
                  />
                  <input
                    type="date"
                    value={adminPaymentReceivedTo}
                    min={adminPaymentReceivedFrom || undefined}
                    onChange={(event) => setAdminPaymentReceivedTo(event.target.value)}
                    className="rounded-2xl border border-slate-100 bg-white px-4 py-3 text-sm font-black text-fw-dark-blue outline-none transition-all focus:border-fw-green focus:ring-4 focus:ring-fw-green/10"
                    data-testid="admin-payment-received-to"
                  />
                  <button
                    type="button"
                    onClick={resetAdminPaymentFilters}
                    className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-100 bg-white px-4 py-3 text-[10px] font-black uppercase tracking-widest text-slate-400 transition-all hover:border-fw-green hover:text-fw-dark-blue"
                    data-testid="admin-payment-reset"
                  >
                    <X size={14} />
                    Reset
                  </button>
                </div>
              </div>
              <div className="divide-y divide-slate-100">
                {paymentEventRows.map((event) => (
                  <div key={event.id} className="grid gap-3 px-6 py-5 md:grid-cols-[1fr_auto] md:items-center">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`rounded-full px-3 py-1 text-[10px] font-black uppercase tracking-widest ${
                          event.status === 'processed' ? 'bg-fw-green/10 text-fw-green' : event.status === 'failed' ? 'bg-rose-50 text-rose-500' : 'bg-slate-100 text-slate-400'
                        }`}>
                          {event.status}
                        </span>
                        <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">{event.event_id}</span>
                      </div>
                      <p className="mt-2 text-sm font-black text-fw-dark-blue">{event.event_type}</p>
                      <p className="mt-1 text-[10px] font-black uppercase tracking-widest text-slate-300">
                        {bookingEntityName(event.booking?.bookable, event.booking?.bookable_type || 'Booking')}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2 text-[10px] font-black uppercase tracking-widest text-slate-400">
                        {event.booking?.payment_order_id && <span className="rounded-full bg-slate-50 px-3 py-1">Order {event.booking.payment_order_id}</span>}
                        {event.booking?.payment_reference && <span className="rounded-full bg-slate-50 px-3 py-1">Ref {event.booking.payment_reference}</span>}
                        {event.booking?.payment_gateway_status && <span className="rounded-full bg-slate-50 px-3 py-1">Gateway {event.booking.payment_gateway_status}</span>}
                        {event.booking?.user?.email && <span className="rounded-full bg-slate-50 px-3 py-1">{event.booking.user.email}</span>}
                      </div>
                    </div>
                    <p className="text-right text-[10px] font-black uppercase tracking-widest text-slate-400">
                      {formatDateTime(event.processed_at || event.received_at) || 'Queued'}
                    </p>
                  </div>
                ))}
                {paymentEventRows.length === 0 && (
                  <div className="px-6 py-10">
                    <DashboardEmptyState
                      icon={CreditCard}
                      title="No CMI callbacks yet"
                      description="When CMI starts sending signed responses, approved payments, duplicates, failures, and unmatched callbacks will appear here for reconciliation."
                    />
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="mb-6 space-y-4">
            <div className="grid gap-3 lg:grid-cols-[1.4fr_repeat(4,minmax(0,1fr))_auto]">
              <div className="relative">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-300" size={18} />
                <input
                  type="search"
                  value={adminBookingSearch}
                  onChange={(event) => setAdminBookingSearch(event.target.value)}
                  placeholder="Search guest, booking, reference, listing..."
                  data-testid="admin-booking-search"
                  className="w-full rounded-2xl border border-slate-100 bg-white py-3 pl-12 pr-4 text-sm font-bold text-fw-dark-blue shadow-sm outline-none focus:border-fw-green"
                  aria-label="Search bookings"
                />
              </div>
              <input
                type="date"
                value={adminBookingStartFrom}
                onChange={(event) => setAdminBookingStartFrom(event.target.value)}
                data-testid="admin-booking-start-from"
                className="rounded-2xl border border-slate-100 bg-white px-4 py-3 text-sm font-bold text-fw-dark-blue shadow-sm outline-none focus:border-fw-green"
                aria-label="Filter booking start date from"
              />
              <input
                type="date"
                value={adminBookingStartTo}
                min={adminBookingStartFrom || undefined}
                onChange={(event) => setAdminBookingStartTo(event.target.value)}
                data-testid="admin-booking-start-to"
                className="rounded-2xl border border-slate-100 bg-white px-4 py-3 text-sm font-bold text-fw-dark-blue shadow-sm outline-none focus:border-fw-green"
                aria-label="Filter booking start date to"
              />
              <input
                type="number"
                min="0"
                value={adminBookingMinTotal}
                onChange={(event) => setAdminBookingMinTotal(event.target.value)}
                placeholder="Min MAD"
                data-testid="admin-booking-min-total"
                className="rounded-2xl border border-slate-100 bg-white px-4 py-3 text-sm font-bold text-fw-dark-blue shadow-sm outline-none focus:border-fw-green"
                aria-label="Filter bookings by minimum total"
              />
              <input
                type="number"
                min={adminBookingMinTotal || '0'}
                value={adminBookingMaxTotal}
                onChange={(event) => setAdminBookingMaxTotal(event.target.value)}
                placeholder="Max MAD"
                data-testid="admin-booking-max-total"
                className="rounded-2xl border border-slate-100 bg-white px-4 py-3 text-sm font-bold text-fw-dark-blue shadow-sm outline-none focus:border-fw-green"
                aria-label="Filter bookings by maximum total"
              />
              <button
                type="button"
                onClick={resetAdminBookingFilters}
                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-slate-100 bg-white px-5 py-3 text-[10px] font-black uppercase tracking-widest text-slate-400 shadow-sm transition-colors hover:text-fw-dark-blue"
              >
                <X size={14} />
                Reset
              </button>
            </div>

            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div className="flex flex-wrap gap-3">
              {(['all', 'pending', 'confirmed', 'cancelled', 'completed', 'rejected'] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setAdminBookingStatusFilter(status)}
                  data-testid={`admin-booking-status-${status}`}
                  className={`rounded-2xl px-5 py-3 text-[10px] font-black uppercase tracking-widest transition-all ${
                    adminBookingStatusFilter === status ? 'bg-fw-dark-blue text-white shadow-lg' : 'bg-white text-slate-400 hover:text-fw-dark-blue'
                  }`}
                >
                  {status === 'all' ? 'All Bookings' : status}
                </button>
              ))}
              </div>
              <select
                value={adminBookingPaymentFilter}
                onChange={(event) => setAdminBookingPaymentFilter(event.target.value as typeof adminBookingPaymentFilter)}
                data-testid="admin-booking-payment-filter"
                className="rounded-2xl border border-slate-100 bg-white px-5 py-3 text-sm font-bold text-fw-dark-blue shadow-sm outline-none focus:border-fw-green"
                aria-label="Filter bookings by payment status"
              >
                <option value="all">All Payments</option>
                <option value="unpaid">Unpaid</option>
                <option value="paid">Paid</option>
                <option value="refunded">Refunded</option>
              </select>
            </div>
          </div>

          <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
            <label className="inline-flex items-center gap-3 text-[10px] font-black uppercase tracking-widest text-slate-500">
              <input
                type="checkbox"
                checked={adminBookingRows.length > 0 && selectedAdminBookingIds.length === adminBookingRows.length}
                onChange={(event) => {
                  setSelectedAdminBookingIds(event.target.checked ? adminBookingRows.map((booking) => booking.id) : []);
                }}
                className="h-4 w-4 rounded border-slate-300 text-fw-green focus:ring-fw-green"
              />
              {selectedAdminBookingIds.length} selected
            </label>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => bulkAdminBookingMutation.mutate({ action: 'confirm', ids: selectedAdminPendingRows.map((booking) => booking.id) })}
                disabled={selectedAdminPendingRows.length === 0 || bulkAdminBookingMutation.isPending}
                className="rounded-xl bg-fw-green px-4 py-3 text-[10px] font-black uppercase tracking-widest text-white shadow-lg shadow-emerald-500/10 transition hover:bg-fw-dark-blue disabled:cursor-not-allowed disabled:opacity-40"
              >
                Confirm pending
              </button>
              <button
                type="button"
                onClick={() => bulkAdminBookingMutation.mutate({ action: 'reject', ids: selectedAdminPendingRows.map((booking) => booking.id) })}
                disabled={selectedAdminPendingRows.length === 0 || bulkAdminBookingMutation.isPending}
                className="rounded-xl bg-rose-50 px-4 py-3 text-[10px] font-black uppercase tracking-widest text-rose-500 transition hover:bg-rose-500 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
              >
                Reject pending
              </button>
              <button
                type="button"
                onClick={() => bulkAdminBookingMutation.mutate({ action: 'mark_paid', ids: selectedAdminConfirmedUnpaidRows.map((booking) => booking.id) })}
                disabled={selectedAdminConfirmedUnpaidRows.length === 0 || bulkAdminBookingMutation.isPending}
                className="rounded-xl bg-fw-dark-blue px-4 py-3 text-[10px] font-black uppercase tracking-widest text-white transition hover:bg-fw-green disabled:cursor-not-allowed disabled:opacity-40"
              >
                Mark paid
              </button>
              <button
                type="button"
                onClick={() => bulkAdminBookingMutation.mutate({ action: 'refund', ids: selectedAdminPaidRows.map((booking) => booking.id) })}
                disabled={selectedAdminPaidRows.length === 0 || bulkAdminBookingMutation.isPending}
                className="rounded-xl border border-rose-100 bg-white px-4 py-3 text-[10px] font-black uppercase tracking-widest text-rose-500 transition hover:bg-rose-500 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
              >
                Refund paid
              </button>
            </div>
          </div>

          <div className="glass-card !p-0 overflow-x-auto shadow-2xl">
            <table className="w-full min-w-[1080px] text-left border-collapse">
              <thead>
                <tr className="bg-fw-dark-blue text-white">
                  <th className="px-6 py-6 text-[10px] font-black uppercase tracking-widest">
                    <span className="sr-only">Select</span>
                  </th>
                  <th className="px-8 py-6 text-[10px] font-black uppercase tracking-widest">Booking</th>
                  <th className="px-8 py-6 text-[10px] font-black uppercase tracking-widest">Guest</th>
                  <th className="px-8 py-6 text-[10px] font-black uppercase tracking-widest">Total</th>
                  <th className="px-8 py-6 text-[10px] font-black uppercase tracking-widest">Status</th>
                  <th className="px-8 py-6 text-[10px] font-black uppercase tracking-widest">Payment</th>
                  <th className="px-8 py-6 text-[10px] font-black uppercase tracking-widest text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {adminBookingRows.map((booking) => (
                  <tr key={booking.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-6">
                      <input
                        type="checkbox"
                        checked={selectedAdminBookingIds.includes(booking.id)}
                        onChange={(event) => {
                          setSelectedAdminBookingIds((current) => (
                            event.target.checked
                              ? Array.from(new Set([...current, booking.id]))
                              : current.filter((id) => id !== booking.id)
                          ));
                        }}
                        aria-label={`Select booking for ${bookingEntityName(booking.bookable, booking.bookable_type)}`}
                        className="h-4 w-4 rounded border-slate-300 text-fw-green focus:ring-fw-green"
                      />
                    </td>
                    <td className="px-8 py-6 font-black text-fw-dark-blue text-sm">{bookingEntityName(booking.bookable, booking.bookable_type)}</td>
                    <td className="px-8 py-6 font-bold text-slate-500 text-sm">{booking.user?.name || booking.user_id}</td>
                    <td className="px-8 py-6 font-black text-fw-dark-blue text-sm">{formatMoney(booking.total_price)}</td>
                    <td className="px-8 py-6">
                      <div className="space-y-2">
                        <span className={`inline-flex px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${
                          booking.status === 'confirmed' ? 'bg-fw-green/10 text-fw-green' : 'bg-slate-100 text-slate-400'
                        }`}>
                          {booking.status}
                        </span>
                        {booking.next_action_label && (
                          <p className="max-w-[180px] text-[10px] font-black uppercase tracking-widest text-slate-300">
                            {booking.next_action_label}
                          </p>
                        )}
                      </div>
                    </td>
                    <td className="px-8 py-6">
                      <div className="space-y-2">
                        <span className={`inline-flex px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${
                          booking.payment_status === 'paid' ? 'bg-fw-green/10 text-fw-green' : booking.payment_status === 'refunded' ? 'bg-rose-50 text-rose-500' : 'bg-fw-accent/10 text-fw-accent'
                        }`}>
                          {booking.payment_status}
                        </span>
                        {booking.payment_reference && (
                          <p className="max-w-[180px] truncate font-mono text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            {booking.payment_reference}
                          </p>
                        )}
                        {(booking.payment_provider || booking.payment_order_id || booking.payment_gateway_status) && (
                          <div className="space-y-1">
                            {booking.payment_provider && (
                              <p className="text-[10px] font-black uppercase tracking-widest text-slate-300">
                                Provider: {booking.payment_provider}
                              </p>
                            )}
                            {booking.payment_order_id && (
                              <p className="max-w-[180px] truncate font-mono text-[10px] font-bold uppercase tracking-wider text-slate-300">
                                {booking.payment_order_id}
                              </p>
                            )}
                            {booking.payment_gateway_status && (
                              <p className="text-[10px] font-black uppercase tracking-widest text-slate-300">
                                Gateway: {booking.payment_gateway_status}
                              </p>
                            )}
                          </div>
                        )}
                        {(booking.paid_at || booking.refunded_at) && (
                          <p className="text-[10px] font-black uppercase tracking-widest text-slate-300">
                            {booking.payment_status === 'refunded'
                              ? `Refunded ${formatDateTime(booking.refunded_at)}`
                              : `Paid ${formatDateTime(booking.paid_at)}`}
                          </p>
                        )}
                        <BookingLifecycleStrip timeline={booking.traveler_timeline} compact />
                      </div>
                    </td>
                    <td className="px-8 py-6 text-right">
                      <div className="flex justify-end gap-4">
                        {booking.status === 'pending' && (
                          <>
                            <button
                              type="button"
                              onClick={() => confirmAdminBookingMutation.mutate(booking.id)}
                              disabled={confirmAdminBookingMutation.isPending || rejectAdminBookingMutation.isPending}
                              className="text-[10px] font-black text-fw-green uppercase tracking-widest hover:text-fw-dark-blue disabled:opacity-40 transition-colors"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => rejectAdminBookingMutation.mutate(booking.id)}
                              disabled={confirmAdminBookingMutation.isPending || rejectAdminBookingMutation.isPending}
                              className="text-[10px] font-black text-rose-500 uppercase tracking-widest hover:text-fw-dark-blue disabled:opacity-40 transition-colors"
                            >
                              Reject
                            </button>
                          </>
                        )}
                        {booking.status === 'confirmed' && booking.payment_status === 'unpaid' && (
                          <button
                            type="button"
                            onClick={() => markBookingPaidMutation.mutate(booking.id)}
                            disabled={markBookingPaidMutation.isPending || refundBookingMutation.isPending || confirmAdminBookingMutation.isPending || rejectAdminBookingMutation.isPending}
                            className="text-[10px] font-black text-fw-green uppercase tracking-widest hover:text-fw-dark-blue disabled:opacity-40 transition-colors"
                          >
                            Mark paid
                          </button>
                        )}
                        {booking.payment_status === 'paid' && (
                          <button
                            type="button"
                            onClick={() => refundBookingMutation.mutate(booking.id)}
                            disabled={markBookingPaidMutation.isPending || refundBookingMutation.isPending || confirmAdminBookingMutation.isPending || rejectAdminBookingMutation.isPending}
                            className="text-[10px] font-black text-rose-500 uppercase tracking-widest hover:text-fw-dark-blue disabled:opacity-40 transition-colors"
                          >
                            Refund
                          </button>
                        )}
                        {(booking.payment_status === 'refunded' || (booking.status !== 'confirmed' && booking.status !== 'pending')) && (
                          <span className="text-[10px] font-black uppercase tracking-widest text-slate-300">Locked</span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {adminBookingRows.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-8 py-12">
                      <DashboardEmptyState
                        icon={CreditCard}
                        title="No bookings to reconcile"
                        description="These filters have no payment exposure. Reset them to review unpaid, paid, refunded, and review-needed bookings across the ledger."
                        actionLabel="Reset Filters"
                        onAction={resetAdminBookingFilters}
                      />
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'manage-listings' && (
        <div className="animate-fade-in">
          <h2 className="text-3xl font-black text-fw-dark-blue mb-10 tracking-tight">Curation <span className="text-gradient">Queue</span></h2>
          <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
            <label className="inline-flex items-center gap-3 text-[10px] font-black uppercase tracking-widest text-slate-500">
              <input
                type="checkbox"
                checked={adminData.recentListings.length > 0 && selectedPendingListingIds.length === adminData.recentListings.length}
                onChange={(event) => {
                  setSelectedPendingListingIds(event.target.checked ? adminData.recentListings.map((listing) => listing.id) : []);
                }}
                className="h-4 w-4 rounded border-slate-300 text-fw-green focus:ring-fw-green"
              />
              {selectedPendingListingIds.length} selected
            </label>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => bulkListingMutation.mutate({ action: 'approve', listings: selectedPendingListingRows })}
                disabled={selectedPendingListingRows.length === 0 || bulkListingMutation.isPending}
                className="rounded-xl bg-fw-green px-4 py-3 text-[10px] font-black uppercase tracking-widest text-white shadow-lg shadow-emerald-500/10 transition hover:bg-fw-dark-blue disabled:cursor-not-allowed disabled:opacity-40"
              >
                Approve selected
              </button>
              <button
                type="button"
                onClick={() => bulkListingMutation.mutate({ action: 'reject', listings: selectedPendingListingRows })}
                disabled={selectedPendingListingRows.length === 0 || bulkListingMutation.isPending}
                className="rounded-xl bg-rose-50 px-4 py-3 text-[10px] font-black uppercase tracking-widest text-rose-500 transition hover:bg-rose-500 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
              >
                Reject selected
              </button>
            </div>
          </div>
          <div className="glass-card !p-0 overflow-hidden shadow-2xl">
            <div className="overflow-x-auto">
             <table className="w-full min-w-[900px] text-left border-collapse">
              <thead>
                <tr className="bg-fw-dark-blue text-white">
                  <th className="px-6 py-6 text-[10px] font-black uppercase tracking-widest">
                    <span className="sr-only">Select</span>
                  </th>
                  <th className="px-8 py-6 text-[10px] font-black uppercase tracking-widest">Establishment</th>
                  <th className="px-8 py-6 text-[10px] font-black uppercase tracking-widest">Tier</th>
                  <th className="px-8 py-6 text-[10px] font-black uppercase tracking-widest">Proprietor</th>
                  <th className="px-8 py-6 text-[10px] font-black uppercase tracking-widest">Status</th>
                  <th className="px-8 py-6 text-[10px] font-black uppercase tracking-widest text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {adminData.recentListings.map((listing) => (
                  <tr key={listing.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-6">
                      <input
                        type="checkbox"
                        checked={selectedPendingListingIds.includes(listing.id)}
                        onChange={(event) => {
                          setSelectedPendingListingIds((current) => (
                            event.target.checked
                              ? Array.from(new Set([...current, listing.id]))
                              : current.filter((id) => id !== listing.id)
                          ));
                        }}
                        aria-label={`Select listing ${listing.title}`}
                        className="h-4 w-4 rounded border-slate-300 text-fw-green focus:ring-fw-green"
                      />
                    </td>
                    <td className="px-8 py-6 font-black text-fw-dark-blue text-sm">{listing.title}</td>
                    <td className="px-8 py-6 font-bold text-slate-400 text-xs uppercase tracking-widest">{listing.type}</td>
                    <td className="px-8 py-6 font-bold text-slate-500 text-sm">{listing.author}</td>
                    <td className="px-8 py-6">
                      <span className={`px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${
                        listing.status === 'approved' ? 'bg-fw-green/10 text-fw-green' : 'bg-fw-accent/10 text-fw-accent'
                      }`}>
                        {listing.status}
                      </span>
                    </td>
                    <td className="px-8 py-6 text-right">
                      <div className="flex justify-end gap-4">
                        <button type="button" onClick={() => approveListingMutation.mutate({ type: listing.type, id: listing.id })} className="text-[10px] font-black text-fw-green uppercase tracking-widest hover:text-fw-dark-blue transition-colors">Approve</button>
                        <button type="button" onClick={() => rejectListingMutation.mutate({ type: listing.type, id: listing.id })} className="text-[10px] font-black text-rose-500 uppercase tracking-widest hover:text-fw-dark-blue transition-colors">Reject</button>
                      </div>
                    </td>
                  </tr>
                ))}
                {adminData.recentListings.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-8 py-12">
                      <DashboardEmptyState
                        icon={FileCheck2}
                        title="Curation queue is clear"
                        description="Pending hotels, restaurants, tours, and activities will appear here before they enter the public marketplace."
                        actionLabel="Verify Partners"
                        onAction={() => setActiveTab('verify-pros')}
                      />
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'audit-logs' && (
        <div className="animate-fade-in">
          <h2 className="text-3xl font-black text-fw-dark-blue mb-10 tracking-tight">Audit <span className="text-gradient">Trail</span></h2>
          <div className="glass-card !p-0 overflow-hidden shadow-2xl">
            <div className="overflow-x-auto">
            <table className="w-full min-w-[920px] text-left border-collapse">
              <thead>
                <tr className="bg-fw-dark-blue text-white">
                  <th className="px-8 py-6 text-[10px] font-black uppercase tracking-widest">Action</th>
                  <th className="px-8 py-6 text-[10px] font-black uppercase tracking-widest">Moderator</th>
                  <th className="px-8 py-6 text-[10px] font-black uppercase tracking-widest">Target</th>
                  <th className="px-8 py-6 text-[10px] font-black uppercase tracking-widest">Status</th>
                  <th className="px-8 py-6 text-[10px] font-black uppercase tracking-widest">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {auditLogRows.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-8 py-6">
                      <p className="font-black text-fw-dark-blue text-sm">{log.action_type.replace(/_/g, ' ')}</p>
                      <p className="font-bold text-slate-400 text-[10px] uppercase tracking-widest">{log.notes || 'No notes'}</p>
                    </td>
                    <td className="px-8 py-6 font-bold text-slate-500 text-sm">{log.moderator?.name || 'System'}</td>
                    <td className="px-8 py-6">
                      <p className="font-bold text-slate-400 text-xs uppercase tracking-widest">{log.target.type.split('\\').pop()}</p>
                      <p className="font-mono text-[10px] text-slate-300">{log.target.id}</p>
                    </td>
                    <td className="px-8 py-6">
                      <span className="px-4 py-1 rounded-full text-[10px] font-black uppercase tracking-widest bg-slate-100 text-slate-500">
                        {log.status}
                      </span>
                    </td>
                    <td className="px-8 py-6 font-bold text-slate-400 text-xs uppercase tracking-widest">
                      {log.created_at ? new Date(log.created_at).toLocaleString() : 'Unknown'}
                    </td>
                  </tr>
                ))}
                {auditLogRows.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-8 py-12">
                      <DashboardEmptyState
                        icon={ClipboardCheck}
                        title="No audit events recorded"
                        description="Approvals, rejections, account actions, payment reconciliation, and moderation decisions will be logged here for traceability."
                        actionLabel="Open Curation"
                        onAction={() => setActiveTab('manage-listings')}
                      />
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'verify-pros' && (
        <div className="animate-fade-in">
          <h2 className="text-3xl font-black text-fw-dark-blue mb-10 tracking-tight">Partner <span className="text-gradient">Verification</span></h2>
          <div className="glass-card !p-0 overflow-hidden shadow-2xl">
            <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left border-collapse">
              <thead>
                <tr className="bg-fw-dark-blue text-white">
                  <th className="px-8 py-6 text-[10px] font-black uppercase tracking-widest">Company</th>
                  <th className="px-8 py-6 text-[10px] font-black uppercase tracking-widest">Type</th>
                  <th className="px-8 py-6 text-[10px] font-black uppercase tracking-widest">License</th>
                  <th className="px-8 py-6 text-[10px] font-black uppercase tracking-widest">Document</th>
                  <th className="px-8 py-6 text-[10px] font-black uppercase tracking-widest text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pendingProfessionalRows.map((professional: ProfessionalProfile) => (
                  <tr key={professional.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-8 py-6">
                      <p className="font-black text-fw-dark-blue text-sm">{professional.company_name}</p>
                      <p className="font-bold text-slate-400 text-[10px] uppercase tracking-widest">{professional.verification_status}</p>
                    </td>
                    <td className="px-8 py-6 font-bold text-slate-400 text-xs uppercase tracking-widest">{professional.professional_type}</td>
                    <td className="px-8 py-6 font-bold text-slate-500 text-sm">{professional.license_number || 'Not provided'}</td>
                    <td className="px-8 py-6">
                      <span className="font-bold text-slate-400 text-xs">{professional.verification_document || 'Missing'}</span>
                    </td>
                    <td className="px-8 py-6 text-right">
                      <div className="flex justify-end gap-4">
                        <button
                          type="button"
                          onClick={() => approveProfessionalVerificationMutation.mutate(professional.id)}
                          disabled={approveProfessionalVerificationMutation.isPending || rejectProfessionalVerificationMutation.isPending}
                          className="text-[10px] font-black text-fw-green uppercase tracking-widest hover:text-fw-dark-blue disabled:opacity-40 transition-colors"
                        >
                          Verify
                        </button>
                        <button
                          type="button"
                          onClick={() => rejectProfessionalVerificationMutation.mutate(professional.id)}
                          disabled={approveProfessionalVerificationMutation.isPending || rejectProfessionalVerificationMutation.isPending}
                          className="text-[10px] font-black text-rose-500 uppercase tracking-widest hover:text-fw-dark-blue disabled:opacity-40 transition-colors"
                        >
                          Reject
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {pendingProfessionalRows.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-8 py-12">
                      <DashboardEmptyState
                        icon={ShieldCheck}
                        title="No partner verifications pending"
                        description="New professional applications will queue here with license numbers, documents, and account context before they can publish listings."
                        actionLabel="Open Users"
                        onAction={() => setActiveTab('users')}
                      />
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'reviews' && (
        <div className="animate-fade-in">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between mb-10">
            <div>
              <h2 className="text-3xl font-black text-fw-dark-blue tracking-tight">Review <span className="text-gradient">Moderation</span></h2>
              <p className="text-sm font-bold text-slate-400 mt-2">
                {adminReviews?.meta?.total ?? 0} public review{(adminReviews?.meta?.total ?? 0) === 1 ? '' : 's'} matching current filters
              </p>
            </div>
            <div className="flex flex-col gap-3 md:flex-row md:items-center">
              <input
                type="search"
                value={adminReviewSearch}
                onChange={(event) => setAdminReviewSearch(event.target.value)}
                placeholder="Search comment or author"
                className="rounded-2xl border border-slate-100 bg-white px-5 py-3 text-sm font-bold text-fw-dark-blue shadow-sm outline-none focus:border-fw-green"
              />
              <select
                value={adminReviewTypeFilter}
                onChange={(event) => setAdminReviewTypeFilter(event.target.value as typeof adminReviewTypeFilter)}
                className="rounded-2xl border border-slate-100 bg-white px-5 py-3 text-sm font-bold text-fw-dark-blue shadow-sm outline-none focus:border-fw-green"
                aria-label="Filter reviews by type"
              >
                {(['all', 'destination', 'hotel', 'restaurant', 'tour', 'activity'] as const).map((type) => (
                  <option key={type} value={type}>{type === 'all' ? 'All Types' : type}</option>
                ))}
              </select>
              <select
                value={adminReviewRatingFilter}
                onChange={(event) => setAdminReviewRatingFilter(event.target.value as typeof adminReviewRatingFilter)}
                className="rounded-2xl border border-slate-100 bg-white px-5 py-3 text-sm font-bold text-fw-dark-blue shadow-sm outline-none focus:border-fw-green"
                aria-label="Filter reviews by minimum rating"
              >
                <option value="all">Any Rating</option>
                {(['5', '4', '3', '2', '1'] as const).map((rating) => (
                  <option key={rating} value={rating}>{rating}+ stars</option>
                ))}
              </select>
            </div>
          </div>

          <div className="glass-card overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[820px] text-left">
                <thead className="border-b border-slate-100 bg-white/60">
                  <tr>
                    <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Review</th>
                    <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Target</th>
                    <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Rating</th>
                    <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Date</th>
                    <th className="px-8 py-5 text-[10px] font-black uppercase tracking-widest text-slate-400">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {adminReviewRows.map((review: ApiReview) => (
                    <tr key={review.id} className="align-top hover:bg-white/70 transition-colors">
                      <td className="px-8 py-6">
                        <p className="text-[10px] font-black uppercase tracking-widest text-fw-green mb-2">{review.user_name || 'Anonymous'}</p>
                        <p className="max-w-xl text-sm font-semibold leading-relaxed text-slate-500">"{review.comment || review.content}"</p>
                      </td>
                      <td className="px-8 py-6">
                        <p className="text-sm font-black text-fw-dark-blue">{review.reviewable?.name || review.reviewable?.title || 'Unknown'}</p>
                        <p className="text-[10px] font-black uppercase tracking-widest text-slate-300">{typeName(review.reviewable_type)}</p>
                      </td>
                      <td className="px-8 py-6">
                        <div className="flex items-center gap-1" aria-label={`${review.rating} out of 5 stars`}>
                          {[...Array(5)].map((_, index) => (
                            <Star key={index} size={14} className={index < review.rating ? 'text-fw-accent fill-fw-accent' : 'text-slate-200'} />
                          ))}
                        </div>
                      </td>
                      <td className="px-8 py-6 text-xs font-bold text-slate-400">
                        {formatDateTime(review.created_at) || 'Unknown'}
                      </td>
                      <td className="px-8 py-6">
                        <button
                          type="button"
                          onClick={() => deleteAdminReviewMutation.mutate(review.id)}
                          disabled={deleteAdminReviewMutation.isPending}
                          data-testid="admin-review-delete"
                          className="text-[10px] font-black uppercase tracking-widest text-rose-500 hover:text-fw-dark-blue disabled:opacity-40 transition-colors"
                        >
                          Remove
                        </button>
                      </td>
                    </tr>
                  ))}
                  {!adminReviewsLoading && adminReviewRows.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-8 py-12">
                        <DashboardEmptyState
                          icon={Star}
                          title="No reviews match these filters"
                          description="Relax the search, rating, or entity filter to keep moderation coverage broad."
                          actionLabel="Clear Filters"
                          onAction={() => {
                            setAdminReviewSearch('');
                            setAdminReviewTypeFilter('all');
                            setAdminReviewRatingFilter('all');
                          }}
                        />
                      </td>
                    </tr>
                  )}
                  {adminReviewsLoading && (
                    <tr>
                      <td colSpan={5} className="px-8 py-12 text-center text-[10px] font-black uppercase tracking-widest text-slate-300">
                        Loading reviews
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="dashboard-page dashboard-shell">
      {/* Elite Sidebar Navigation */}
      <aside className="dashboard-sidebar dashboard-rail">
        <div className="dashboard-rail-brand">
           <span className="dashboard-rail-eyebrow">Premium Portal</span>
           <h2 className="dashboard-rail-title"><span className="dashboard-rail-monogram">FW</span><span className="dashboard-rail-wordmark">FreeWings <span className="text-gradient">Club</span></span></h2>
        </div>

        <nav className="dashboard-rail-nav" aria-label="Dashboard sections">
          {menuItems.map((item) => (
            <button
              type="button"
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              data-testid={`dashboard-tab-${item.id}`}
              className={`dashboard-rail-link ${
                activeTab === item.id 
                  ? 'bg-fw-dark-blue text-white shadow-xl translate-x-1' 
                  : 'text-slate-400 hover:text-fw-dark-blue hover:bg-slate-50'
              }`}
            >
              <item.icon size={18} />
              <span className="dashboard-rail-label">{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="dashboard-rail-footer">
          <div className="dashboard-rail-profile">
            <ResilientImage src={user?.avatar} alt={user?.name || 'Current user'} className="w-10 h-10 rounded-xl object-cover shadow-lg" fallbackKicker={userRole} />
            <div className="dashboard-rail-identity">
              <p className="text-[10px] font-black text-fw-dark-blue truncate">{user?.name}</p>
              <p className="text-[8px] font-bold text-slate-400 uppercase tracking-widest">{userRole}</p>
            </div>
            <button 
              type="button"
              onClick={handleLogout}
              aria-label="Log out"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-300 hover:text-rose-500 hover:bg-rose-50 transition-all"
            >
              <LogOut size={14} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <section ref={dashboardWorkspaceRef} className="dashboard-main dashboard-workspace">
        <header className="dashboard-header animate-fade-in">
          <div className="dashboard-heading-group">
            <span className="dashboard-welcome">Welcome back, {user?.name}</span>
            <h1 className="dashboard-title">Your <span className="text-gradient">Dashboard</span></h1>
          </div>
          
          <div className="dashboard-header-actions">
            <button
              type="button"
              onClick={() => setActiveTab('settings')}
              aria-label="Open account settings"
              className="dashboard-settings-button"
            >
              <Settings size={18} />
            </button>
          </div>
        </header>

        <nav className="dashboard-mobile-tabs hide-scrollbar" aria-label="Dashboard sections">
          {menuItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              data-testid={`mobile-dashboard-tab-${item.id}`}
              className={`inline-flex shrink-0 items-center gap-2 rounded-xl px-4 py-3 text-[10px] font-black uppercase tracking-widest transition-all ${
                activeTab === item.id
                  ? 'bg-fw-dark-blue text-white shadow-lg'
                  : 'text-slate-400 hover:bg-slate-50 hover:text-fw-dark-blue'
              }`}
            >
              <item.icon size={15} />
              {item.label}
            </button>
          ))}
        </nav>

        <DashboardDataNotice issueCount={dashboardDataIssueCount} onRetry={retryDashboardData} />

        {userRole === 'traveler' && activeTab !== 'settings' && renderTravelerDashboard()}
        {userRole === 'professional' && activeTab !== 'settings' && renderProfessionalDashboard()}
        {userRole === 'admin' && activeTab !== 'settings' && renderAdminDashboard()}

        {activeTab === 'settings' && (
          <div className="max-w-2xl animate-fade-in">
            <h2 className="text-3xl font-black text-fw-dark-blue mb-10 tracking-tight">Account <span className="text-gradient">Settings</span></h2>
            <div className="glass-card p-12">
              <h3 className="text-sm font-black text-fw-dark-blue uppercase tracking-widest mb-10">Confidential Information</h3>
              <form className="space-y-8" onSubmit={handleSettingsSubmit}>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-2">
                    <label htmlFor="account-name" className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Legal Name</label>
                    <input id="account-name" type="text" name="name" defaultValue={user?.name} required className="w-full glass p-4 rounded-2xl border-slate-200 focus:border-fw-green outline-none font-bold text-fw-dark-blue" />
                  </div>
                  <div className="space-y-2">
                    <label htmlFor="account-email" className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Email Address</label>
                    <input id="account-email" type="email" name="email" defaultValue={user?.email} required className="w-full glass p-4 rounded-2xl border-slate-200 focus:border-fw-green outline-none font-bold text-fw-dark-blue" />
                  </div>
                </div>
                <button 
                  type="submit" 
                  disabled={updateProfileMutation.isPending}
                  className="btn-primary-premium !py-4 !px-10 !rounded-2xl !text-[10px] shadow-2xl shadow-emerald-500/20 disabled:opacity-60"
                >
                  {updateProfileMutation.isPending ? 'Saving...' : 'Confirm Changes'}
                </button>
              </form>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};

export default Dashboard;
