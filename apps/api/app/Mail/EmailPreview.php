<?php

namespace App\Mail;

use Illuminate\Mail\Mailable;
use Illuminate\Notifications\Messages\MailMessage;

/** What a mail app would receive, without sending it. */
final readonly class EmailPreview
{
    private function __construct(public string $from, public string $subject, public string $html, public string $text) {}

    public static function of(Mailable|MailMessage $mail): self
    {
        [$views, $data] = $mail instanceof MailMessage
            ? [$mail->view, $mail->data()]
            : [[$mail->content()->view, $mail->content()->text], $mail->content()->with + $mail->buildViewData()];

        return new self(
            from: $mail instanceof Mailable ? ($mail->envelope()->from->name ?? config('mail.from.name')) : config('mail.from.name'),
            subject: $mail instanceof MailMessage ? $mail->subject : $mail->envelope()->subject,
            html: trim(view($views[0], $data)->render()),
            text: trim(view($views[1], $data)->render()),
        );
    }

    /** The line that inboxes show after the subject. */
    public function preheader(): string
    {
        preg_match('~<div data-preheader[^>]*>(.*?)</div>~s', $this->html, $match);

        return html_entity_decode($match[1] ?? '', ENT_QUOTES | ENT_HTML5);
    }
}
