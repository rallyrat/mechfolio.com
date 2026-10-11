<?php

use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return response(
        'Mechfolio API. Use the staff web app.',
        200,
        ['Content-Type' => 'text/plain; charset=UTF-8'],
    );
});

Route::get('/robots.txt', function () {
    return response("User-agent: *\nDisallow: /\n", 200, [
        'Content-Type' => 'text/plain; charset=UTF-8',
    ]);
});
