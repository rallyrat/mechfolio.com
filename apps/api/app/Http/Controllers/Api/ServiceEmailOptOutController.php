<?php

namespace App\Http\Controllers\Api;

use App\Enums\ServiceEmailPreference;
use App\Http\Controllers\Controller;
use App\Models\Client;
use App\Models\GarageSettings;
use App\Services\AuditService;
use App\Services\ReminderDispatchService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\URL;

/**
 * The "stop service reminders" link in client emails. Opening it only shows a button, because mail
 * scanners open links too. Mail apps with their own unsubscribe button post here directly.
 */
class ServiceEmailOptOutController extends Controller
{
    public function __construct(
        private readonly ReminderDispatchService $reminders,
        private readonly AuditService $audit,
    ) {}

    public static function linkFor(Client $client): string
    {
        // Signed without the host, so the link still works behind a proxy.
        return rtrim((string) config('app.url'), '/').URL::signedRoute('service-emails.stop', $client, absolute: false);
    }

    public function show(Request $request, int $client)
    {
        $found = $this->find($request, $client);
        if ($found === null) {
            return $this->page('invalid', 403);
        }

        return $this->page($found->service_email_preference === ServiceEmailPreference::Disabled ? 'done' : 'ask');
    }

    public function store(Request $request, int $client)
    {
        $found = $this->find($request, $client);
        if ($found === null) {
            return $this->page('invalid', 403);
        }

        if ($found->service_email_preference !== ServiceEmailPreference::Disabled) {
            DB::transaction(function () use ($found) {
                $found->service_email_preference = ServiceEmailPreference::Disabled;
                $found->version = (int) $found->version + 1;
                $found->save();
                $this->reminders->syncClient($found);
                $this->audit->record(null, 'client.service_emails_stopped', $found, 'Link in a reminder email.');
            });
        }

        return $this->page('done');
    }

    private function find(Request $request, int $client): ?Client
    {
        return $request->hasValidSignature(absolute: false) ? Client::query()->find($client) : null;
    }

    private function page(string $state, int $status = 200)
    {
        return response()->view('service-emails-stop', ['state' => $state, 'garage' => GarageSettings::current()], $status);
    }
}
