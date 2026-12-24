<?php

namespace App\Notifications;

use App\Models\ContactMessage;
use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class NewContactMessage extends Notification
{
    use Queueable;

    public function __construct(public ContactMessage $message) {}

    public function via($notifiable)
    {
        return ['mail'];
    }

    public function toMail($notifiable)
    {
        return (new MailMessage)
            ->subject(__('mail.contact.subject', ['subject' => $this->message->subject]))
            ->line(__('mail.contact.from', ['name' => $this->message->name, 'email' => $this->message->email]))
            ->line(__('mail.contact.category', ['category' => $this->message->category]))
            ->line(__('mail.contact.message'))
            ->line($this->message->message);
    }
}
