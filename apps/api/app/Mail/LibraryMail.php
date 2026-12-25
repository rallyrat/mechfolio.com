<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Mail\Mailables\Headers;
use InvalidArgumentException;

/** Any email from the library: Mail::to($user)->send(new LibraryMail(LibraryEmail::Welcome, [...])). */
class LibraryMail extends Mailable
{
    use Queueable;

    /** @param  array<string, mixed>  $values  The values the view uses. Marketing also needs "unsubscribeUrl". */
    public function __construct(public LibraryEmail $libraryEmail, public array $values)
    {
        if ($libraryEmail->isMarketing() && blank($values['unsubscribeUrl'] ?? null)) {
            throw new InvalidArgumentException('A marketing email needs an unsubscribe link.');
        }
    }

    public function envelope(): Envelope
    {
        return new Envelope(subject: $this->libraryEmail->subject($this->values));
    }

    public function headers(): Headers
    {
        return new Headers(text: $this->libraryEmail->isMarketing() ? [
            'List-Unsubscribe' => '<'.$this->values['unsubscribeUrl'].'>',
            'List-Unsubscribe-Post' => 'List-Unsubscribe=One-Click',
        ] : []);
    }

    public function content(): Content
    {
        $view = "mail.library.{$this->libraryEmail->value}";

        return new Content(view: $view, text: 'mail.text', with: ['template' => $view] + $this->values);
    }
}
