{{--
  Facts as label and value, like a record in the app.
  rows: [['label' => …, 'value' => …, 'was' => old value, 'href' => link, 'total' => true for the sum]]. Empty values are left out.
--}}
@use('App\Mail\Theme')
@aware(['format' => 'html'])
@props(['rows'])
@php($rows = array_values(array_filter($rows, fn (array $row) => filled($row['value'] ?? null))))
@if ($format === 'text')
@foreach ($rows as $row)
{!! $row['label'] !!}: {!! preg_replace('/\s*\R\s*/', ', ', $row['value']) !!}{!! filled($row['was'] ?? null) ? " (was {$row['was']})" : '' !!}
@endforeach


@elseif ($rows)
<table width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:24px 0;border-collapse:collapse;">
@foreach ($rows as $row)
@php($edge = 'border-top:1px solid '.Theme::BORDER.';'.($loop->last ? 'border-bottom:1px solid '.Theme::BORDER.';' : ''))
@php($size = ($row['total'] ?? false) ? 'font-size:20px;line-height:26px;font-weight:700;' : 'font-size:15px;line-height:22px;font-weight:600;')
<tr>
<th class="m-rule m-muted" scope="row" align="left" valign="top" style="padding:13px 16px 13px 0;{{ $edge }}font-size:15px;line-height:{{ ($row['total'] ?? false) ? '26px' : '22px' }};font-weight:400;text-align:left;color:{{ Theme::MUTED }};">{{ $row['label'] }}</th>
<td class="m-rule m-text" align="right" valign="top" style="padding:13px 0;{{ $edge }}{{ $size }}text-align:right;word-break:break-word;color:{{ Theme::TEXT }};">@if (filled($row['href'] ?? null))<a href="{{ $row['href'] }}" class="m-link" style="color:{{ Theme::LINK }};">{{ $row['value'] }}</a>@else{!! nl2br(e($row['value'])) !!}@endif
@if (filled($row['was'] ?? null))<br><span class="m-muted" style="font-size:14px;font-weight:400;color:{{ Theme::MUTED }};">was {{ $row['was'] }}</span>@endif
</td>
</tr>
@endforeach
</table>
@endif
