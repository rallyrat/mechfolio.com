{{-- The button's address in full, for mail apps that block buttons. The text version has it already. --}}
@use('App\Mail\Theme')
@aware(['format' => 'html'])
@props(['url'])
@if ($format !== 'text')
<x-mail.divider />
<p class="m-muted" style="margin:0 0 16px;font-size:14px;line-height:22px;color:{{ Theme::MUTED }};">If the button doesn’t work, copy this address into your browser:<br><a href="{{ $url }}" class="m-link" style="color:{{ Theme::LINK }};word-break:break-all;">{{ $url }}</a></p>
@endif
