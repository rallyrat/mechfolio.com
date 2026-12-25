<?php

namespace App\Mail;

/**
 * Colours for emails, from DESIGN.md. Light values are written inline, because many mail apps ignore
 * stylesheets. Dark values go in a <style> block for the apps that support one, by class name.
 */
final class Theme
{
    /** The header and the garage's sign-in panel. The same in both themes, so the logo is always readable. */
    public const GRAPHITE = '#17191C';

    public const FONT = "'Hanken Grotesk',-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";

    /** Registration plates only. */
    public const PLATE_FONT = "'Barlow Semi Condensed','Arial Narrow',Arial,sans-serif";

    public const PAGE = '#F4F5F6';

    public const SURFACE = '#FFFFFF';

    public const FILL = '#F4F5F6';

    public const TEXT = '#15171A';

    public const MUTED = '#525861';

    public const BORDER = '#DEE1E5';

    public const ACCENT = '#C93F0B';

    public const ON_ACCENT = '#FFFFFF';

    public const LINK = '#B53708';

    /** Class, property and colour in dark mode. */
    private const DARK = [
        ['page', 'background-color', '#0F1113'],
        ['sheet', 'background-color', '#17191C'],
        ['sheet', 'border-color', '#2A2E33'],
        ['head', 'border-color', '#2A2E33'],
        ['fill', 'background-color', '#22262A'],
        ['text', 'color', '#F2F3F4'],
        ['muted', 'color', '#AAB0B8'],
        ['rule', 'border-color', '#2A2E33'],
        ['btn', 'background-color', '#FF6B2C'],
        ['btn-label', 'color', '#1C0A02'],
        ['link', 'color', '#FF8F5E'],
        ['plate', 'background-color', '#E9EBED'],
        ['plate', 'border-color', '#E9EBED'],
    ];

    /** Rules for Apple Mail and others that follow the device. */
    public static function darkRules(): string
    {
        return self::rules(fn () => '');
    }

    /** The same for Outlook on the web and phones, which mark what they changed with an attribute. */
    public static function outlookDarkRules(): string
    {
        return self::rules(fn (string $property) => $property === 'color' ? '[data-ogsc] ' : '[data-ogsb] ');
    }

    private static function rules(\Closure $prefix): string
    {
        return implode("\n", array_map(
            fn (array $r) => "{$prefix($r[1])}.m-{$r[0]} { {$r[1]}: {$r[2]} !important; }",
            self::DARK,
        ));
    }

    /** Pictures and fonts are part of the web app. A new design goes in a new folder: old emails keep theirs. */
    public static function asset(string $file): string
    {
        return self::site().'/email/v1/'.$file;
    }

    public static function site(): string
    {
        return rtrim((string) config('app.frontend_url', config('app.url')), '/');
    }
}
