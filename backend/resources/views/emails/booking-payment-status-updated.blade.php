<x-mail::message>
# {{ __('mail.booking_payment.heading', ['status' => strtolower($paymentStatusLabel)]) }}

{{ __('mail.hello', ['name' => $user->name]) }}

{{ $paymentMessage }}

<x-mail::panel>
**{{ __('mail.labels.experience') }}** {{ $experienceName }}  
**{{ __('mail.labels.total') }}** {{ number_format((float) $booking->total_price, 2) }} MAD  
**{{ __('mail.labels.booking_status') }}** {{ $bookingStatusLabel }}  
**{{ __('mail.labels.payment_status') }}** {{ $paymentStatusLabel }}
@if($booking->payment_reference)
**{{ __('mail.labels.payment_reference') }}** {{ $booking->payment_reference }}
@endif
@if($booking->payment_authorization_code)
**{{ __('mail.labels.authorization_code') }}** {{ $booking->payment_authorization_code }}
@endif
</x-mail::panel>

@if($booking->payment_status === \App\Models\Booking::PAYMENT_PAID)
{{ __('mail.booking_payment.paid_note') }}
@elseif($booking->payment_status === \App\Models\Booking::PAYMENT_REFUNDED)
{{ __('mail.booking_payment.refunded_note') }}
@else
{{ __('mail.booking_payment.unpaid_note') }}
@endif

<x-mail::button :url="config('app.frontend_url') . '/user'">
{{ __('mail.view_booking') }}
</x-mail::button>

{{ __('mail.thanks') }}<br>
{{ __('mail.team') }}
</x-mail::message>
