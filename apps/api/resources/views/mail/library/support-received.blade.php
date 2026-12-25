<x-mail.layout :format="$format ?? 'html'" heading="We have your message" :preheader="'A person will answer by '.$answerBy.'.'">
<x-mail.text>Hello {{ $name }},</x-mail.text>
<x-mail.text>Thank you for writing. A person will read your message and answer by {{ $answerBy }}.</x-mail.text>
<x-mail.facts :rows="[
    ['label' => 'Subject', 'value' => $topic],
    ['label' => 'Reference', 'value' => $reference],
]" />
<x-mail.text>To add something, such as a photo of the screen, reply to this email.</x-mail.text>
<x-slot:footer>You get this email because you wrote to {{ $supportEmail }}.</x-slot:footer>
</x-mail.layout>
