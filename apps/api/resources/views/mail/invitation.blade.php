@extends('mail.layout')

@section('sender', 'Mechfolio')

@section('heading', "Join {$garageName}")

@section('body')
<p style="margin:0 0 16px;">Hello {{ $name }},</p>
<p style="margin:0;">You have been invited to Mechfolio, where {{ $garageName }} keeps its vehicles, jobs and service dates. Choose a password to get started.</p>
@include('mail.button', ['url' => $acceptUrl, 'label' => 'Accept invitation'])
<p style="margin:0;color:#525861;">The link works until {{ $expiresAt }}.</p>
@endsection

@section('footer', 'If you were not expecting this email, you can ignore it.')
