<x-mail.layout :format="$format ?? 'html'" heading="Confirm your email address" :preheader="'One press and you are done. The link works for '.$minutes.' minutes.'">
<x-mail.text>Hello {{ $name }},</x-mail.text>
<x-mail.text>Confirm that <strong>{{ $email }}</strong> is yours. You will use it to sign in, and to get back in if you forget your password.</x-mail.text>
<x-mail.button :url="$verifyUrl" label="Confirm email address" />
<x-mail.text muted>The link works for {{ $minutes }} minutes.</x-mail.text>
<x-mail.link :url="$verifyUrl" />
<x-slot:footer>If you don’t have a Mechfolio account, someone may have typed your address by mistake. You can ignore this email.</x-slot:footer>
</x-mail.layout>
