<x-mail.layout :format="$format ?? 'html'" heading="Your account is on again" preheader="Sign in with the same email and password as before.">
<x-mail.text>Hello {{ $name }},</x-mail.text>
<x-mail.text>A manager at {{ $garageName }} has switched your Mechfolio account back on. Sign in with the same email and password as before.</x-mail.text>
<x-mail.button :url="$appUrl" label="Sign in" />
<x-slot:footer>You sign in with {{ $email }}. If you have forgotten your password, choose “Forgot password” on the sign-in page.</x-slot:footer>
</x-mail.layout>
