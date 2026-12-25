<x-mail.layout :format="$format ?? 'html'" :heading="'Your trial ends on '.$endsOn" preheader="Choose a plan to carry on. Your records stay as they are.">
<x-mail.text>Hello {{ $name }},</x-mail.text>
<x-mail.text>So far, {{ $garageName }} has added this to Mechfolio:</x-mail.text>
<x-mail.facts :rows="[
    ['label' => 'Vehicles', 'value' => $vehicles],
    ['label' => 'Jobs', 'value' => $jobs],
    ['label' => 'Services scheduled', 'value' => $services],
]" />
<x-mail.text>Choose a plan before {{ $endsOn }} to carry on without a break. It is {{ $price }}, and you can cancel at any time.</x-mail.text>
<x-mail.button :url="$billingUrl" label="Choose a plan" />
<x-slot:footer>If you do nothing, the trial ends and nothing is charged. Questions? Write to {{ $supportEmail }}.</x-slot:footer>
</x-mail.layout>
