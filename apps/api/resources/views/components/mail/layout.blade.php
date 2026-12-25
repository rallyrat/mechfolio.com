{{--
  The frame of every email. Content goes in the slot, the reason for the email in the "footer" slot.
  - sender: a garage's name, for emails that clients get. Without it, the email is from Mechfolio.
  - hero: the tall header, for a first meeting or real news. Everything else uses the low one.
  - format: "html" or "text". The parts inside follow it, so one file makes both versions.
--}}
@use('App\Mail\Theme')
@use('App\Support\PlainText')
@props(['heading', 'preheader' => '', 'sender' => null, 'hero' => false, 'format' => 'html'])
@if ($format === 'text')
{!! PlainText::tidy($heading."\n\n".$slot."\n\n".(isset($footer) ? PlainText::from($footer) : '')."\n\n".($sender ? '' : Theme::site())) !!}
@else
<!DOCTYPE html>
<html lang="en" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="x-apple-disable-message-reformatting">
<meta name="format-detection" content="telephone=no, date=no, address=no, email=no, url=no">
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<title>{{ $heading }}</title>
<!--[if mso]>
<noscript><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml></noscript>
<style>table { border-collapse: collapse; } td, p, a, h1 { font-family: 'Segoe UI', Arial, sans-serif !important; }</style>
<![endif]-->
<!--[if !mso]><!-->
<style>
@foreach (['Hanken Grotesk' => ['hanken' => [400, 600, 700]], 'Barlow Semi Condensed' => ['barlow' => [600]]] as $family => $files)
@foreach ($files as $file => $weights)
@foreach ($weights as $weight)
@@font-face { font-family: '{{ $family }}'; font-weight: {{ $weight }}; src: url('{{ Theme::site() }}/assets/fonts/v1/{{ $file }}-{{ $weight }}-latin.woff2') format('woff2'); }
@@font-face { font-family: '{{ $family }}'; font-weight: {{ $weight }}; src: url('{{ Theme::site() }}/assets/fonts/v1/{{ $file }}-{{ $weight }}-ext.woff2') format('woff2'); unicode-range: U+0100-0130, U+0132-0151, U+0154-017F, U+0218-021B, U+1E80-1E85, U+1E9E; }
@endforeach
@endforeach
@endforeach
</style>
<!--<![endif]-->
<style>
:root { color-scheme: light dark; supported-color-schemes: light dark; }
a { text-underline-offset: 2px; }
{{-- Blade drops the space after an escaped directive, which some mail apps don't accept. --}}
{{ '@media' }} (max-width: 599px) {
  .m-outer { padding: 0 !important; }
  .m-head { border-radius: 0 !important; border-left: 0 !important; border-right: 0 !important; padding-left: 24px !important; padding-right: 24px !important; background-position: right -84px top !important; }
  .m-head-hero { background-position: right -124px top !important; }
  .m-sheet { border-radius: 0 !important; border-left: 0 !important; border-right: 0 !important; padding: 32px 24px 20px !important; }
  .m-foot { padding: 24px 24px 40px !important; }
  .m-btn-table { width: 100% !important; }
  .m-btn-label { display: block !important; text-align: center !important; }
}
</style>
<style>
{{ '@media' }} (prefers-color-scheme: dark) {
{!! Theme::darkRules() !!}
}
{!! Theme::outlookDarkRules() !!}
</style>
</head>
<body class="m-page" style="margin:0;padding:0;width:100%;background-color:{{ Theme::PAGE }};-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%;">
<div data-preheader style="display:none;max-height:0;max-width:0;overflow:hidden;opacity:0;font-size:1px;line-height:1px;color:{{ Theme::PAGE }};mso-hide:all;">{{ $preheader }}</div>
<div aria-hidden="true" style="display:none;max-height:0;overflow:hidden;font-size:1px;line-height:1px;mso-hide:all;">{!! str_repeat('&#847;&zwnj;&nbsp;', 60) !!}</div>
<table role="presentation" class="m-page" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:{{ Theme::PAGE }};">
<tr><td class="m-outer" align="center" style="padding:32px 16px;">
<!--[if mso]><table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;border-collapse:separate;font-family:{{ Theme::FONT }};font-size:16px;line-height:26px;">
<tr><td class="m-head{{ $hero ? ' m-head-hero' : '' }}" height="{{ $hero ? 208 : 88 }}" valign="{{ $hero ? 'top' : 'middle' }}" style="height:{{ $hero ? 208 : 88 }}px;padding:{{ $hero ? '32px' : '0' }} 40px 0;box-sizing:border-box;background:{{ Theme::GRAPHITE }} url('{{ Theme::asset($hero ? 'hero.png' : 'header.png') }}') right top / auto 100% no-repeat;border:1px solid {{ Theme::GRAPHITE }};border-radius:10px 10px 0 0;">
@if ($sender)
<table role="presentation" width="52%" cellpadding="0" cellspacing="0" border="0"><tr><td style="padding:14px 0;font-family:{{ Theme::FONT }};{{ mb_strlen($sender) > 32 ? 'font-size:16px;line-height:20px;' : 'font-size:20px;line-height:25px;' }}font-weight:700;letter-spacing:-0.2px;color:#FFFFFF;">{{ $sender }}</td></tr></table>
@else
<img src="{{ Theme::asset('logo.png') }}" width="148" height="26" alt="Mechfolio" style="display:block;width:148px;height:26px;border:0;font-family:{{ Theme::FONT }};font-size:22px;line-height:26px;font-weight:700;color:#FFFFFF;">
@endif
</td></tr>
<tr><td class="m-sheet m-text" style="padding:40px 40px 28px;background-color:{{ Theme::SURFACE }};border:1px solid {{ Theme::BORDER }};border-top:0;border-radius:0 0 10px 10px;color:{{ Theme::TEXT }};">
<h1 class="m-text" style="margin:0 0 20px;font-size:28px;line-height:34px;font-weight:700;letter-spacing:-0.4px;color:{{ Theme::TEXT }};">{{ $heading }}</h1>
{{ $slot }}
</td></tr>
<tr><td class="m-foot m-muted" style="padding:24px 41px 16px;font-size:14px;line-height:22px;color:{{ Theme::MUTED }};">
{{ $footer ?? '' }}
@unless ($sender)
<p style="margin:12px 0 0;"><a href="{{ Theme::site() }}" class="m-muted" style="color:{{ Theme::MUTED }};text-decoration:none;">{{ preg_replace('~^https?://~', '', Theme::site()) }}</a></p>
@endunless
</td></tr>
</table>
<!--[if mso]></td></tr></table><![endif]-->
</td></tr>
</table>
</body>
</html>
@endif
