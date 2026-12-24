<x-mail::message>
# {{ __('mail.booking_confirmation.heading') }}

{{ __('mail.hello', ['name' => $user->name]) }}

{!! __('mail.booking_confirmation.intro', ['experience' => $experienceName]) !!}

<x-mail::panel>
**{{ __('mail.labels.start_date') }}** {{ $startDate }}  
**{{ __('mail.labels.guests') }}** {{ $booking->guests_count }}  
**{{ __('mail.labels.total') }}** {{ number_format((float) $booking->total_price, 2) }} MAD  
**{{ __('mail.labels.booking_status') }}** {{ $bookingStatusLabel }}
**{{ __('mail.labels.payment_status') }}** {{ $paymentStatusLabel }}
</x-mail::panel>

{{ __('mail.booking_confirmation.next_title') }}

- {{ __('mail.booking_confirmation.next_availability') }}
- {{ __('mail.booking_confirmation.next_payment') }}
- {{ __('mail.booking_confirmation.next_ledger') }}

<x-mail::button :url="config('app.frontend_url') . '/user'">
{{ __('mail.view_booking') }}
</x-mail::button>

{{ __('mail.thanks') }}<br>
{{ __('mail.team') }}
</x-mail::message>
