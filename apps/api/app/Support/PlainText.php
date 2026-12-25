<?php

namespace App\Support;

/** Turns the content of an email component into the wording of its plain-text version. */
final class PlainText
{
    /** Tags are removed before entities are decoded, so a name like "<b>" that was escaped stays as typed. */
    public static function from(mixed $html): string
    {
        $text = preg_replace('/\s+/u', ' ', (string) $html);
        $text = preg_replace('~<br\s*/?>\s*~i', "\n", $text);
        // "Stop reminders: https://…", but only the words for phone numbers and addresses.
        $text = preg_replace('~<a [^>]*href="(https?:[^"]*)"[^>]*>(.*?)</a>~i', '$2: $1', $text);

        return trim(html_entity_decode(strip_tags($text), ENT_QUOTES | ENT_HTML5, 'UTF-8'));
    }

    /** One blank line between parts, none at the ends. */
    public static function tidy(string $text): string
    {
        return trim(preg_replace(['/[ \t]+$/m', '/\n{3,}/'], ['', "\n\n"], $text));
    }
}
