<x-mail.layout :format="$format ?? 'html'" heading="New sign-in to your account" :preheader="$device.', '.$signedInAt.'. If this was you, there is nothing to do.'">
<x-mail.text>Hello {{ $name }},</x-mail.text>
<x-mail.text>Your Mechfolio account was used on a device we haven’t seen before.</x-mail.text>
<x-mail.facts :rows="[
    ['label' => 'Device', 'value' => $device],
    ['label' => 'Time', 'value' => $signedInAt],
    ['label' => 'Internet address', 'value' => $ipAddress],
]" />
<x-mail.text>If this was you, there is nothing to do. If it wasn’t, choose a new password now and tell your garage manager.</x-mail.text>
<x-mail.button :url="$resetUrl" label="Choose a new password" />
<x-slot:footer>We send this the first time an account is used on a new device.</x-slot:footer>
</x-mail.layout>
