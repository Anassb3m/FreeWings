<x-mail::message>
# {{ __('mail.booking_status.heading', ['status' => strtolower($statusLabel)]) }}

{{ __('mail.hello', ['name' => $user->name]) }}

{{ $statusMessage }}

<x-mail::panel>
**{{ __('mail.labels.experience') }}** {{ $experienceName }}  
**{{ __('mail.labels.start_date') }}** {{ $startDate }}  
**{{ __('mail.labels.guests') }}** {{ $booking->guests_count }}  
**{{ __('mail.labels.total') }}** {{ number_format((float) $booking->total_price, 2) }} MAD  
**{{ __('mail.labels.booking_status') }}** {{ $statusLabel }}  
**{{ __('mail.labels.payment_status') }}** {{ $paymentStatusLabel }}
</x-mail::panel>

@if($booking->status === \App\Models\Booking::STATUS_CONFIRMED && $booking->payment_status === \App\Models\Booking::PAYMENT_UNPAID)
{{ __('mail.booking_status.confirmed_unpaid_note') }}
@elseif($booking->status === \App\Models\Booking::STATUS_CANCELLED)
{{ __('mail.booking_status.cancelled_note') }}
@else
{{ __('mail.booking_status.default_note') }}
@endif

<x-mail::button :url="config('app.frontend_url') . '/user'">
{{ __('mail.view_booking') }}
</x-mail::button>

{{ __('mail.thanks') }}<br>
{{ __('mail.team') }}
</x-mail::message>
