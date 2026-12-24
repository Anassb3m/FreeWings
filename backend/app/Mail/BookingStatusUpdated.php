<?php

namespace App\Mail;

use App\Models\Booking;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class BookingStatusUpdated extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(public Booking $booking) {}

    public function envelope(): Envelope
    {
        $status = __("mail.statuses.{$this->booking->status}");

        return new Envelope(
            subject: __('mail.booking_status.subject', ['id' => $this->booking->id, 'status' => $status])
        );
    }

    public function content(): Content
    {
        $booking = $this->booking->loadMissing(['bookable', 'user']);

        return new Content(
            markdown: 'emails.booking-status-updated',
            with: [
                'booking' => $booking,
                'user' => $booking->user,
                'experienceName' => $booking->bookable?->title
                    ?? $booking->bookable?->name
                    ?? __('mail.fallback_experience'),
                'startDate' => $booking->start_date?->format('F j, Y'),
                'statusLabel' => __("mail.statuses.{$booking->status}"),
                'paymentStatusLabel' => __("mail.statuses.{$booking->payment_status}"),
                'statusMessage' => $this->statusMessage($booking),
            ]
        );
    }

    private function statusMessage(Booking $booking): string
    {
        return match ($booking->status) {
            Booking::STATUS_CONFIRMED => __('mail.booking_status.confirmed'),
            Booking::STATUS_REJECTED => __('mail.booking_status.rejected'),
            Booking::STATUS_CANCELLED => __('mail.booking_status.cancelled'),
            Booking::STATUS_COMPLETED => __('mail.booking_status.completed'),
            default => __('mail.booking_status.changed'),
        };
    }
}
