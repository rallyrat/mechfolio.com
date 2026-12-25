{{-- Short points with a title and a line of explanation. items: [['title' => …, 'text' => …]] --}}
@use('App\Mail\Theme')
@aware(['format' => 'html'])
@props(['items'])
@if ($format === 'text')
@foreach ($items as $item)
- {!! $item['title'] !!}: {!! $item['text'] !!}
@endforeach


@else
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:24px 0;border-collapse:collapse;">
@foreach ($items as $item)
<tr><td class="m-rule" style="padding:16px 0;border-top:1px solid {{ Theme::BORDER }};{{ $loop->last ? 'border-bottom:1px solid '.Theme::BORDER.';' : '' }}">
<p class="m-text" style="margin:0 0 2px;font-size:16px;line-height:24px;font-weight:600;color:{{ Theme::TEXT }};">{{ $item['title'] }}</p>
<p class="m-muted" style="margin:0;font-size:15px;line-height:23px;color:{{ Theme::MUTED }};">{{ $item['text'] }}</p>
</td></tr>
@endforeach
</table>
@endif
