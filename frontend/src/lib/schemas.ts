type RecordValue = Record<string, unknown>;

type Parser<T> = {
  parse: (input: unknown) => T;
  array: () => Parser<T[]>;
  optional: () => Parser<T | undefined>;
  extend: <E extends Record<string, Parser<unknown>>>(extra: E) => Parser<T & Record<string, unknown>>;
};

const asRecord = (value: unknown): RecordValue => (
  value && typeof value === 'object' && !Array.isArray(value) ? value as RecordValue : {}
);

const asArray = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);

const asString = (value: unknown, fallback = ''): string => (
  typeof value === 'string' ? value : value == null ? fallback : String(value)
);

const asNullableString = (value: unknown): string | null | undefined => (
  value == null ? value as null | undefined : asString(value)
);

const asNumber = (value: unknown, fallback = 0): number => {
  const next = Number(value);
  return Number.isFinite(next) ? next : fallback;
};

const asInt = (value: unknown, fallback = 0): number => Math.trunc(asNumber(value, fallback));

const asBoolean = (value: unknown, fallback = false): boolean => (
  typeof value === 'boolean' ? value : value == null ? fallback : Boolean(value)
);

const asLooseArray = (value: unknown): unknown[] => {
  if (Array.isArray(value)) return value;

  if (typeof value === 'string') {
    const trimmed = value.trim();

    if (!trimmed) return [];

    try {
      const parsed = JSON.parse(trimmed);
      return Array.isArray(parsed) ? parsed : [trimmed];
    } catch {
      return [trimmed];
    }
  }

  return [];
};

const stringArray = (value: unknown): string[] => asLooseArray(value).map((item) => asString(item).trim()).filter(Boolean);

const objectOrNull = (value: unknown): RecordValue | null => {
  if (value == null) return null;
  const record = asRecord(value);
  return Object.keys(record).length > 0 ? record : null;
};

const createParser = <T>(normalizer: (input: unknown) => T): Parser<T> => {
  const parser: Parser<T> = {
    parse: normalizer,
    array: () => createParser<T[]>((input) => asArray(input).map((item) => parser.parse(item))),
    optional: () => createParser<T | undefined>((input) => (input == null ? undefined : parser.parse(input))),
    extend: (extra) => createParser<T & Record<string, unknown>>((input) => {
      const base = parser.parse(input) as T & Record<string, unknown>;
      const record = asRecord(input);

      for (const [key, extraParser] of Object.entries(extra)) {
        if (key in record) {
          (base as RecordValue)[key] = extraParser.parse(record[key]);
        }
      }

      return base;
    }),
  };

  return parser;
};

const timelineItem = (input: unknown) => {
  const record = asRecord(input);

  return {
    ...record,
    key: asString(record.key),
    label: asString(record.label),
    status: asString(record.status),
    description: asString(record.description),
  };
};

export const ProfessionalProfileSchema = createParser((input) => {
  const record = asRecord(input);

  return {
    ...record,
    id: asString(record.id),
    company_name: asString(record.company_name),
    professional_type: asString(record.professional_type),
    verification_status: asString(record.verification_status),
    license_number: asNullableString(record.license_number),
    verification_document: asNullableString(record.verification_document),
    schedule: record.schedule == null
      ? record.schedule as null | undefined
      : asArray(record.schedule).map((slot) => {
        const item = asRecord(slot);
        return { day: asString(item.day), hours: asString(item.hours) };
      }),
  };
});

export const UserSchema = createParser((input) => {
  const record = asRecord(input);
  const role = asString(record.role, 'traveler');

  return {
    ...record,
    id: asString(record.id),
    name: asString(record.name),
    email: asString(record.email),
    role: ['traveler', 'professional', 'admin'].includes(role) ? role : 'traveler',
    avatar: asNullableString(record.avatar),
    meta: objectOrNull(record.meta),
    professional: record.professional == null ? record.professional as null | undefined : ProfessionalProfileSchema.parse(record.professional),
    created_at: asString(record.created_at) || undefined,
  };
});

export const DestinationSchema = createParser((input) => {
  const record = asRecord(input);

  return {
    ...record,
    id: asString(record.id),
    name: asString(record.name),
    slug: asNullableString(record.slug) ?? '',
    description: asString(record.description),
    region: asString(record.region),
    image_urls: stringArray(record.image_urls),
    image_url: asNullableString(record.image_url),
    rating: asNumber(record.rating),
    reviews_count: record.reviews_count == null ? undefined : asInt(record.reviews_count),
    latitude: asNumber(record.latitude),
    longitude: asNumber(record.longitude),
  };
});

export const RoomSchema = createParser((input) => {
  const record = asRecord(input);

  return {
    ...record,
    id: asString(record.id),
    hotel_id: asString(record.hotel_id) || undefined,
    name: asString(record.name),
    description: asNullableString(record.description),
    price: asNumber(record.price),
    size: asNullableString(record.size),
    capacity: asInt(record.capacity),
    amenities: stringArray(record.amenities),
    image_url: asNullableString(record.image_url),
  };
});

export const ReviewableSummarySchema = createParser((input) => {
  const record = asRecord(input);

  return {
    ...record,
    id: asString(record.id),
    type: asString(record.type) || undefined,
    name: asNullableString(record.name),
    title: asNullableString(record.title),
    slug: asNullableString(record.slug),
    image_urls: stringArray(record.image_urls),
    image_url: asNullableString(record.image_url),
  };
});

export const ReviewSchema = createParser((input) => {
  const record = asRecord(input);

  return {
    ...record,
    id: asString(record.id),
    user_id: asString(record.user_id) || undefined,
    user_name: asString(record.user_name, 'Traveler'),
    user_avatar: asNullableString(record.user_avatar),
    reviewable_type: asString(record.reviewable_type) || undefined,
    reviewable_id: asString(record.reviewable_id) || undefined,
    reviewable: record.reviewable == null ? record.reviewable as null | undefined : ReviewableSummarySchema.parse(record.reviewable),
    rating: asNumber(record.rating),
    content: asNullableString(record.content),
    comment: asString(record.comment),
    created_at: asString(record.created_at),
  };
});

export const HotelSchema = createParser((input) => {
  const record = asRecord(input);

  return {
    ...record,
    id: asString(record.id),
    destination_id: asString(record.destination_id) || undefined,
    name: asString(record.name),
    description: asString(record.description),
    address: asString(record.address),
    latitude: record.latitude == null ? record.latitude as null | undefined : asNumber(record.latitude),
    longitude: record.longitude == null ? record.longitude as null | undefined : asNumber(record.longitude),
    image_urls: stringArray(record.image_urls),
    image_url: asNullableString(record.image_url),
    price: asNumber(record.price),
    rating: asNumber(record.rating),
    amenities: stringArray(record.amenities),
    rooms: record.rooms == null ? undefined : RoomSchema.array().parse(record.rooms),
    reviews: record.reviews == null ? undefined : ReviewSchema.array().parse(record.reviews),
    status: asString(record.status) || undefined,
    created_at: asString(record.created_at) || undefined,
  };
});

export const RestaurantSchema = createParser((input) => {
  const record = asRecord(input);

  return {
    ...record,
    id: asString(record.id),
    destination_id: asString(record.destination_id) || undefined,
    name: asString(record.name),
    description: asString(record.description),
    image_urls: stringArray(record.image_urls),
    image_url: asNullableString(record.image_url),
    location: asString(record.location),
    cuisine_type: asString(record.cuisine_type),
    price_range: asString(record.price_range),
    opening_hours: asString(record.opening_hours),
    rating: asNumber(record.rating),
    reviews: record.reviews == null ? undefined : ReviewSchema.array().parse(record.reviews),
    status: asString(record.status) || undefined,
    created_at: asString(record.created_at) || undefined,
  };
});

export const BlogSchema = createParser((input) => {
  const record = asRecord(input);

  return {
    ...record,
    id: asString(record.id),
    author_id: asString(record.author_id) || undefined,
    title: asString(record.title),
    slug: asNullableString(record.slug),
    excerpt: asNullableString(record.excerpt),
    content: asString(record.content),
    image_urls: stringArray(record.image_urls),
    image_url: asNullableString(record.image_url),
    author: typeof record.author === 'string' ? record.author : {
      ...asRecord(record.author),
      name: asNullableString(asRecord(record.author).name),
      avatar: asNullableString(asRecord(record.author).avatar),
      bio: asNullableString(asRecord(record.author).bio),
    },
    relatedBlogs: Array.isArray(record.relatedBlogs) ? record.relatedBlogs.map((item) => {
      const related = asRecord(item);
      return {
        id: asString(related.id),
        title: asString(related.title),
        image: asNullableString(related.image),
        date: asNullableString(related.date),
        author: typeof related.author === 'string' ? related.author : asNullableString(asRecord(related.author).name),
      };
    }) : undefined,
    publish_date: asNullableString(record.publish_date),
    category: asNullableString(record.category),
  };
});

export const TourSchema = createParser((input) => {
  const record = asRecord(input);

  return {
    ...record,
    id: asString(record.id),
    destination_id: asString(record.destination_id) || undefined,
    professional_id: asString(record.professional_id) || undefined,
    title: asString(record.title),
    description: asString(record.description),
    image_urls: stringArray(record.image_urls),
    duration_days: record.duration_days == null ? undefined : asInt(record.duration_days, 1),
    price: record.price == null ? undefined : asNumber(record.price),
    rating: record.rating == null ? undefined : asNumber(record.rating),
    capacity: record.capacity == null ? record.capacity as null | undefined : asNumber(record.capacity),
    meeting_point: asNullableString(record.meeting_point),
    latitude: record.latitude == null ? record.latitude as null | undefined : asNumber(record.latitude),
    longitude: record.longitude == null ? record.longitude as null | undefined : asNumber(record.longitude),
  };
});

export const ActivitySchema = createParser((input) => {
  const record = asRecord(input);

  return {
    ...record,
    id: asString(record.id),
    destination_id: asString(record.destination_id) || undefined,
    title: asString(record.title),
    description: asNullableString(record.description),
    category: asNullableString(record.category),
    image_urls: stringArray(record.image_urls),
    duration_minutes: record.duration_minutes == null ? record.duration_minutes as null | undefined : asNumber(record.duration_minutes),
    capacity: record.capacity == null ? record.capacity as null | undefined : asInt(record.capacity),
    price: record.price == null ? record.price as null | undefined : asNumber(record.price),
    rating: record.rating == null ? undefined : asNumber(record.rating),
    reviews_count: record.reviews_count == null ? undefined : asInt(record.reviews_count),
  };
});

export const BookingStatusSchema = createParser((input) => {
  const status = asString(input, 'pending');
  return ['pending', 'confirmed', 'cancelled', 'completed', 'rejected'].includes(status) ? status : 'pending';
});

export const PaymentStatusSchema = createParser((input) => {
  const status = asString(input, 'unpaid');
  return ['unpaid', 'paid', 'refunded'].includes(status) ? status : 'unpaid';
});

export const BookingSchema = createParser((input) => {
  const record = asRecord(input);

  return {
    ...record,
    id: asString(record.id),
    user_id: asString(record.user_id) || undefined,
    bookable_id: asString(record.bookable_id),
    bookable_type: asString(record.bookable_type),
    bookable: objectOrNull(record.bookable),
    user: record.user == null ? undefined : UserSchema.parse(record.user),
    status: BookingStatusSchema.parse(record.status),
    payment_status: PaymentStatusSchema.parse(record.payment_status),
    payment_provider: asNullableString(record.payment_provider),
    payment_order_id: asNullableString(record.payment_order_id),
    payment_gateway_status: asNullableString(record.payment_gateway_status),
    payment_authorization_code: asNullableString(record.payment_authorization_code),
    payment_reference: asNullableString(record.payment_reference),
    next_action: asString(record.next_action) || undefined,
    next_action_label: asString(record.next_action_label) || undefined,
    traveler_timeline: record.traveler_timeline == null ? undefined : asArray(record.traveler_timeline).map(timelineItem),
    start_date: asString(record.start_date),
    end_date: asNullableString(record.end_date),
    guests_count: asInt(record.guests_count, 1),
    total_price: asNumber(record.total_price),
    confirmed_at: asNullableString(record.confirmed_at),
    rejected_at: asNullableString(record.rejected_at),
    cancelled_at: asNullableString(record.cancelled_at),
    paid_at: asNullableString(record.paid_at),
    refunded_at: asNullableString(record.refunded_at),
    meta: objectOrNull(record.meta),
  };
});

export const CmiCheckoutPayloadSchema = createParser((input) => {
  const record = asRecord(input);

  return {
    ...record,
    gateway_url: asString(record.gateway_url),
    method: 'POST',
    fields: asRecord(record.fields) as Record<string, string | number>,
    booking: BookingSchema.parse(record.booking),
  };
});

export const CmiPaymentStatusSchema = createParser((input) => {
  const record = asRecord(input);
  const payment = asRecord(record.payment);

  return {
    ...record,
    booking: BookingSchema.parse(record.booking),
    payment: {
      ...payment,
      provider: asString(payment.provider),
      order_id: asNullableString(payment.order_id),
      status: PaymentStatusSchema.parse(payment.status),
      gateway_status: asNullableString(payment.gateway_status),
      reference: asNullableString(payment.reference),
      authorization_code: asNullableString(payment.authorization_code),
      latest_event_status: asNullableString(payment.latest_event_status),
      latest_event_type: asNullableString(payment.latest_event_type),
      latest_event_received_at: asNullableString(payment.latest_event_received_at),
      paid_at: asNullableString(payment.paid_at),
      refunded_at: asNullableString(payment.refunded_at),
    },
  };
});

export const PaymentEventSchema = createParser((input) => {
  const record = asRecord(input);

  return {
    ...record,
    id: asString(record.id),
    provider: asString(record.provider),
    event_id: asString(record.event_id),
    booking_id: asNullableString(record.booking_id),
    booking: record.booking == null ? record.booking as null | undefined : BookingSchema.parse(record.booking),
    event_type: asString(record.event_type),
    status: asString(record.status),
    payload: asRecord(record.payload),
    received_at: asNullableString(record.received_at),
    processed_at: asNullableString(record.processed_at),
    created_at: asString(record.created_at) || undefined,
    updated_at: asString(record.updated_at) || undefined,
  };
});

export const PaymentEventSummarySchema = createParser((input) => {
  const record = asRecord(input);

  return {
    ...record,
    total: asInt(record.total),
    received: asInt(record.received),
    processed: asInt(record.processed),
    ignored: asInt(record.ignored),
    failed: asInt(record.failed),
  };
});

export const BookingAvailabilityQuoteSchema = createParser((input) => {
  const record = asRecord(input);
  const pricing = asRecord(record.pricing);
  const capacity = asRecord(record.capacity);

  return {
    ...record,
    available: asBoolean(record.available),
    reason: asNullableString(record.reason) ?? null,
    bookable_id: asString(record.bookable_id),
    bookable_type: asString(record.bookable_type),
    start_date: asString(record.start_date),
    end_date: asNullableString(record.end_date),
    guests_count: asInt(record.guests_count, 1),
    total_price: asNumber(record.total_price),
    pricing: {
      ...pricing,
      unit_price: asNumber(pricing.unit_price),
      guests_count: asInt(pricing.guests_count, 1),
      nights: asInt(pricing.nights, 1),
      pricing_model: asString(pricing.pricing_model, 'per_guest'),
    },
    capacity: {
      ...capacity,
      capacity: capacity.capacity == null ? null : asNumber(capacity.capacity),
      reserved_guests: asInt(capacity.reserved_guests),
      remaining_guests: capacity.remaining_guests == null ? null : asNumber(capacity.remaining_guests),
      requested_guests: asInt(capacity.requested_guests, 1),
      model: asString(capacity.model, 'open_request'),
    },
  };
});

export const FavoriteSchema = createParser((input) => {
  const record = asRecord(input);

  return {
    ...record,
    id: asString(record.id),
    user_id: asString(record.user_id) || undefined,
    favorable_id: asString(record.favorable_id),
    favorable_type: asString(record.favorable_type),
    favorable: objectOrNull(record.favorable),
    created_at: asString(record.created_at) || undefined,
  };
});

export const AuditLogSchema = createParser((input) => {
  const record = asRecord(input);
  const moderator = asRecord(record.moderator);
  const target = asRecord(record.target);

  return {
    ...record,
    id: asInt(record.id),
    action_type: asString(record.action_type),
    status: asString(record.status),
    moderator: record.moderator == null ? undefined : {
      ...moderator,
      id: asString(moderator.id),
      name: asString(moderator.name),
      email: asString(moderator.email),
    },
    target: {
      ...target,
      type: asString(target.type),
      id: asString(target.id),
    },
    notes: asNullableString(record.notes),
    ip_address: asNullableString(record.ip_address),
    user_agent: asNullableString(record.user_agent),
    created_at: asString(record.created_at) || undefined,
    updated_at: asString(record.updated_at) || undefined,
  };
});

export const ContactMessageSchema = createParser((input) => {
  const record = asRecord(input);

  return {
    ...record,
    id: asInt(record.id),
    user_id: asNullableString(record.user_id),
    user: record.user == null ? record.user as null | undefined : UserSchema.parse(record.user),
    name: asString(record.name),
    email: asString(record.email),
    subject: asString(record.subject),
    message: asString(record.message),
    category: asString(record.category),
    status: asString(record.status),
    priority: asString(record.priority),
    resolved_at: asNullableString(record.resolved_at),
    created_at: asString(record.created_at) || undefined,
    updated_at: asString(record.updated_at) || undefined,
  };
});

export const AdminBookingSummarySchema = createParser((input) => {
  const record = asRecord(input);

  return {
    ...record,
    total_bookings: asInt(record.total_bookings),
    pending_count: asInt(record.pending_count),
    confirmed_count: asInt(record.confirmed_count),
    unpaid_count: asInt(record.unpaid_count),
    paid_count: asInt(record.paid_count),
    refunded_count: asInt(record.refunded_count),
    gross_paid: asNumber(record.gross_paid),
    outstanding_confirmed: asNumber(record.outstanding_confirmed),
    refunded_total: asNumber(record.refunded_total),
  };
});

export const AdminStatsSchema = createParser((input) => {
  const record = asRecord(input);

  return {
    ...record,
    users_count: asInt(record.users_count),
    travelers_count: asInt(record.travelers_count),
    professionals_count: asInt(record.professionals_count),
    professional_verifications_pending: asInt(record.professional_verifications_pending),
    bookings_count: asInt(record.bookings_count),
    bookings_confirmed: asInt(record.bookings_confirmed),
    bookings_pending: asInt(record.bookings_pending),
    reviews_count: asInt(record.reviews_count),
    destinations_count: asInt(record.destinations_count),
    hotels_count: asInt(record.hotels_count),
    tours_count: asInt(record.tours_count),
    restaurants_count: asInt(record.restaurants_count),
    blogs_count: asInt(record.blogs_count),
    revenue_total: asNumber(record.revenue_total),
  };
});

export const PlatformHealthCheckSchema = createParser((input) => {
  const record = asRecord(input);

  return {
    ...record,
    status: asString(record.status),
    latency_ms: record.latency_ms == null ? undefined : asNumber(record.latency_ms),
    message: asString(record.message) || undefined,
  };
});

export const CmiConfigurationCheckSchema = createParser((input) => {
  const record = asRecord(input);

  return {
    ...record,
    key: asString(record.key),
    severity: asString(record.severity),
    message: asString(record.message),
  };
});

export const CmiConfigurationSchema = createParser((input) => {
  const record = asRecord(input);
  const publicConfig = asRecord(record.public_config);

  return {
    ...record,
    environment: asString(record.environment),
    certification_enabled: asBoolean(record.certification_enabled),
    virtual_account_enabled: asBoolean(record.virtual_account_enabled),
    ready_for_checkout: asBoolean(record.ready_for_checkout),
    ready_for_production: asBoolean(record.ready_for_production),
    blocking_count: asInt(record.blocking_count),
    checks: CmiConfigurationCheckSchema.array().parse(record.checks),
    public_config: {
      ...publicConfig,
      gateway_url: asNullableString(publicConfig.gateway_url),
      ok_url: asNullableString(publicConfig.ok_url),
      fail_url: asNullableString(publicConfig.fail_url),
      callback_url: asNullableString(publicConfig.callback_url),
      currency: asNullableString(publicConfig.currency),
      store_type: asNullableString(publicConfig.store_type),
      transaction_type: asNullableString(publicConfig.transaction_type),
      lang: asNullableString(publicConfig.lang),
      production_gateway_host: asNullableString(publicConfig.production_gateway_host),
      virtual_account: asNullableString(publicConfig.virtual_account),
    },
  };
});

export const CmiCertificationReplaySchema = createParser((input) => {
  const record = asRecord(input);
  const gatewayResult = asRecord(record.gateway_result);
  const event = asRecord(record.event);

  return {
    ...record,
    message: asString(record.message),
    environment: asString(record.environment),
    scenario: asString(record.scenario),
    gateway_result: {
      ...gatewayResult,
      status_code: asInt(gatewayResult.status_code),
      body: asString(gatewayResult.body),
    },
    payload: asRecord(record.payload) as Record<string, string | number>,
    booking: BookingSchema.parse(record.booking),
    event: record.event == null ? null : {
      ...event,
      event_id: asString(event.event_id),
      status: asString(event.status),
      event_type: asString(event.event_type),
      processed_at: asNullableString(event.processed_at),
    },
  };
});

export const CurrencyRatesSchema = createParser((input) => {
  const record = asRecord(input);
  const rawRates = asRecord(record.rates);

  return {
    ...record,
    base: asString(record.base, 'MAD'),
    supported: stringArray(record.supported),
    rates: Object.fromEntries(
      Object.entries(rawRates).map(([currency, rate]) => [currency, asNumber(rate)])
    ),
    source: asString(record.source, 'fallback'),
    fetched_at: asNullableString(record.fetched_at),
    source_timestamp: asNullableString(record.source_timestamp),
    checkout_currency: asString(record.checkout_currency, 'MAD'),
  };
});

export const PlatformHealthSchema = createParser((input) => {
  const record = asRecord(input);
  const platform = asRecord(record.platform);
  const operations = asRecord(record.operations);
  const payments = asRecord(record.payments);
  const cmi = asRecord(payments.cmi);
  const checks = Object.fromEntries(
    Object.entries(asRecord(record.checks)).map(([key, value]) => [key, PlatformHealthCheckSchema.parse(value)])
  );

  return {
    ...record,
    status: asString(record.status),
    service: asString(record.service),
    environment: asString(record.environment) || undefined,
    checked_at: asString(record.checked_at),
    request_id: asString(record.request_id) || undefined,
    checks,
    platform: record.platform == null ? undefined : {
      ...platform,
      load: asNumber(platform.load),
      memory: asString(platform.memory),
      storage: asString(platform.storage),
    },
    operations: record.operations == null ? undefined : {
      ...operations,
      pending_bookings: asInt(operations.pending_bookings),
      confirmed_unpaid_bookings: asInt(operations.confirmed_unpaid_bookings),
      paid_bookings: asInt(operations.paid_bookings),
      refunded_bookings: asInt(operations.refunded_bookings),
      pending_partner_verifications: asInt(operations.pending_partner_verifications),
      open_support_messages: asInt(operations.open_support_messages),
      audit_events_24h: asInt(operations.audit_events_24h),
    },
    payments: record.payments == null ? undefined : {
      ...payments,
      cmi: payments.cmi == null ? undefined : {
        ...cmi,
        environment: asString(cmi.environment),
        ready_for_checkout: asBoolean(cmi.ready_for_checkout),
        ready_for_production: asBoolean(cmi.ready_for_production),
        blocking_count: asInt(cmi.blocking_count),
      },
    },
  };
});

export const SearchResponseSchema = createParser((input) => {
  const record = asRecord(input);
  const results = asRecord(record.results);

  return {
    ...record,
    query: asString(record.query),
    limit: asInt(record.limit, 1),
    results: {
      ...results,
      destinations: results.destinations == null ? undefined : DestinationSchema.array().parse(results.destinations),
      hotels: results.hotels == null ? undefined : HotelSchema.array().parse(results.hotels),
      restaurants: results.restaurants == null ? undefined : RestaurantSchema.array().parse(results.restaurants),
      tours: results.tours == null ? undefined : TourSchema.array().parse(results.tours),
      activities: results.activities == null ? undefined : ActivitySchema.array().parse(results.activities),
    },
  };
});

export const DiscoveryResponseSchema = createParser((input) => {
  const record = asRecord(input);
  const results = asRecord(record.results);
  const bounds = asRecord(record.bounds);
  const center = asRecord(record.center);
  const viewport = asRecord(record.viewport);
  const meta = asRecord(record.meta);

  return {
    ...record,
    query: asString(record.query),
    engine: asString(record.engine, 'database'),
    bounds: record.bounds == null ? record.bounds as null | undefined : {
      west: asNumber(bounds.west),
      south: asNumber(bounds.south),
      east: asNumber(bounds.east),
      north: asNumber(bounds.north),
    },
    center: record.center == null ? record.center as null | undefined : {
      latitude: asNumber(center.latitude),
      longitude: asNumber(center.longitude),
    },
    per_type: asInt(record.per_type, 24),
    sort: asString(record.sort, 'recommended'),
    filters: asRecord(record.filters),
    summary: asRecord(record.summary) as Record<string, number>,
    facets: asRecord(record.facets) as Record<string, Record<string, number>>,
    clusters: Array.isArray(record.clusters) ? record.clusters : [],
    viewport: record.viewport == null ? undefined : {
      ...viewport,
      area_km2: viewport.area_km2 == null ? null : asNumber(viewport.area_km2),
      density_per_km2: viewport.density_per_km2 == null ? null : asNumber(viewport.density_per_km2),
      diagonal_km: viewport.diagonal_km == null ? null : asNumber(viewport.diagonal_km),
      cluster_count: asInt(viewport.cluster_count, 0),
      result_count: asInt(viewport.result_count, 0),
    },
    meta: record.meta == null ? undefined : {
      ...meta,
      result_count: asInt(meta.result_count, 0),
      cluster_count: asInt(meta.cluster_count, 0),
      took_ms: asInt(meta.took_ms, 0),
      generated_at: asString(meta.generated_at),
    },
    results: {
      ...results,
      destinations: results.destinations == null ? undefined : DestinationSchema.array().parse(results.destinations),
      hotels: results.hotels == null ? undefined : HotelSchema.array().parse(results.hotels),
      tours: results.tours == null ? undefined : TourSchema.array().parse(results.tours),
    },
  };
});

export const PaginatedSchema = <T>(itemSchema: Parser<T>) => createParser((input) => {
  const record = asRecord(input);

  const links = asRecord(record.links);
  const meta = asRecord(record.meta);
  const nullableInt = (value: unknown) => value == null ? value as null | undefined : asInt(value);

  return {
    ...record,
    data: itemSchema.array().parse(record.data),
    links: {
      ...links,
      first: asNullableString(links.first),
      last: asNullableString(links.last),
      prev: asNullableString(links.prev),
      next: asNullableString(links.next),
    },
    meta: {
      ...meta,
      current_page: nullableInt(meta.current_page),
      from: nullableInt(meta.from),
      last_page: nullableInt(meta.last_page),
      path: asNullableString(meta.path),
      per_page: nullableInt(meta.per_page),
      to: nullableInt(meta.to),
      total: nullableInt(meta.total),
    },
  };
});

export const AuthResponseSchema = createParser((input) => {
  const record = asRecord(input);
  const token = asString(record.token);

  if (!token) {
    throw new Error('Authentication response is missing a token.');
  }

  return {
    ...record,
    user: UserSchema.parse(record.user),
    token,
  };
});
