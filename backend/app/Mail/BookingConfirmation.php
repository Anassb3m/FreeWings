<?php

namespace App\Mail;

use App\Models\Booking;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class BookingConfirmation extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(public Booking $booking) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: __('mail.booking_confirmation.subject', ['id' => $this->booking->id])
        );
    }

    public function content(): Content
    {
        $booking = $this->booking->loadMissing(['bookable', 'user']);

        return new Content(
            markdown: 'emails.booking-confirmation',
            with: [
                'booking' => $booking,
                'user' => $booking->user,
                'experienceName' => $booking->bookable?->title
                    ?? $booking->bookable?->name
                    ?? __('mail.fallback_experience'),
                'startDate' => $booking->start_date?->format('F j, Y'),
                'bookingStatusLabel' => __("mail.statuses.{$booking->status}"),
                'paymentStatusLabel' => __("mail.statuses.{$booking->payment_status}"),
            ]
        );
    }
}
