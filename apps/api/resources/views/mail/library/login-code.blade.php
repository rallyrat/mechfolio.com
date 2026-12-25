<x-mail.layout :format="$format ?? 'html'" heading="Your sign-in code" :preheader="'Enter it within '.$minutes.' minutes.'">
<x-mail.text>Enter this code on the sign-in page.</x-mail.text>
<x-mail.code :code="$code" />
<x-mail.text muted>It works once, for {{ $minutes }} minutes. Never pass it on: nobody at Mechfolio or your garage will ask you for it.</x-mail.text>
<x-slot:footer>If you were not signing in, someone else may know your password. Change it from your account page.</x-slot:footer>
</x-mail.layout>
