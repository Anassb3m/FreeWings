import {
  User,
  Destination,
  Hotel,
  Restaurant,
  Tour,
  Activity,
  Blog,
  Booking,
  Review,
  PaginatedResponse,
  RegisterPayload,
  CreateReviewPayload,
  AdminStats,
  CmiConfiguration,
  CmiCertificationReplay,
  PendingListing,
  Favorite,
  SearchResponse,
  ProfessionalProfile,
  ProfessionalScheduleSlot,
  AuditLog,
  ContactMessage,
  AdminBookingSummary,
  BookingAvailabilityQuote,
  PlatformHealth,
  CmiCheckoutPayload,
  CmiPaymentStatus,
  DiscoveryBounds,
  DiscoveryResponse,
  PaymentEvent,
  PaymentEventSummary,
  CurrencyRates,
} from '../types';
import {
  ActivitySchema,
  AdminBookingSummarySchema,
  AdminStatsSchema,
  AuditLogSchema,
  AuthResponseSchema,
  BlogSchema,
  BookingAvailabilityQuoteSchema,
  BookingSchema,
  CmiCertificationReplaySchema,
  CmiConfigurationSchema,
  CmiCheckoutPayloadSchema,
  CmiPaymentStatusSchema,
  DiscoveryResponseSchema,
  ContactMessageSchema,
  DestinationSchema,
  FavoriteSchema,
  HotelSchema,
  PaginatedSchema,
  PaymentEventSchema,
  PaymentEventSummarySchema,
  CurrencyRatesSchema,
  PlatformHealthSchema,
  ProfessionalProfileSchema,
  RestaurantSchema,
  ReviewSchema,
  SearchResponseSchema,
  TourSchema,
  UserSchema,
} from '../lib/schemas';
import { reportClientEvent } from './clientTelemetry';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';

function createRequestId(): string {
  if (globalThis.crypto?.randomUUID) {
    return `fw-web-${globalThis.crypto.randomUUID()}`;
  }

  return `fw-web-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function extractCollection<T>(response: unknown): T[] {
  if (Array.isArray(response)) return response as T[];

  if (response && typeof response === 'object') {
    const data = (response as { data?: unknown }).data;

    if (Array.isArray(data)) return data as T[];
    if (data && typeof data === 'object' && Array.isArray((data as { data?: unknown }).data)) {
      return (data as { data: T[] }).data;
    }
  }

  return [];
}

function unwrapResource(response: unknown): unknown {
  if (response && typeof response === 'object') {
    const data = (response as { data?: unknown }).data;

    if (data && typeof data === 'object' && !Array.isArray(data)) {
      return data;
    }
  }

  return response;
}

export class ApiError extends Error {
  constructor(
    message: string,
    public statusCode: number,
    public errors?: Record<string, string[]>,
    public requestId?: string
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

function reportApiError(endpoint: string, statusCode: number, message: string, requestId: string, method = 'GET'): void {
  if (endpoint.includes('/client-events')) return;

  reportClientEvent({
    type: 'api_error',
    severity: statusCode >= 500 || statusCode === 0 ? 'error' : 'warning',
    message,
    metadata: {
      endpoint: endpoint.split('?')[0],
      method,
      status_code: statusCode,
      request_id: requestId,
      online: typeof navigator === 'undefined' ? true : navigator.onLine,
    },
  });
}

class ApiService {
  async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${API_BASE_URL}${endpoint}`;
    const isFormData = options.body instanceof FormData;
    const outboundRequestId = createRequestId();
    
    const defaultOptions: RequestInit = {
      headers: {
        'Accept': 'application/json',
        'X-Request-Id': outboundRequestId,
        'X-FreeWings-Locale': localStorage.getItem('freewings_locale') || 'en',
        ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
      },
      ...options,
    };

    const token = localStorage.getItem('freewings_token');
    if (token) {
      defaultOptions.headers = {
        ...defaultOptions.headers,
        Authorization: `Bearer ${token}`,
      };
    }

    let response: Response;

    try {
      response = await fetch(url, defaultOptions);
    } catch {
      const message = 'Network error. Please check your connection and try again.';
      reportApiError(endpoint, 0, message, outboundRequestId, defaultOptions.method || 'GET');
      throw new ApiError(message, 0, undefined, outboundRequestId);
    }

    const requestId = response.headers.get('X-Request-Id') ?? outboundRequestId;
    const result = await response.json().catch(() => ({ message: 'Invalid server response' }));

    if (response.status === 401) {
      localStorage.removeItem('freewings_token');

      if (!window.location.pathname.startsWith('/auth/')) {
        window.location.href = '/auth/login';
      }

      const message = 'Session expired. Please log in again.';
      reportApiError(endpoint, 401, message, requestId, defaultOptions.method || 'GET');
      throw new ApiError(message, 401, undefined, requestId);
    }

    if (!response.ok) {
      if (response.status === 422 && result.errors) {
        const firstError = Object.values(result.errors as Record<string, string[]>)[0]?.[0];
        const message = firstError ?? result.message ?? 'Validation failed';
        reportApiError(endpoint, 422, message, requestId, defaultOptions.method || 'GET');
        throw new ApiError(message, 422, result.errors, requestId);
      }

      const message = result.message || `HTTP error! status: ${response.status}`;
      reportApiError(endpoint, response.status, message, requestId, defaultOptions.method || 'GET');
      throw new ApiError(message, response.status, undefined, requestId);
    }

    return result;
  }

  // Auth endpoints
  async login(email: string, password: string): Promise<{user: User, token: string}> {
    const response = await this.request<unknown>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    return AuthResponseSchema.parse(response) as { user: User; token: string };
  }

  async register(userData: RegisterPayload): Promise<{user: User, token: string}> {
    const response = await this.request<unknown>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
    return AuthResponseSchema.parse(response) as { user: User; token: string };
  }

  async logout(): Promise<void> {
    return this.request<void>('/auth/logout', {
      method: 'POST',
    });
  }

  async getCurrentUser(): Promise<User> {
    const response = await this.request<unknown>('/auth/me');
    return UserSchema.parse(unwrapResource(response)) as User;
  }

  // Destinations
  async getDestinations(params?: Record<string, string>): Promise<PaginatedResponse<Destination>> {
    const query = params ? `?${new URLSearchParams(params).toString()}` : '';
    const response = await this.request<unknown>(`/destinations${query}`);
    return PaginatedSchema(DestinationSchema).parse(response) as PaginatedResponse<Destination>;
  }

  async getDestination(id: string): Promise<Destination> {
    const response = await this.request<unknown>(`/destinations/${id}`);
    return DestinationSchema.parse(unwrapResource(response)) as Destination;
  }

  async getFeaturedDestinations(params?: Record<string, string>): Promise<Destination[]> {
    const query = params ? `?${new URLSearchParams(params).toString()}` : '';
    const response = await this.request<unknown>(`/destinations/featured${query}`);
    return DestinationSchema.array().parse(extractCollection<Destination>(response)) as Destination[];
  }

  // Hotels
  async getHotels(params?: Record<string, string>): Promise<PaginatedResponse<Hotel>> {
    const query = params ? `?${new URLSearchParams(params).toString()}` : '';
    const response = await this.request<unknown>(`/hotels${query}`);
    return PaginatedSchema(HotelSchema).parse(response) as PaginatedResponse<Hotel>;
  }

  async getHotel(id: string): Promise<Hotel> {
    const response = await this.request<unknown>(`/hotels/${id}`);
    return HotelSchema.parse(unwrapResource(response)) as Hotel;
  }

  // Restaurants
  async getRestaurants(params?: Record<string, string>): Promise<PaginatedResponse<Restaurant>> {
    const query = params ? `?${new URLSearchParams(params).toString()}` : '';
    const response = await this.request<unknown>(`/restaurants${query}`);
    return PaginatedSchema(RestaurantSchema).parse(response) as PaginatedResponse<Restaurant>;
  }

  async getRestaurant(id: string): Promise<Restaurant> {
    const response = await this.request<unknown>(`/restaurants/${id}`);
    return RestaurantSchema.parse(unwrapResource(response)) as Restaurant;
  }

  // Tours
  async getTours(params?: Record<string, string>): Promise<PaginatedResponse<Tour>> {
    const query = params ? `?${new URLSearchParams(params).toString()}` : '';
    const response = await this.request<unknown>(`/tours${query}`);
    return PaginatedSchema(TourSchema).parse(response) as PaginatedResponse<Tour>;
  }

  async getTour(id: string): Promise<Tour> {
    const response = await this.request<unknown>(`/tours/${id}`);
    return TourSchema.parse(unwrapResource(response)) as Tour;
  }

  async getFeaturedTours(): Promise<Tour[]> {
    const response = await this.request<unknown>('/tours/featured');
    return TourSchema.array().parse(extractCollection<Tour>(response)) as Tour[];
  }

  // Activities
  async getActivities(params?: Record<string, string>): Promise<PaginatedResponse<Activity>> {
    const query = params ? `?${new URLSearchParams(params).toString()}` : '';
    const response = await this.request<unknown>(`/activities${query}`);
    return PaginatedSchema(ActivitySchema).parse(response) as PaginatedResponse<Activity>;
  }

  async getActivity(id: string): Promise<Activity> {
    const response = await this.request<unknown>(`/activities/${id}`);
    return ActivitySchema.parse(unwrapResource(response)) as Activity;
  }

  // Blogs
  async getBlogs(params?: Record<string, string>): Promise<PaginatedResponse<Blog>> {
    const query = params ? `?${new URLSearchParams(params).toString()}` : '';
    const response = await this.request<unknown>(`/blogs${query}`);
    return PaginatedSchema(BlogSchema).parse(response) as PaginatedResponse<Blog>;
  }

  async getBlog(id: string): Promise<Blog> {
    const response = await this.request<unknown>(`/blogs/${id}`);
    return BlogSchema.parse(unwrapResource(response)) as Blog;
  }

  async getLatestBlogs(): Promise<Blog[]> {
    const response = await this.request<unknown>('/blogs/latest');
    return BlogSchema.array().parse(extractCollection<Blog>(response)) as Blog[];
  }

  async getFeaturedReviews(): Promise<Review[]> {
    const response = await this.request<unknown>('/reviews/featured');
    return ReviewSchema.array().parse(extractCollection<Review>(response)) as Review[];
  }

  // Bookings
  async createBooking(bookingData: Partial<Booking>): Promise<Booking> {
    const response = await this.request<unknown>('/user/bookings', {
      method: 'POST',
      body: JSON.stringify(bookingData),
    });

    return BookingSchema.parse(unwrapResource(response)) as Booking;
  }

  async getBookingAvailability(params: Pick<Booking, 'bookable_id' | 'bookable_type' | 'start_date' | 'guests_count'> & { end_date?: string | null }): Promise<BookingAvailabilityQuote> {
    const query = new URLSearchParams({
      bookable_id: params.bookable_id,
      bookable_type: params.bookable_type,
      start_date: params.start_date,
      guests_count: String(params.guests_count),
      ...(params.end_date ? { end_date: params.end_date } : {}),
    }).toString();

    const response = await this.request<unknown>(`/booking-availability?${query}`);
    return BookingAvailabilityQuoteSchema.parse(response) as BookingAvailabilityQuote;
  }

  async getUserBookings(): Promise<Booking[]> {
    const response = await this.request<unknown>('/user/bookings');
    return BookingSchema.array().parse(extractCollection<Booking>(response)) as Booking[];
  }

  async cancelBooking(id: string): Promise<Booking> {
    const response = await this.request<unknown>(`/user/bookings/${id}/cancel`, {
      method: 'POST',
    });

    return BookingSchema.parse(unwrapResource(response)) as Booking;
  }

  async createCmiCheckout(id: string): Promise<CmiCheckoutPayload> {
    const response = await this.request<unknown>(`/user/bookings/${id}/payments/cmi/checkout`, {
      method: 'POST',
    });

    return CmiCheckoutPayloadSchema.parse(response) as CmiCheckoutPayload;
  }

  async getCmiPaymentStatus(params: { order_id?: string; booking_id?: string }): Promise<CmiPaymentStatus> {
    const query = new URLSearchParams();
    if (params.order_id) query.set('order_id', params.order_id);
    if (params.booking_id) query.set('booking_id', params.booking_id);

    const response = await this.request<unknown>(`/user/payments/cmi/status?${query.toString()}`);
    return CmiPaymentStatusSchema.parse(response) as CmiPaymentStatus;
  }

  // Reviews
  async createReview(reviewData: CreateReviewPayload): Promise<Review> {
    const response = await this.request<unknown>('/user/reviews', {
      method: 'POST',
      body: JSON.stringify(reviewData),
    });

    return ReviewSchema.parse(unwrapResource(response)) as Review;
  }

  async updateReview(id: string, reviewData: Partial<Pick<CreateReviewPayload, 'content' | 'rating'>>): Promise<Review> {
    const response = await this.request<unknown>(`/user/reviews/${id}`, {
      method: 'PUT',
      body: JSON.stringify(reviewData),
    });

    return ReviewSchema.parse(unwrapResource(response)) as Review;
  }

  async deleteReview(id: string): Promise<void> {
    return this.request<void>(`/user/reviews/${id}`, {
      method: 'DELETE',
    });
  }

  // Admin specific
  async getUsers(params?: Record<string, string>): Promise<PaginatedResponse<User>> {
    const query = params ? `?${new URLSearchParams(params).toString()}` : '';
    const response = await this.request<unknown>(`/admin/users${query}`);
    return PaginatedSchema(UserSchema).parse(response) as PaginatedResponse<User>;
  }

  async updateAdminUser(id: string, data: { role?: User['role']; account_status?: 'active' | 'suspended'; note?: string }): Promise<User> {
    const response = await this.request<unknown>(`/admin/users/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });

    return UserSchema.parse(unwrapResource(response)) as User;
  }

  async retireAdminUser(id: string): Promise<User> {
    const response = await this.request<unknown>(`/admin/users/${id}`, {
      method: 'DELETE',
    });

    return UserSchema.parse(unwrapResource(response)) as User;
  }

  async getAdminReviews(params?: Record<string, string>): Promise<PaginatedResponse<Review>> {
    const query = params ? `?${new URLSearchParams(params).toString()}` : '';
    const response = await this.request<unknown>(`/admin/reviews${query}`);
    return PaginatedSchema(ReviewSchema).parse(response) as PaginatedResponse<Review>;
  }

  async deleteAdminReview(id: string): Promise<void> {
    return this.request<void>(`/admin/reviews/${id}`, {
      method: 'DELETE',
    });
  }

  async getPendingListings(): Promise<PaginatedResponse<PendingListing>> {
    return this.request('/admin/listings/pending');
  }

  async approveListing(type: string, id: string): Promise<void> {
    return this.request<void>(`/admin/listings/${type}/${id}/approve`, {
      method: 'POST',
    });
  }

  async rejectListing(type: string, id: string): Promise<void> {
    return this.request<void>(`/admin/listings/${type}/${id}/reject`, {
      method: 'POST',
    });
  }

  async getPendingProfessionalVerifications(): Promise<PaginatedResponse<ProfessionalProfile>> {
    const response = await this.request<unknown>('/admin/professionals/pending');
    return PaginatedSchema(ProfessionalProfileSchema).parse(response) as PaginatedResponse<ProfessionalProfile>;
  }

  async approveProfessionalVerification(id: string): Promise<ProfessionalProfile> {
    const response = await this.request<unknown>(`/admin/professionals/${id}/approve`, {
      method: 'POST',
    });

    return ProfessionalProfileSchema.parse(unwrapResource(response)) as ProfessionalProfile;
  }

  async rejectProfessionalVerification(id: string): Promise<ProfessionalProfile> {
    const response = await this.request<unknown>(`/admin/professionals/${id}/reject`, {
      method: 'POST',
    });

    return ProfessionalProfileSchema.parse(unwrapResource(response)) as ProfessionalProfile;
  }

  async getAdminBookings(params?: Record<string, string>): Promise<PaginatedResponse<Booking> & { summary?: AdminBookingSummary }> {
    const query = params ? `?${new URLSearchParams(params).toString()}` : '';
    const response = await this.request<unknown>(`/admin/bookings${query}`);
    return PaginatedSchema(BookingSchema)
      .extend({ summary: AdminBookingSummarySchema.optional() })
      .parse(response) as PaginatedResponse<Booking> & { summary?: AdminBookingSummary };
  }

  async getPaymentEvents(params?: Record<string, string>): Promise<PaginatedResponse<PaymentEvent> & { summary?: PaymentEventSummary }> {
    const query = params ? `?${new URLSearchParams(params).toString()}` : '';
    const response = await this.request<unknown>(`/admin/payment-events${query}`);
    return PaginatedSchema(PaymentEventSchema)
      .extend({ summary: PaymentEventSummarySchema.optional() })
      .parse(response) as PaginatedResponse<PaymentEvent> & { summary?: PaymentEventSummary };
  }

  async getCmiConfiguration(): Promise<CmiConfiguration> {
    const response = await this.request<unknown>('/admin/payments/cmi/configuration');
    return CmiConfigurationSchema.parse(response) as CmiConfiguration;
  }

  async replayCmiCertification(data: { booking_id: string; scenario: string; amount?: number }): Promise<CmiCertificationReplay> {
    const response = await this.request<unknown>('/admin/payments/cmi/certification-replay', {
      method: 'POST',
      body: JSON.stringify(data),
    });

    return CmiCertificationReplaySchema.parse(response) as CmiCertificationReplay;
  }

  async exportPaymentEventsCsv(params?: Record<string, string>): Promise<{ blob: Blob; filename: string }> {
    const query = params ? `?${new URLSearchParams(params).toString()}` : '';
    const outboundRequestId = createRequestId();
    const headers: Record<string, string> = {
      Accept: 'text/csv',
      'X-Request-Id': outboundRequestId,
    };
    const token = localStorage.getItem('freewings_token');

    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    let response: Response;

    try {
      response = await fetch(`${API_BASE_URL}/admin/payment-events/export${query}`, { headers });
    } catch {
      const message = 'Network error. Please check your connection and try again.';
      reportApiError('/admin/payment-events/export', 0, message, outboundRequestId, 'GET');
      throw new ApiError(message, 0, undefined, outboundRequestId);
    }

    const requestId = response.headers.get('X-Request-Id') ?? outboundRequestId;

    if (response.status === 401) {
      localStorage.removeItem('freewings_token');

      if (!window.location.pathname.startsWith('/auth/')) {
        window.location.href = '/auth/login';
      }

      const message = 'Session expired. Please log in again.';
      reportApiError('/admin/payment-events/export', 401, message, requestId, 'GET');
      throw new ApiError(message, 401, undefined, requestId);
    }

    if (!response.ok) {
      const result = await response.json().catch(() => null);
      const message = result?.message || `Export failed with status ${response.status}`;
      reportApiError('/admin/payment-events/export', response.status, message, requestId, 'GET');
      throw new ApiError(message, response.status, undefined, requestId);
    }

    const disposition = response.headers.get('Content-Disposition') ?? '';
    const filenameMatch = disposition.match(/filename="?([^";]+)"?/i);

    return {
      blob: await response.blob(),
      filename: filenameMatch?.[1] ?? `freewings-cmi-reconciliation-${new Date().toISOString().slice(0, 10)}.csv`,
    };
  }

  async getAuditLogs(params?: Record<string, string>): Promise<PaginatedResponse<AuditLog>> {
    const query = params ? `?${new URLSearchParams(params).toString()}` : '';
    const response = await this.request<unknown>(`/admin/audit-logs${query}`);
    return PaginatedSchema(AuditLogSchema).parse(response) as PaginatedResponse<AuditLog>;
  }

  async confirmAdminBooking(id: string): Promise<Booking> {
    const response = await this.request<unknown>(`/admin/bookings/${id}/confirm`, {
      method: 'POST',
    });

    return BookingSchema.parse(unwrapResource(response)) as Booking;
  }

  async rejectAdminBooking(id: string): Promise<Booking> {
    const response = await this.request<unknown>(`/admin/bookings/${id}/reject`, {
      method: 'POST',
    });

    return BookingSchema.parse(unwrapResource(response)) as Booking;
  }

  async markBookingPaid(id: string): Promise<Booking> {
    const response = await this.request<unknown>(`/admin/bookings/${id}/mark-paid`, {
      method: 'POST',
    });

    return BookingSchema.parse(unwrapResource(response)) as Booking;
  }

  async refundBooking(id: string): Promise<Booking> {
    const response = await this.request<unknown>(`/admin/bookings/${id}/refund`, {
      method: 'POST',
    });

    return BookingSchema.parse(unwrapResource(response)) as Booking;
  }

  async getProfessionalListings(): Promise<Tour[]> {
    const response = await this.request<unknown>('/professional/tours');

    if (response && typeof response === 'object' && 'tours' in response) {
      return ((response as { tours?: PaginatedResponse<Tour> }).tours?.data ?? []) as Tour[];
    }

    return TourSchema.array().parse(extractCollection<Tour>(response)) as Tour[];
  }

  async createProfessionalTour(tourData: Partial<Tour> & { image_url?: string }): Promise<Tour> {
    const response = await this.request<unknown>('/professional/tours', {
      method: 'POST',
      body: JSON.stringify(tourData),
    });

    return TourSchema.parse(unwrapResource(response)) as Tour;
  }

  async updateProfessionalTour(id: string, tourData: Partial<Tour> & { image_url?: string }): Promise<Tour> {
    const response = await this.request<unknown>(`/professional/tours/${id}`, {
      method: 'PUT',
      body: JSON.stringify(tourData),
    });

    return TourSchema.parse(unwrapResource(response)) as Tour;
  }

  async deleteProfessionalTour(id: string): Promise<Tour | null> {
    const response = await this.request<unknown>(`/professional/tours/${id}`, {
      method: 'DELETE',
    });

    if (!response) return null;
    return TourSchema.parse(unwrapResource(response)) as Tour;
  }

  async getProfessionalBookings(): Promise<Booking[]> {
    const response = await this.request<unknown>('/professional/bookings');
    return BookingSchema.array().parse(extractCollection<Booking>(response)) as Booking[];
  }

  async confirmProfessionalBooking(id: string): Promise<Booking> {
    const response = await this.request<unknown>(`/professional/bookings/${id}/confirm`, {
      method: 'POST',
    });

    return BookingSchema.parse(unwrapResource(response)) as Booking;
  }

  async rejectProfessionalBooking(id: string): Promise<Booking> {
    const response = await this.request<unknown>(`/professional/bookings/${id}/reject`, {
      method: 'POST',
    });

    return BookingSchema.parse(unwrapResource(response)) as Booking;
  }

  async submitProfessionalVerification(licenseNumber: string, document: File): Promise<ProfessionalProfile> {
    const formData = new FormData();
    formData.append('license_number', licenseNumber);
    formData.append('document', document);

    const response = await this.request<unknown>('/professional/verify', {
      method: 'POST',
      body: formData,
    });

    return ProfessionalProfileSchema.parse(unwrapResource(response)) as ProfessionalProfile;
  }

  async updateProfessionalSchedule(schedule: ProfessionalScheduleSlot[]): Promise<ProfessionalProfile> {
    const response = await this.request<unknown>('/professional/schedule', {
      method: 'PUT',
      body: JSON.stringify({ schedule }),
    });

    return ProfessionalProfileSchema.parse(unwrapResource(response)) as ProfessionalProfile;
  }

  // Search
  async search(query: string, type?: string, limit = 8): Promise<SearchResponse> {
    const params = new URLSearchParams({ q: query });
    if (type) params.append('type', type);
    params.append('limit', String(limit));
    
    const response = await this.request<unknown>(`/search?${params.toString()}`, {
      method: 'GET',
    });
    return SearchResponseSchema.parse(response) as SearchResponse;
  }

  async discovery(params: {
    q?: string;
    types?: string[];
    bbox?: DiscoveryBounds;
    center?: { latitude: number; longitude: number };
    min_rating?: number;
    max_price?: number;
    region?: string;
    category?: string;
    amenities?: string[];
    min_stars?: number;
    max_duration?: number;
    sort?: string;
    cluster_precision?: number;
    per_type?: number;
  }): Promise<DiscoveryResponse> {
    const query = new URLSearchParams();
    if (params.q?.trim()) query.set('q', params.q.trim());
    if (params.types?.length) query.set('types', params.types.join(','));
    if (params.bbox) {
      query.set('bbox', [
        params.bbox.west,
        params.bbox.south,
        params.bbox.east,
        params.bbox.north,
      ].join(','));
    }
    if (params.center) {
      query.set('center_lat', String(params.center.latitude));
      query.set('center_lng', String(params.center.longitude));
    }
    if (params.min_rating != null) query.set('min_rating', String(params.min_rating));
    if (params.max_price != null) query.set('max_price', String(params.max_price));
    if (params.region) query.set('region', params.region);
    if (params.category) query.set('category', params.category);
    if (params.amenities?.length) query.set('amenities', params.amenities.join(','));
    if (params.min_stars != null) query.set('min_stars', String(params.min_stars));
    if (params.max_duration != null) query.set('max_duration', String(params.max_duration));
    if (params.sort) query.set('sort', params.sort);
    if (params.cluster_precision != null) query.set('cluster_precision', String(params.cluster_precision));
    if (params.per_type != null) query.set('per_type', String(params.per_type));

    const response = await this.request<unknown>(`/discovery?${query.toString()}`, {
      method: 'GET',
    });

    return DiscoveryResponseSchema.parse(response) as DiscoveryResponse;
  }

  async getCurrencyRates(): Promise<CurrencyRates> {
    const response = await this.request<unknown>('/currency/rates');
    return CurrencyRatesSchema.parse(response) as CurrencyRates;
  }

  // Profile update
  async updateProfile(userData: Pick<User, 'name' | 'email'> & { avatar?: string }): Promise<User> {
    const response = await this.request<unknown>('/user/profile', {
      method: 'PUT',
      body: JSON.stringify(userData),
    });

    return UserSchema.parse(unwrapResource(response)) as User;
  }

  async submitContact(data: { name: string; email: string; subject: string; message: string; category: string }): Promise<{ message: string; reference_id: string }> {
    return this.request('/contact', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getContactMessages(params?: Record<string, string>): Promise<PaginatedResponse<ContactMessage>> {
    const query = params ? `?${new URLSearchParams(params).toString()}` : '';
    const response = await this.request<unknown>(`/admin/contact-messages${query}`);
    return PaginatedSchema(ContactMessageSchema).parse(response) as PaginatedResponse<ContactMessage>;
  }

  async updateContactMessage(id: number, data: Partial<Pick<ContactMessage, 'status' | 'priority'>>): Promise<ContactMessage> {
    const response = await this.request<unknown>(`/admin/contact-messages/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });

    return ContactMessageSchema.parse(unwrapResource(response)) as ContactMessage;
  }

  async getUserReviews(): Promise<PaginatedResponse<Review>> {
    const response = await this.request<unknown>('/user/profile/reviews');
    return PaginatedSchema(ReviewSchema).parse(response) as PaginatedResponse<Review>;
  }

  async getFavorites(): Promise<Favorite[]> {
    const response = await this.request<unknown>('/user/profile/favorites');
    return FavoriteSchema.array().parse(extractCollection<Favorite>(response)) as Favorite[];
  }

  async addFavorite(favorableId: string, favorableType: string): Promise<Favorite> {
    const response = await this.request<unknown>('/user/profile/favorites', {
      method: 'POST',
      body: JSON.stringify({ favorable_id: favorableId, favorable_type: favorableType }),
    });

    return FavoriteSchema.parse(unwrapResource(response)) as Favorite;
  }

  async removeFavorite(id: string): Promise<void> {
    return this.request<void>(`/user/profile/favorites/${id}`, {
      method: 'DELETE',
    });
  }

  async getAdminStats(): Promise<AdminStats> {
    const response = await this.request<unknown>('/admin/stats');
    return AdminStatsSchema.parse(response) as AdminStats;
  }

  async getPlatformHealth(): Promise<PlatformHealth> {
    const response = await this.request<unknown>('/health');
    return PlatformHealthSchema.parse(response) as PlatformHealth;
  }

  async getAdminPlatformHealth(): Promise<PlatformHealth> {
    const response = await this.request<unknown>('/admin/health');
    return PlatformHealthSchema.parse(response) as PlatformHealth;
  }

}

export const apiService = new ApiService();
export default apiService;
