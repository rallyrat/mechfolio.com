{{-- Plain text: nothing here is read as HTML, so names are printed as they are. --}}
@if ($copyOf)
Copy of the reminder sent to {!! $copyOf !!}.

@endif
Hello {!! $firstName !!},

@if ($isPast)
The next service for your {!! $car !!} ({!! $plate !!}) was due on {!! $dueOn !!}. Contact us to book it in. If it has already been done, you can ignore this email.
@else
The next service for your {!! $car !!} ({!! $plate !!}) is due on {!! $dueOn !!}. Contact us to book a time that suits you.
@endif

{!! $garage->garage_name !!}
@if (filled($garage->phone))
Phone: {!! $garage->phone !!}
@endif
@if (filled($garage->email))
Email: {!! $garage->email !!}
@endif
@if (filled($garage->address))
{!! $garage->address !!}
@endif
@if ($stopUrl)

Stop service reminders: {!! $stopUrl !!}
@endif
