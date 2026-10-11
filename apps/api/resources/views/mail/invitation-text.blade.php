Hello {{ $name }},

You have been invited to Mechfolio, the workshop management app for your garage.

Accept your invitation and set a password:
{{ $acceptUrl }}

This link expires on {{ $expiresAt->timezone(config('mechfolio.garage_timezone', 'Europe/Malta'))->format('d/m/Y H:i') }}.

If you were not expecting this email, you can ignore it.
