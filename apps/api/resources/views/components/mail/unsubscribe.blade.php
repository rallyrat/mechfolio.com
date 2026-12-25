{{-- Required in every marketing email: why they get it, a way to stop, and who sent it. --}}
@use('App\Mail\Theme')
@props(['url', 'address' => null])
You get product news because you use Mechfolio. <a href="{{ $url }}" class="m-muted" style="color:{{ Theme::MUTED }};">Unsubscribe</a><br>
{{ $address }}
