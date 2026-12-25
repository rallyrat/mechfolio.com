<?php

namespace App\Http\Controllers\Api;

use App\Concerns\ChecksVersion;
use App\Http\Controllers\Controller;
use App\Models\Client;
use App\Services\ReminderDispatchService;
use App\Support\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ClientController extends Controller
{
    use ChecksVersion;

    public function __construct(private readonly ReminderDispatchService $reminders) {}

    public function index(Request $request)
    {
        $this->authorize('viewAny', Client::class);
        $query = Client::query()->orderBy('surname')->orderBy('first_name')->orderBy('id');
        if (! $request->boolean('include_archived')) {
            $query->active();
        }

        return ApiResponse::success($query->paginate(25));
    }

    public function store(Request $request)
    {
        $this->authorize('create', Client::class);
        $request->merge([
            'email' => $request->filled('email') ? trim((string) $request->input('email')) : null,
            'phone' => $request->filled('phone') ? trim((string) $request->input('phone')) : null,
        ]);

        $validated = $request->validate([
            'first_name' => ['required', 'string', 'max:255'],
            'surname' => ['required', 'string', 'max:255'],
            'address' => ['nullable', 'string'],
            'email' => ['nullable', 'email', 'required_without:phone'],
            'phone' => ['nullable', 'string', 'max:64', 'required_without:email'],
            'notes' => ['nullable', 'string'],
            'service_email_preference' => ['sometimes', 'in:enabled,disabled'],
        ], [
            'email.required_without' => 'Provide at least an email or a phone number.',
            'phone.required_without' => 'Provide at least an email or a phone number.',
        ]);

        $client = Client::query()->create($validated);

        return ApiResponse::success($client, status: 201);
    }

    public function show(Client $client)
    {
        $this->authorize('view', $client);

        return ApiResponse::success($client->load('vehicles'));
    }

    public function update(Request $request, Client $client)
    {
        $this->authorize('update', $client);
        if ($response = $this->assertVersion($client, $request->integer('version') ?: null)) {
            return $response;
        }

        if ($request->exists('email')) {
            $request->merge([
                'email' => $request->filled('email') ? trim((string) $request->input('email')) : null,
            ]);
        }
        if ($request->exists('phone')) {
            $request->merge([
                'phone' => $request->filled('phone') ? trim((string) $request->input('phone')) : null,
            ]);
        }

        $validated = $request->validate([
            'first_name' => ['sometimes', 'string', 'max:255'],
            'surname' => ['sometimes', 'string', 'max:255'],
            'address' => ['nullable', 'string'],
            'email' => ['nullable', 'email'],
            'phone' => ['nullable', 'string', 'max:64'],
            'notes' => ['nullable', 'string'],
            'service_email_preference' => ['sometimes', 'in:enabled,disabled'],
            'version' => ['required', 'integer'],
        ]);

        unset($validated['version']);
        $email = array_key_exists('email', $validated) ? $validated['email'] : $client->email;
        $phone = array_key_exists('phone', $validated) ? $validated['phone'] : $client->phone;
        if (blank($email) && blank($phone)) {
            return ApiResponse::error(
                'Provide at least an email or a phone number.',
                ['email' => ['Provide at least an email or a phone number.'], 'phone' => ['Provide at least an email or a phone number.']],
                status: 422,
            );
        }

        $client->fill($validated);
        $remindersAffected = $client->isDirty(['email', 'service_email_preference']);
        $this->bumpVersion($client);
        DB::transaction(function () use ($client, $remindersAffected) {
            $client->save();
            if ($remindersAffected) {
                $this->reminders->syncClient($client);
            }
        });

        return ApiResponse::success($client->fresh());
    }

    public function archive(Client $client, Request $request)
    {
        $this->authorize('archive', $client);
        if ($response = $this->assertVersion($client, $request->integer('version') ?: null)) {
            return $response;
        }
        $client->archived_at = now();
        $this->bumpVersion($client);
        DB::transaction(function () use ($client) {
            $client->save();
            $this->reminders->syncClient($client);
        });

        return ApiResponse::success($client->fresh());
    }
}
