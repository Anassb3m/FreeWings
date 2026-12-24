import { useQuery } from '@tanstack/react-query';
import apiService from '../services/api';
import type { BookingAvailabilityQuote } from '../types';

interface BookingAvailabilityOptions {
  bookableId?: string;
  bookableType?: string;
  startDate?: string;
  endDate?: string | null;
  guestsCount?: number;
  enabled?: boolean;
}

const hasValidRange = (startDate?: string, endDate?: string | null) => {
  if (!startDate || !endDate) return Boolean(startDate);

  return new Date(endDate) > new Date(startDate);
};

export function useBookingAvailability({
  bookableId,
  bookableType,
  startDate,
  endDate,
  guestsCount,
  enabled = true,
}: BookingAvailabilityOptions) {
  const canQuote = Boolean(
    enabled &&
      bookableId &&
      bookableType &&
      startDate &&
      guestsCount &&
      guestsCount > 0 &&
      hasValidRange(startDate, endDate)
  );

  return useQuery<BookingAvailabilityQuote>({
    queryKey: ['bookingAvailability', bookableType, bookableId, startDate, endDate ?? null, guestsCount],
    queryFn: () =>
      apiService.getBookingAvailability({
        bookable_id: bookableId!,
        bookable_type: bookableType!,
        start_date: startDate!,
        end_date: endDate,
        guests_count: guestsCount!,
      }),
    enabled: canQuote,
    retry: false,
    staleTime: 15_000,
  });
}
