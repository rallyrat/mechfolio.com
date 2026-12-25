{{-- The plain-text version of any email: the same file as the HTML, printed as text. --}}
{!! trim(view($template, ['format' => 'text'] + \Illuminate\Support\Arr::except(get_defined_vars()['__data'], ['__env', 'app']))->render()) !!}
