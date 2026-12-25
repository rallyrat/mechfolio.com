{{-- reminders: [['label' => plate and car, 'value' => client's phone or name]] --}}
<x-mail.layout :format="$format ?? 'html'" :heading="count($reminders) === 1 ? 'A reminder wasn’t sent' : count($reminders).' reminders weren’t sent'" preheader="These clients don’t know yet that a service is due. A phone call will sort it out.">
<x-mail.text>Hello {{ $name }},</x-mail.text>
<x-mail.text>Mechfolio tried to email these clients about their next service and couldn’t reach them. Call them instead, or correct the address and send it again.</x-mail.text>
<x-mail.facts :rows="$reminders" />
<x-mail.button :url="$remindersUrl" label="Open Reminders" />
<x-slot:footer>You get this email because you manage {{ $garageName }}.</x-slot:footer>
</x-mail.layout>
