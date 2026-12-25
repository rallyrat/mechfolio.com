{{-- A registration number, drawn as a plate as it is in the app, with the car beside it. --}}
@use('App\Mail\Theme')
@aware(['format' => 'html'])
@props(['plate', 'car'])
@if ($format === 'text')
{!! $plate !!}, {!! $car !!}


@else
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:24px 0;border-collapse:separate;"><tr>
<td valign="middle"><table role="presentation" cellpadding="0" cellspacing="0" border="0" style="border-collapse:separate;"><tr><td class="m-plate" style="padding:5px 14px;background-color:#FFFFFF;border:2px solid #15171A;border-radius:4px;font-family:{{ Theme::PLATE_FONT }};font-size:30px;line-height:36px;font-weight:600;letter-spacing:1.5px;white-space:nowrap;color:#15171A;">{{ $plate }}</td></tr></table></td>
<td class="m-text" valign="middle" style="padding-left:16px;font-size:17px;line-height:24px;font-weight:600;color:{{ Theme::TEXT }};">{{ $car }}</td>
</tr></table>
@endif
