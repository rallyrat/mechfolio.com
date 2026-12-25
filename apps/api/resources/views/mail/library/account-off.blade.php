<x-mail.layout :format="$format ?? 'html'" heading="Your account is switched off" preheader="Your past work is kept.">
<x-mail.text>Hello {{ $name }},</x-mail.text>
<x-mail.text>A manager at {{ $garageName }} has switched off your Mechfolio account, so you can’t sign in for now.</x-mail.text>
<x-mail.text>The jobs you worked on are kept. If your account is switched on again, everything will be where you left it.</x-mail.text>
<x-slot:footer>If you think this is a mistake, speak to your garage manager.</x-slot:footer>
</x-mail.layout>
