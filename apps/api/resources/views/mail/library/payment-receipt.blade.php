{{-- lines: [['label' => what was bought, 'value' => amount]], then VAT --}}
<x-mail.layout :format="$format ?? 'html'" :heading="'Receipt for '.$total" :preheader="'Paid on '.$paidOn.' with '.$paymentMethod.'. Invoice '.$invoiceNumber.'.'">
<x-mail.text>Hello {{ $name }},</x-mail.text>
<x-mail.text>We received your payment on {{ $paidOn }}. Thank you.</x-mail.text>
<x-mail.facts :rows="[...$lines, ['label' => 'Total paid', 'value' => $total, 'total' => true]]" />
<x-mail.facts :rows="[
    ['label' => 'Invoice', 'value' => $invoiceNumber],
    ['label' => 'Billed to', 'value' => $billedTo],
    ['label' => 'Paid with', 'value' => $paymentMethod],
    ['label' => 'Period', 'value' => $period],
]" />
<x-mail.button :url="$invoiceUrl" label="Download invoice" />
<x-slot:footer>{{ $companyDetails }}<br>Questions about billing? Write to {{ $supportEmail }}.</x-slot:footer>
</x-mail.layout>
