{{-- The one main action. Outlook on Windows ignores padding on links, so it gets the same padding on the cell. --}}
@use('App\Mail\Theme')
@aware(['format' => 'html'])
@props(['url', 'label'])
@if ($format === 'text')
{!! $label !!}:
{!! $url !!}


@else
<table role="presentation" class="m-btn-table" cellpadding="0" cellspacing="0" border="0" style="margin:28px 0;border-collapse:separate;"><tr><td class="m-btn" align="center" bgcolor="{{ Theme::ACCENT }}" style="background-color:{{ Theme::ACCENT }};border-radius:8px;mso-padding-alt:13px 24px;"><a href="{{ $url }}" class="m-btn-label" style="display:inline-block;padding:13px 24px;font-size:16px;line-height:22px;font-weight:600;color:{{ Theme::ON_ACCENT }};text-decoration:none;">{{ $label }}</a></td></tr></table>
@endif
