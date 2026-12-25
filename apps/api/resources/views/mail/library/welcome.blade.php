<x-mail.layout :format="$format ?? 'html'" hero heading="Welcome to Mechfolio" preheader="Three things worth knowing before your first job.">
<x-mail.text>Hello {{ $name }},</x-mail.text>
<x-mail.text>Your account at {{ $garageName }} is ready. These are the three things you will use most.</x-mail.text>
<x-mail.list :items="[
    ['title' => 'Find a car', 'text' => 'Search by plate, client, phone number or VIN.'],
    ['title' => 'Start a job', 'text' => 'Choose the car and press Start job. A service comes with its checklist.'],
    ['title' => 'See what is due', 'text' => 'Reminders lists the services coming up, and the ones that are late.'],
]" />
<x-mail.button :url="$appUrl" label="Open Mechfolio" />
<x-mail.text muted>It works in the browser on your phone too, so you can keep it next to the car.</x-mail.text>
<x-slot:footer>You sign in with {{ $email }}.</x-slot:footer>
</x-mail.layout>
