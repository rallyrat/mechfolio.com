<?php

namespace App\Services;

use App\Models\Client;
use App\Models\Vehicle;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;

/** Records that may already describe the same person or vehicle. Families share phones, so this only ever warns. */
final class DuplicateFinder
{
    private const LIMIT = 5;

    public function __construct(private readonly RecordSearch $search) {}

    /** @return Collection<int, Client> */
    public function clientsByEmail(?string $email): Collection
    {
        if (blank($email)) {
            return new Collection;
        }

        return Client::query()->active()
            ->whereRaw('lower(email) = ?', [mb_strtolower(trim($email))])
            ->orderBy('id')->limit(self::LIMIT)->get();
    }

    /** @return Collection<int, Client> */
    public function clientsByPhone(?string $phone): Collection
    {
        $digits = preg_replace('/\D+/', '', (string) $phone) ?? '';
        if (strlen(ltrim($digits, '0')) < 3) {
            return new Collection;
        }

        return Client::query()->active()
            ->where(fn (Builder $q) => $this->search->wherePhone($q, $digits, whole: true))
            ->orderBy('id')->limit(self::LIMIT)->get();
    }

    /** @return Collection<int, Vehicle> */
    public function vehiclesByVin(?string $vin): Collection
    {
        if (blank($vin)) {
            return new Collection;
        }

        return Vehicle::query()->active()->with('client')
            ->whereRaw('upper(vin) = ?', [$vin])
            ->orderBy('id')->limit(self::LIMIT)->get();
    }
}
