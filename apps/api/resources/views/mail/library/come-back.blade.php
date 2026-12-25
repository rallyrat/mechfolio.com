<x-mail.layout :format="$format ?? 'html'" :heading="$dueSoon.' cars are due a service soon'" :preheader="'Another '.$overdue.' are already late. Your records are as you left them.'">
<x-mail.text>Hello {{ $name }},</x-mail.text>
<x-mail.text>Nobody at {{ $garageName }} has opened Mechfolio since {{ $lastUsedOn }}. Your records are as you left them, and some of them need a phone call.</x-mail.text>
<x-mail.facts :rows="[
    ['label' => 'Due in the next 30 days', 'value' => $dueSoon],
    ['label' => 'Already late', 'value' => $overdue],
]" />
<x-mail.button :url="$remindersUrl" label="See which cars" />
<x-mail.text muted>If Mechfolio didn’t suit your garage, reply and tell us why. It helps.</x-mail.text>
<x-slot:footer><x-mail.unsubscribe :url="$unsubscribeUrl" :address="$companyDetails" /></x-slot:footer>
</x-mail.layout>
