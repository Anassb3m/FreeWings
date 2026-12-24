<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class ListingStatusUpdated extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public string $listingType,
        public string $listingName,
        public string $newStatus,
    ) {}

    public function envelope(): Envelope
    {
        $action = $this->newStatus === 'active' || $this->newStatus === 'published'
            ? __('mail.listing.approved')
            : __('mail.listing.rejected');

        return new Envelope(
            subject: __('mail.listing.subject', [
                'type' => $this->listingType,
                'action' => $action,
            ]),
        );
    }

    public function content(): Content
    {
        return new Content(
            markdown: 'emails.listing-status-updated',
        );
    }
}
