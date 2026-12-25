@extends('mail.layout')

@section('sender', 'Mechfolio')

@section('heading', 'Choose a new password')

@section('body')
<p style="margin:0 0 16px;">Hello {{ $name }},</p>
<p style="margin:0;">Someone asked to reset the password for your Mechfolio account.</p>
@include('mail.button', ['url' => $actionUrl, 'label' => $actionText])
<p style="margin:0;color:#525861;">The link works for {{ $minutes }} minutes.</p>
@endsection

@section('footer', 'If you did not ask for this, you can ignore this email. Your password stays the same.')
