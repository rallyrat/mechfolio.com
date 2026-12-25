{{-- A paragraph. "muted" is for supporting facts, such as how long a link works. --}}
@use('App\Mail\Theme')
@use('App\Support\PlainText')
@aware(['format' => 'html'])
@props(['muted' => false])
@if ($format === 'text')
{!! PlainText::from($slot) !!}


@else
<p class="{{ $muted ? 'm-muted' : 'm-text' }}" style="margin:0 0 16px;{{ $muted ? 'font-size:15px;line-height:24px;' : '' }}color:{{ $muted ? Theme::MUTED : Theme::TEXT }};">{{ $slot }}</p>
@endif
