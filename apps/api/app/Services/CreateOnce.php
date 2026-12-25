<?php

namespace App\Services;

use App\Models\CreateRequest;
use Closure;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

/**
 * A reply can get lost after the record was saved, and the browser or the person then sends the form
 * again. The app gives each form an Idempotency-Key; the second request gets the first one's record.
 */
final class CreateOnce
{
    /**
     * @param  Closure(): (Model|JsonResponse)  $create  the new record, or why there is none
     * @param  Closure(Model): JsonResponse  $reply
     */
    public function handle(Request $request, Closure $create, Closure $reply): JsonResponse
    {
        $key = trim((string) $request->header('Idempotency-Key'));
        if ($key === '') {
            $result = $create();

            return $result instanceof Model ? $reply($result) : $result;
        }

        $claim = ['user_id' => $request->user()->id, 'key_hash' => hash('sha256', $request->path().'|'.$key)];
        $result = DB::transaction(function () use ($claim, $create) {
            // The same request may still be running: wait for it to finish, then use its record.
            DB::select('select pg_advisory_xact_lock(hashtextextended(?, 0))', [implode('|', $claim)]);
            $earlier = CreateRequest::query()->where($claim)->first()?->record;
            if ($earlier !== null) {
                return $earlier;
            }

            $result = $create();
            if ($result instanceof Model) {
                CreateRequest::query()->create([
                    ...$claim,
                    'record_type' => $result->getMorphClass(),
                    'record_id' => $result->getKey(),
                ]);
            }

            return $result;
        });

        return $result instanceof Model ? $reply($result) : $result;
    }
}
