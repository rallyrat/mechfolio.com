{{-- A one-time code. Kept as one word, so that a double click or long press selects all of it. --}}
@use('App\Mail\Theme')
@aware(['format' => 'html'])
@props(['code'])
@if ($format === 'text')
{!! $code !!}


@else
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:28px 0;border-collapse:separate;"><tr><td class="m-fill m-text" style="padding:24px 28px;background-color:{{ Theme::FILL }};border-radius:8px;font-size:42px;line-height:48px;font-weight:700;letter-spacing:10px;white-space:nowrap;color:{{ Theme::TEXT }};">{{ $code }}</td></tr></table>
@endif
