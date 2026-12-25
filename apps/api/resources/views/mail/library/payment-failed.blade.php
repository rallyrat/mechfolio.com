<x-mail.layout :format="$format ?? 'html'" heading="Your payment didn’t go through" :preheader="'Nothing has changed yet. We will try again on '.$retryOn.'.'">
<x-mail.text>Hello {{ $name }},</x-mail.text>
<x-mail.text>We couldn’t take {{ $total }} for {{ $garageName }}. This usually means that the card has expired or the bank said no.</x-mail.text>
<x-mail.facts :rows="[
    ['label' => 'Amount', 'value' => $total],
    ['label' => 'Card', 'value' => $paymentMethod],
    ['label' => 'Next attempt', 'value' => $retryOn],
]" />
<x-mail.button :url="$billingUrl" label="Update payment details" />
<x-mail.note><strong>Mechfolio keeps working until {{ $worksUntil }}.</strong> After that you can still read your records, but not add to them, until the payment goes through.</x-mail.note>
<x-slot:footer>If you have already updated your card, you can ignore this email. Questions about billing? Write to {{ $supportEmail }}.</x-slot:footer>
</x-mail.layout>
