{{-- One piece of news. paragraphs: list of strings --}}
<x-mail.layout :format="$format ?? 'html'" hero :heading="$heading" :preheader="$summary">
<x-mail.text>Hello {{ $name }},</x-mail.text>
@foreach ($paragraphs as $paragraph)
<x-mail.text>{{ $paragraph }}</x-mail.text>
@endforeach
<x-mail.button :url="$actionUrl" :label="$actionText" />
<x-slot:footer><x-mail.unsubscribe :url="$unsubscribeUrl" :address="$companyDetails" /></x-slot:footer>
</x-mail.layout>
