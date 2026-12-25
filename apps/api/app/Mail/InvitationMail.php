<?php

namespace App\Mail;

use App\Models\GarageSettings;
use App\Models\Invitation;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class InvitationMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public Invitation $invitation,
        public string $plainToken,
        public string $acceptUrl,
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(subject: 'You are invited to Mechfolio');
    }

    public function content(): Content
    {
        return new Content(
            view: 'mail.invitation',
            text: 'mail.invitation-text',
            with: [
                'name' => $this->invitation->name,
                'garageName' => GarageSettings::current()->garage_name,
                'acceptUrl' => $this->acceptUrl,
                'expiresAt' => $this->invitation->expires_at
                    ->timezone(config('mechfolio.garage_timezone', 'Europe/Malta'))
                    ->format('d/m/Y H:i'),
            ],
        );
    }
}
