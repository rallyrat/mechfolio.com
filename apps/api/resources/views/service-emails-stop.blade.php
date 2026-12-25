<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Service reminders</title>
<style>
body { margin: 0; padding: 48px 16px; background: #F4F5F6; color: #15171A; font: 16px/24px 'Hanken Grotesk', -apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; }
main { max-width: 480px; margin: 0 auto; }
h1 { margin: 0 0 12px; font-size: 26px; line-height: 32px; }
p { margin: 0 0 24px; color: #525861; }
button { min-height: 48px; padding: 0 22px; border: 0; border-radius: 8px; background: #C93F0B; color: #FFF; font: inherit; font-weight: 600; cursor: pointer; }
button:focus-visible { outline: 2px solid #15171A; outline-offset: 2px; }
</style>
</head>
<body>
<main>
@if ($state === 'ask')
<h1>Stop service reminders?</h1>
<p>{{ $garage->garage_name }} will no longer email you when your car is due for a service.</p>
<form method="post"><button type="submit">Stop reminders</button></form>
@elseif ($state === 'done')
<h1>Service reminders are off</h1>
<p>{{ $garage->garage_name }} will not email you about services. To get reminders again, contact the garage{{ filled($garage->phone) ? " on {$garage->phone}" : '' }}.</p>
@else
<h1>This link doesn’t work</h1>
<p>It may have been cut short. Open it again from the email, or ask {{ $garage->garage_name }} to stop your reminders{{ filled($garage->phone) ? ": {$garage->phone}" : '' }}.</p>
@endif
</main>
</body>
</html>
