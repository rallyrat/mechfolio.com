@extends('mail.layout')

@section('sender', $garage->garage_name)

@section('heading', $isPast ? "Your service was due on {$dueOn}" : "Your service is due on {$dueOn}")

@section('body')
@if ($copyOf)
<p style="margin:0 0 16px;color:#525861;">Copy of the reminder sent to {{ $copyOf }}.</p>
@endif
<p style="margin:0 0 16px;">Hello {{ $firstName }},</p>
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 16px;"><tr>
<td style="border:2px solid #15171A;border-radius:4px;padding:4px 10px;font-size:18px;line-height:24px;font-weight:700;letter-spacing:1px;white-space:nowrap;">{{ $plate }}</td>
<td style="padding-left:12px;font-weight:600;">{{ $car }}</td>
</tr></table>
@if ($isPast)
<p style="margin:0;">The next service for this car was due on {{ $dueOn }}. Contact us to book it in. If it has already been done, you can ignore this email.</p>
@else
<p style="margin:0;">The next service for this car is due on {{ $dueOn }}. Contact us to book a time that suits you.</p>
@endif
@if ($phoneLink)
@include('mail.button', ['url' => $phoneLink, 'label' => "Call {$garage->phone}"])
@endif
@if (filled($garage->email) || filled($garage->address))
<p style="margin:{{ $phoneLink ? '0' : '16px 0 0' }};color:#525861;">
@if (filled($garage->email))
<a href="mailto:{{ $garage->email }}" style="color:#B53708;">{{ $garage->email }}</a><br>
@endif
@if (filled($garage->address))
{!! nl2br(e($garage->address)) !!}
@endif
</p>
@endif
@endsection

@section('footer')
You get this email because {{ $garage->garage_name }} looks after your car.
@if ($stopUrl)
<a href="{{ $stopUrl }}" style="color:#525861;">Stop service reminders</a>
@endif
@endsection
