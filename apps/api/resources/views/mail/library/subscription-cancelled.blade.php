<x-mail.layout :format="$format ?? 'html'" heading="Your subscription is cancelled" :preheader="'You can use Mechfolio until '.$endsOn.'. No more payments will be taken.'">
<x-mail.text>Hello {{ $name }},</x-mail.text>
<x-mail.text>We have cancelled the subscription for {{ $garageName }}, as you asked. No more payments will be taken.</x-mail.text>
<x-mail.facts :rows="[
    ['label' => 'Works as normal until', 'value' => $endsOn],
    ['label' => 'Records kept until', 'value' => $recordsKeptUntil],
]" />
<x-mail.text>Take a copy of anything you need before {{ $recordsKeptUntil }}. If you change your mind by then, you can carry on from where you stopped.</x-mail.text>
<x-mail.button :url="$billingUrl" label="Keep my subscription" />
<x-slot:footer>Something we could have done better? Write to {{ $supportEmail }}. A person reads every message.</x-slot:footer>
</x-mail.layout>
