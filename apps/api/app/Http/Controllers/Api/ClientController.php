<?php

namespace App\Http\Controllers\Api;

use App\Concerns\ChecksVersion;
use App\Http\Controllers\Controller;
use App\Models\Client;
use App\Services\CreateOnce;
use App\Services\DuplicateFinder;
use App\Services\ReminderDispatchService;
use App\Services\VehicleSummaries;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ClientController extends Controller
{
    use ChecksVersion;

    public function __construct(
        private readonly ReminderDispatchService $reminders,
        private readonly DuplicateFinder $duplicates,
        private readonly CreateOnce $once,
        private readonly VehicleSummaries $summaries,
    ) {}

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
            'accept_duplicate' => ['sometimes', 'boolean'],
        ], [
            'email.required_without' => 'Provide at least an email or a phone number.',
            'phone.required_without' => 'Provide at least an email or a phone number.',
        ]);

        $accepted = (bool) ($validated['accept_duplicate'] ?? false);
        unset($validated['accept_duplicate']);

        return $this->once->handle(
            $request,
            fn () => ($accepted ? null : $this->possibleDuplicate($validated)) ?? Client::query()->create($validated),
            fn (Client $client) => ApiResponse::success($client, status: 201),
        );
    }

    /** @param  array<string, mixed>  $values */
    private function possibleDuplicate(array $values): ?JsonResponse
    {
        $byEmail = $this->duplicates->clientsByEmail($values['email'] ?? null);
        $byPhone = $this->duplicates->clientsByPhone($values['phone'] ?? null);
        $matches = $byEmail->merge($byPhone)->values();
        if ($matches->isEmpty()) {
            return null;
        }
        $what = match (true) {
            $byPhone->isEmpty() => 'email address',
            $byEmail->isEmpty() => 'phone number',
            default => 'email address or phone number',
        };

        return ApiResponse::possibleDuplicate(
            $matches->count() === 1 ? "There’s already a client with this {$what}." : "There are already clients with this {$what}.",
            $matches,
        );
    }

    public function show(Client $client)
    {
        $this->authorize('view', $client);

        $vehicles = $client->vehicles()->with('serviceSchedule')->orderBy('plate_normalized')->orderBy('id')->get();

        return ApiResponse::success([...$client->toArray(), 'vehicles' => $this->summaries->present($vehicles)]);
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
