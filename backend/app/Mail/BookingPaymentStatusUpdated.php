<?php

namespace App\Mail;

use App\Models\Booking;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class BookingPaymentStatusUpdated extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(public Booking $booking) {}

    public function envelope(): Envelope
    {
        $status = __("mail.statuses.{$this->booking->payment_status}");

        return new Envelope(
            subject: __('mail.booking_payment.subject', ['id' => $this->booking->id, 'status' => $status])
        );
    }

    public function content(): Content
    {
        $booking = $this->booking->loadMissing(['bookable', 'user']);

        return new Content(
            markdown: 'emails.booking-payment-status-updated',
            with: [
                'booking' => $booking,
                'user' => $booking->user,
                'experienceName' => $booking->bookable?->title
                    ?? $booking->bookable?->name
                    ?? __('mail.fallback_experience'),
                'bookingStatusLabel' => __("mail.statuses.{$booking->status}"),
                'paymentStatusLabel' => __("mail.statuses.{$booking->payment_status}"),
                'paymentMessage' => $this->paymentMessage($booking),
            ]
        );
    }

    private function paymentMessage(Booking $booking): string
    {
        return match ($booking->payment_status) {
            Booking::PAYMENT_PAID => __('mail.booking_payment.paid'),
            Booking::PAYMENT_REFUNDED => __('mail.booking_payment.refunded'),
            default => __('mail.booking_payment.changed'),
        };
    }
}
