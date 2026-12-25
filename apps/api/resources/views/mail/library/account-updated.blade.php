{{-- changes: [['label' => 'Name', 'value' => new, 'was' => old]] --}}
<x-mail.layout :format="$format ?? 'html'" heading="Your account details were changed" preheader="Check that the new details are right.">
<x-mail.text>Hello {{ $name }},</x-mail.text>
<x-mail.text>These details of your Mechfolio account were changed on {{ $changedAt }}.</x-mail.text>
<x-mail.facts :rows="$changes" />
<x-mail.button :url="$accountUrl" label="Check your account" />
<x-slot:footer>If you didn’t expect this, tell your garage manager.</x-slot:footer>
</x-mail.layout>
