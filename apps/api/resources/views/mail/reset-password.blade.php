<x-mail.layout :format="$format ?? 'html'" heading="Choose a new password" :preheader="'The link works for '.$minutes.' minutes. If you did not ask for it, ignore this email.'">
<x-mail.text>Hello {{ $name }},</x-mail.text>
<x-mail.text>Someone asked to reset the password for your Mechfolio account. If it was you, choose a new one here.</x-mail.text>
<x-mail.button :url="$actionUrl" :label="$actionText" />
<x-mail.text muted>The link works for {{ $minutes }} minutes.</x-mail.text>
<x-mail.link :url="$actionUrl" />
<x-slot:footer>If you did not ask for this, you can ignore this email. Your password stays the same.</x-slot:footer>
</x-mail.layout>
