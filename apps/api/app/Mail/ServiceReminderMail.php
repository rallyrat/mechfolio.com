<?php

namespace App\Mail;

use App\Models\ReminderDelivery;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class ServiceReminderMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(public ReminderDelivery $delivery) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'Service reminder',
        );
    }

    public function content(): Content
    {
        return new Content(
            text: 'mail.service-reminder',
            with: [
                'delivery' => $this->delivery,
            ],
        );
    }
}
