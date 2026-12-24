// User Types
export interface User {
  id: string;
  email: string;
  name: string;
  role: 'traveler' | 'professional' | 'admin';
  avatar?: string | null;
  joinedDate?: string;
  meta?: Record<string, unknown> | null;
  professional?: ProfessionalProfile | null;
  created_at?: string;
}

export interface ProfessionalProfile {
  id: string;
  company_name: string;
  professional_type: string;
  verification_status: 'unverified' | 'pending' | 'verified' | 'rejected' | string;
  license_number?: string | null;
  verification_document?: string | null;
  schedule?: ProfessionalScheduleSlot[] | null;
}

export interface ProfessionalScheduleSlot {
  day: 'monday' | 'tuesday' | 'wednesday' | 'thursday' | 'friday' | 'saturday' | 'sunday';
  hours: string;
}

export interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  userRole: string;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (userData: RegisterPayload) => Promise<User>;
  logout: () => Promise<void>;
  getDashboardPath: () => string;
}

// Destination Types
export interface Destination {
  id: string;
  name: string;
  rating: number;
  description: string;
  slug: string;
  region: string;
  latitude: number;
  longitude: number;
  image_urls: string[];
  image_url?: string;
  category?: string;
  climate?: string;
  highlights?: string;
  visa_requirements?: string;
  reviews_count?: number;
  reviews?: Review[];
}

// Hotel Types
export interface Hotel {
  id: string;
  destination_id: string;
  name: string;
  rating: number;
  description: string;
  image_urls: string[];
  address: string;
  latitude?: number | null;
  longitude?: number | null;
  price: number;
  amenities: string[];
  rooms?: Room[];
  reviews?: Review[];
  status?: ListingStatus;
  created_at?: string;
}

// Room Types
export interface Room {
  id: string;
  hotel_id: string;
  name: string;
  description: string;
  price: number;
  size: string;
  capacity: number;
  amenities: string[];
  image_url: string;
}

// Restaurant Types
export interface Restaurant {
  id: string;
  destination_id: string;
  name: string;
  rating: number;
  description: string;
  image_urls: string[];
  location: string;
  cuisine_type: string;
  price_range: string;
  opening_hours: string;
  reviews?: Review[];
  status?: ListingStatus;
  created_at?: string;
}

// Tour Types
export interface Tour {
  id: string;
  destination_id: string;
  professional_id: string;
  title: string;
  rating: number;
  description: string;
  image_urls: string[];
  duration_days: number;
  price: number;
  capacity: number;
  meeting_point: string;
  latitude?: number | null;
  longitude?: number | null;
  reviews_count?: number;
  status?: ListingStatus;
  reviews?: Review[];
  created_at?: string;
}

// Activity Types
export interface Activity {
  id: string;
  destination_id: string;
  title: string;
  description?: string | null;
  category?: string;
  image_urls: string[];
  duration_minutes?: number;
  price?: number;
  rating?: number;
  reviews_count?: number;
  difficulty_level?: string;
  capacity?: number | null;
  destination?: Destination;
  reviews?: Review[];
  status?: ListingStatus;
  created_at?: string;
}

// Blog Types
export interface Blog {
  id: string;
  author_id: string;
  user_id?: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  image_urls: string[];
  image_url?: string;
  image?: string;
  imageUrl?: string;
  author?: string | { name?: string; avatar?: string | null; bio?: string | null };
  relatedBlogs?: Array<{ id: string; title: string; image?: string | null; date?: string | null; author?: string | null }>;
  date?: string;
  publish_date?: string;
  category: string;
  status?: ListingStatus;
  tags?: string[];
  created_at?: string;
}

// Review Types
export interface Review {
  id: string;
  user_id: string;
  user_name: string;
  user_avatar?: string;
  reviewable_type?: string;
  reviewable_id?: string;
  reviewable?: {
    id?: string;
    type?: string;
    name?: string;
    title?: string;
    slug?: string | null;
    image_urls?: string[];
    image_url?: string | null;
  };
  rating: number;
  content?: string;
  comment: string;
  created_at: string;
}

// Booking Types
export interface Booking {
  id: string;
  user_id: string;
  bookable_id: string;
  bookable_type: string;
  bookable?: Tour | Hotel | Room | Activity | Restaurant | Record<string, unknown> | null;
  user?: User;
  status: 'pending' | 'confirmed' | 'cancelled' | 'completed' | 'rejected';
  payment_status: 'unpaid' | 'paid' | 'refunded';
  payment_provider?: string | null;
  payment_order_id?: string | null;
  payment_gateway_status?: string | null;
  payment_authorization_code?: string | null;
  payment_reference?: string | null;
  needs_payment_review?: boolean;
  payment_review_reason?: string | null;
  next_action?: string;
  next_action_label?: string;
  traveler_timeline?: Array<{
    key: string;
    label: string;
    status: 'complete' | 'current' | 'pending' | 'blocked' | string;
    description: string;
  }>;
  days_until_start?: number | null;
  start_date: string;
  end_date?: string;
  guests_count: number;
  total_price: number;
  confirmed_at?: string | null;
  rejected_at?: string | null;
  cancelled_at?: string | null;
  paid_at?: string | null;
  refunded_at?: string | null;
  meta?: {
    pricing?: {
      unit_price: number;
      guests_count: number;
      nights: number;
      pricing_model: 'per_guest' | 'per_night';
    };
  } & Record<string, unknown>;
}

export interface CmiCheckoutPayload {
  gateway_url: string;
  method: 'POST';
  fields: Record<string, string | number>;
  booking: Booking;
}

export interface CmiPaymentStatus {
  booking: Booking;
  payment: {
    provider: 'cmi' | string;
    order_id?: string | null;
    status: Booking['payment_status'];
    gateway_status?: string | null;
    reference?: string | null;
    authorization_code?: string | null;
    latest_event_status?: string | null;
    latest_event_type?: string | null;
    latest_event_received_at?: string | null;
    paid_at?: string | null;
    refunded_at?: string | null;
  };
}

export interface CmiConfigurationCheck {
  key: string;
  severity: 'ok' | 'warning' | 'blocking' | string;
  message: string;
}

export interface CmiConfiguration {
  environment: 'mock' | 'certification' | 'production' | string;
  certification_enabled: boolean;
  virtual_account_enabled?: boolean;
  ready_for_checkout: boolean;
  ready_for_production: boolean;
  blocking_count: number;
  checks: CmiConfigurationCheck[];
  public_config: {
    gateway_url?: string;
    ok_url?: string;
    fail_url?: string;
    callback_url?: string;
    currency?: string;
    store_type?: string;
    transaction_type?: string;
    lang?: string;
    production_gateway_host?: string;
    virtual_account?: string | null;
  };
}

export interface CmiCertificationReplay {
  message: string;
  environment: string;
  scenario: 'approved' | 'declined' | 'authentication_failed' | string;
  gateway_result: {
    status_code: number;
    body: string;
  };
  payload: Record<string, string | number>;
  booking: Booking;
  event?: {
    event_id: string;
    status: string;
    event_type: string;
    processed_at?: string | null;
  } | null;
}

export interface PaymentEvent {
  id: string;
  provider: string;
  event_id: string;
  booking_id?: string | null;
  booking?: Booking | null;
  event_type: string;
  status: 'received' | 'processed' | 'ignored' | 'failed' | string;
  needs_review?: boolean;
  review_reason?: string | null;
  age_minutes?: number | null;
  payload?: Record<string, unknown>;
  received_at?: string | null;
  processed_at?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface PaymentEventSummary {
  total: number;
  received: number;
  processed: number;
  ignored: number;
  failed: number;
  stale_received?: number;
  needs_review?: number;
  unmatched?: number;
  confirmed_unpaid_bookings?: number;
  confirmed_unpaid_total_mad?: number;
}

export interface CurrencyRates {
  base: 'MAD' | string;
  supported: string[];
  rates: Record<string, number>;
  source: string;
  fetched_at?: string | null;
  source_timestamp?: string | null;
  checkout_currency: 'MAD' | string;
}

export interface BookingAvailabilityQuote {
  available: boolean;
  reason: string | null;
  bookable_id: string;
  bookable_type: string;
  start_date: string;
  end_date?: string | null;
  guests_count: number;
  total_price: number;
  pricing: {
    unit_price: number;
    guests_count: number;
    nights: number;
    pricing_model: 'per_guest' | 'per_night' | 'table_request';
  };
  capacity: {
    capacity: number | null;
    reserved_guests: number;
    remaining_guests: number | null;
    requested_guests: number;
    model: 'shared_guest_capacity' | 'exclusive_room' | 'table_request' | 'open_request';
  };
}

export type ListingStatus = 'pending' | 'active' | 'rejected' | 'inactive' | 'draft' | 'published' | 'archived';

export type PendingListing =
  | (Hotel & { listing_type: 'hotel'; status?: ListingStatus })
  | (Tour & { listing_type: 'tour'; status?: ListingStatus })
  | (Restaurant & { listing_type: 'restaurant'; status?: ListingStatus })
  | (Activity & { listing_type: 'activity'; status?: ListingStatus })
  | (Blog & { listing_type: 'blog'; status?: ListingStatus });

export interface AuditLog {
  id: number;
  action_type: string;
  status: string;
  moderator?: Pick<User, 'id' | 'name' | 'email'>;
  target: {
    type: string;
    id: string;
  };
  notes?: string | null;
  ip_address?: string | null;
  user_agent?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface ContactMessage {
  id: number;
  user_id?: string | null;
  user?: User | null;
  name: string;
  email: string;
  subject: string;
  message: string;
  category: 'general' | 'support' | 'business' | 'other' | string;
  status: 'new' | 'in_progress' | 'resolved' | 'archived' | string;
  priority: 'low' | 'normal' | 'high' | string;
  resolved_at?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface Favorite {
  id: string;
  user_id: string;
  favorable_id: string;
  favorable_type: string;
  favorable?: Destination | Hotel | Tour | Restaurant | Activity | Blog | Record<string, unknown> | null;
  created_at?: string;
}

export interface SearchResponse {
  query: string;
  limit: number;
  results: {
    destinations?: Destination[];
    hotels?: Hotel[];
    tours?: Tour[];
    restaurants?: Restaurant[];
    activities?: Activity[];
  };
}

export interface DiscoveryBounds {
  west: number;
  south: number;
  east: number;
  north: number;
}

export interface DiscoveryCenter {
  latitude: number;
  longitude: number;
}

export interface DiscoveryResponse {
  query: string;
  engine: 'database' | 'meilisearch-ready' | string;
  bounds?: DiscoveryBounds | null;
  center?: DiscoveryCenter | null;
  per_type: number;
  sort?: 'recommended' | 'distance' | 'rating' | 'price_asc' | 'price_desc' | 'newest' | string;
  filters?: {
    min_rating?: number | null;
    max_price?: number | null;
    region?: string | null;
    category?: string | null;
    amenities?: string[];
    min_stars?: number | null;
    max_duration?: number | null;
  };
  summary: Record<string, number>;
  facets?: Record<string, Record<string, number>>;
  clusters?: Array<{
    id: string;
    count: number;
    latitude: number;
    longitude: number;
    types: Record<string, number>;
    bounds: DiscoveryBounds;
    sample: Array<{ id?: string | null; type: string; label: string; latitude: number; longitude: number }>;
  }>;
  viewport?: {
    area_km2?: number | null;
    density_per_km2?: number | null;
    diagonal_km?: number | null;
    center?: DiscoveryCenter | null;
    cluster_count: number;
    result_count: number;
  };
  meta?: {
    result_count: number;
    cluster_count: number;
    took_ms: number;
    generated_at: string;
  };
  results: {
    destinations?: Destination[];
    hotels?: Hotel[];
    tours?: Tour[];
  };
}

// Filter Types
export interface FilterOptions {
  category?: string;
  priceRange?: [number, number];
  rating?: number;
  location?: string;
}

// API Response Types
export interface ApiResponse<T> {
  data: T;
  message?: string;
  error?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  links: {
    first: string;
    last: string;
    prev: string | null;
    next: string | null;
  };
  meta: {
    current_page: number;
    from: number;
    last_page: number;
    path: string;
    per_page: number;
    to: number;
    total: number;
  };
}

export interface AdminBookingSummary {
  total_bookings: number;
  pending_count: number;
  confirmed_count: number;
  unpaid_count: number;
  paid_count: number;
  refunded_count: number;
  gross_paid: number;
  outstanding_confirmed: number;
  refunded_total: number;
  payment_review_count?: number;
}

// Form Types
export interface LoginFormData {
  email: string;
  password: string;
  remember?: boolean;
}

export interface RegisterFormData {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  role?: 'traveler' | 'professional';
  company_name?: string;
  professional_type?: string;
}

export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
  password_confirmation: string;
  role: 'traveler' | 'professional';
  company_name?: string;
  professional_type?: string;
}

export interface CreateReviewPayload {
  content: string;
  rating: 1 | 2 | 3 | 4 | 5;
  reviewable_type: 'App\\Models\\Destination' | 'App\\Models\\Hotel' | 'App\\Models\\Tour' | 'App\\Models\\Restaurant' | 'App\\Models\\Activity';
  reviewable_id: string;
}

export interface AdminStats {
  users_count: number;
  travelers_count: number;
  professionals_count: number;
  professional_verifications_pending: number;
  bookings_count: number;
  bookings_confirmed: number;
  bookings_pending: number;
  reviews_count: number;
  destinations_count: number;
  hotels_count: number;
  tours_count: number;
  restaurants_count: number;
  blogs_count: number;
  revenue_total: number;
}

export interface PlatformHealthCheck {
  status: 'ok' | 'degraded' | 'down' | string;
  latency_ms?: number;
  message?: string;
  [key: string]: unknown;
}

export interface PlatformHealth {
  status: 'ok' | 'degraded' | string;
  service: string;
  environment?: string;
  checked_at: string;
  request_id?: string;
  checks: Record<string, PlatformHealthCheck>;
  platform?: {
    load: number;
    memory: string;
    storage: string;
  };
  operations?: {
    pending_bookings: number;
    confirmed_unpaid_bookings: number;
    paid_bookings: number;
    refunded_bookings: number;
    pending_partner_verifications: number;
    open_support_messages: number;
    audit_events_24h: number;
  };
  payments?: {
    cmi?: Pick<CmiConfiguration, 'environment' | 'ready_for_checkout' | 'ready_for_production' | 'blocking_count'>;
  };
}
