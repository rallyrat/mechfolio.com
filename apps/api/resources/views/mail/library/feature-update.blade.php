{{-- Several smaller changes. items: [['title' => …, 'text' => …]] --}}
<x-mail.layout :format="$format ?? 'html'" :heading="$heading" :preheader="$summary">
<x-mail.text>Hello {{ $name }},</x-mail.text>
<x-mail.text>{{ $summary }}</x-mail.text>
<x-mail.list :items="$items" />
<x-mail.button :url="$actionUrl" :label="$actionText" />
<x-slot:footer><x-mail.unsubscribe :url="$unsubscribeUrl" :address="$companyDetails" /></x-slot:footer>
</x-mail.layout>
