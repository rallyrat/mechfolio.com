<x-mail.layout :format="$format ?? 'html'" hero :heading="'Join '.$garageName" :preheader="'Choose a password to get started. The link works until '.$expiresAt.'.'">
<x-mail.text>Hello {{ $name }},</x-mail.text>
<x-mail.text>{{ $garageName }} keeps its vehicles, jobs and service dates in Mechfolio, and you have been invited to join. Choose a password and you can start using it.</x-mail.text>
<x-mail.button :url="$acceptUrl" label="Accept invitation" />
<x-mail.text muted>The link works until {{ $expiresAt }}.</x-mail.text>
<x-mail.link :url="$acceptUrl" />
<x-slot:footer>If you were not expecting this email, you can ignore it.</x-slot:footer>
</x-mail.layout>
