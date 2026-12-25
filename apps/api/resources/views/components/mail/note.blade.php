{{-- An information block, for the one thing that must not be missed. --}}
@use('App\Mail\Theme')
@use('App\Support\PlainText')
@aware(['format' => 'html'])
@if ($format === 'text')
{!! PlainText::from($slot) !!}


@else
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:24px 0 16px;border-collapse:separate;"><tr><td class="m-fill m-text" style="padding:16px 20px;background-color:{{ Theme::FILL }};border-radius:8px;font-size:15px;line-height:23px;color:{{ Theme::TEXT }};">{{ $slot }}</td></tr></table>
@endif
