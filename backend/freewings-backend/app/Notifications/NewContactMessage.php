<?php

namespace App\Notifications;

use App\Models\ContactMessage;
use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Notification;
use Illuminate\Notifications\Messages\MailMessage;

class NewContactMessage extends Notification
{
    use Queueable;

    public function __construct(public ContactMessage $message)
    {
    }

    public function via($notifiable)
    {
        return ['mail'];
    }

    public function toMail($notifiable)
    {
        return (new MailMessage)
            ->subject("New Contact Message: {$this->message->subject}")
            ->line("From: {$this->message->name} ({$this->message->email})")
            ->line("Category: {$this->message->category}")
            ->line("Message:")
            ->line($this->message->message);
    }
}
