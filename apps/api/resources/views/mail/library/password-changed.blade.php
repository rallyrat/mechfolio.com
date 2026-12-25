<x-mail.layout :format="$format ?? 'html'" heading="Your password was changed" preheader="If this was you, there is nothing to do.">
<x-mail.text>Hello {{ $name }},</x-mail.text>
<x-mail.text>The password for {{ $email }} was changed on {{ $changedAt }}. If this was you, there is nothing to do.</x-mail.text>
<x-mail.text>If it wasn’t, choose a new password now and tell your garage manager.</x-mail.text>
<x-mail.button :url="$resetUrl" label="Choose a new password" />
<x-slot:footer>We send this whenever a password changes, so that it never happens without you knowing.</x-slot:footer>
</x-mail.layout>
