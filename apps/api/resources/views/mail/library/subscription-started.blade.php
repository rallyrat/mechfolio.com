<x-mail.layout :format="$format ?? 'html'" heading="Your subscription is active" :preheader="$plan.', '.$price.'. Next payment on '.$nextPaymentOn.'.'">
<x-mail.text>Hello {{ $name }},</x-mail.text>
<x-mail.text>Thank you for choosing Mechfolio. {{ $garageName }} is all set.</x-mail.text>
<x-mail.facts :rows="[
    ['label' => 'Plan', 'value' => $plan],
    ['label' => 'Price', 'value' => $price],
    ['label' => 'Paid with', 'value' => $paymentMethod],
    ['label' => 'Next payment', 'value' => $nextPaymentOn],
]" />
<x-mail.button :url="$billingUrl" label="View subscription" />
<x-mail.text muted>You can change or cancel your plan at any time. A receipt follows after each payment.</x-mail.text>
<x-slot:footer>Questions about billing? Write to {{ $supportEmail }}.</x-slot:footer>
</x-mail.layout>
