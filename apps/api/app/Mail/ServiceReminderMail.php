<?php

namespace App\Mail;

use App\Http\Controllers\Api\ServiceEmailOptOutController;
use App\Models\GarageSettings;
use App\Models\ReminderDelivery;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Address;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Mail\Mailables\Headers;
use Illuminate\Queue\SerializesModels;
use Symfony\Component\Mime\Address as SymfonyAddress;
use Symfony\Component\Mime\Email;

class ServiceReminderMail extends Mailable
{
    use Queueable, SerializesModels;

    public GarageSettings $garage;

    public function __construct(
        public ReminderDelivery $delivery,
        ?GarageSettings $garage = null,
        /** The garage's own copy. It has no opt-out link: that belongs to the client. */
        public bool $isCopy = false,
    ) {
        $this->garage = $garage ?? GarageSettings::current();
    }

    public function envelope(): Envelope
    {
        $plate = $this->delivery->vehicle->plate_display;
        $verb = $this->isPast() ? 'service was due' : 'service due';

        return new Envelope(
            // Clients know the garage, not Mechfolio.
            from: new Address((string) config('mail.from.address'), $this->garage->garage_name),
            subject: ($this->isCopy ? 'Copy: ' : '')."{$plate}: {$verb} {$this->dueOn()}",
            // Replaces the default reply address. The envelope's own `replyTo` would be added next to it.
            using: filled($this->garage->email)
                ? fn (Email $message) => $message->replyTo(new SymfonyAddress($this->garage->email, (string) $this->garage->garage_name))
                : [],
        );
    }

    public function headers(): Headers
    {
        return new Headers(text: $this->isCopy ? [] : [
            'List-Unsubscribe' => '<'.$this->stopUrl().'>',
            'List-Unsubscribe-Post' => 'List-Unsubscribe=One-Click',
        ]);
    }

    public function content(): Content
    {
        $vehicle = $this->delivery->vehicle;
        $client = $this->delivery->client;

        return new Content(
            view: 'mail.service-reminder',
            text: 'mail.text',
            with: [
                'template' => 'mail.service-reminder',
                'firstName' => $client->first_name,
                'car' => trim($vehicle->make.' '.$vehicle->model),
                'plate' => $vehicle->plate_display,
                'dueOn' => $this->dueOn(),
                'isPast' => $this->isPast(),
                'phoneLink' => filled($this->garage->phone) ? 'tel:'.preg_replace('/[^\d+]/', '', $this->garage->phone) : null,
                'stopUrl' => $this->isCopy ? null : $this->stopUrl(),
                'copyOf' => $this->isCopy ? $client->fullName().' ('.$client->email.')' : null,
            ],
        );
    }

    private function dueOn(): string
    {
        return $this->delivery->due_on->format('d/m/Y');
    }

    private function isPast(): bool
    {
        return $this->delivery->due_on->toDateString() < now((string) config('mechfolio.garage_timezone', 'Europe/Malta'))->toDateString();
    }

    private function stopUrl(): string
    {
        return ServiceEmailOptOutController::linkFor($this->delivery->client);
    }
}
