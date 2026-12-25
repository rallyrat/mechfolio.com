{{-- Comes from the garage: clients know the garage, not Mechfolio. --}}
@use('App\Mail\Theme')
<x-mail.layout :format="$format ?? 'html'" :sender="$garage->garage_name" :heading="($isPast ? 'Your service was due on ' : 'Your service is due on ').$dueOn" :preheader="$car.', '.$plate.'. '.(filled($garage->phone) ? 'Call '.$garage->phone.' to book.' : 'Contact us to book.')">
@if ($copyOf)
<x-mail.text muted>Copy of the reminder sent to {{ $copyOf }}.</x-mail.text>
@endif
<x-mail.text>Hello {{ $firstName }},</x-mail.text>
@if ($isPast)
<x-mail.text>The next service for this car was due on {{ $dueOn }}. Contact us to book it in. If it has already been done, you can ignore this email.</x-mail.text>
@else
<x-mail.text>The next service for this car is due on {{ $dueOn }}. Contact us to book a time that suits you.</x-mail.text>
@endif
<x-mail.plate :plate="$plate" :car="$car" />
@php($callButton = $phoneLink && ($format ?? 'html') === 'html')
@if ($callButton)
<x-mail.button :url="$phoneLink" :label="'Call '.$garage->phone" />
@endif
<x-mail.facts :rows="[
    ['label' => 'Phone', 'value' => $callButton ? null : $garage->phone],
    ['label' => 'Email', 'value' => $garage->email, 'href' => 'mailto:'.$garage->email],
    ['label' => 'Address', 'value' => $garage->address],
]" />
<x-slot:footer>You get this email because {{ $garage->garage_name }} looks after your car.
@if ($stopUrl)
<br><a href="{{ $stopUrl }}" class="m-muted" style="color:{{ Theme::MUTED }};">Stop service reminders</a>
@endif
</x-slot:footer>
</x-mail.layout>
