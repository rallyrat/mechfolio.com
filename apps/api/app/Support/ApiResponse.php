<?php

namespace App\Support;

use Illuminate\Http\JsonResponse;

final class ApiResponse
{
    public static function success(mixed $data = null, array $meta = [], int $status = 200): JsonResponse
    {
        $payload = ['data' => $data];
        if ($meta !== []) {
            $payload['meta'] = $meta;
        }

        return response()->json($payload, $status);
    }

    public static function error(
        string $message,
        array $errors = [],
        ?string $code = null,
        int $status = 400,
        mixed $matches = [],
    ): JsonResponse {
        $payload = ['message' => $message];
        if ($errors !== []) {
            $payload['errors'] = $errors;
        }
        if ($code !== null) {
            $payload['code'] = $code;
        }
        if ($matches !== []) {
            $payload['matches'] = $matches;
        }

        return response()->json($payload, $status);
    }

    /**
     * Nothing was saved: records like it exist already. The same request with `accept_duplicate` saves it anyway.
     */
    public static function possibleDuplicate(string $message, mixed $matches): JsonResponse
    {
        return response()->json(['message' => $message, 'code' => 'possible_duplicate', 'matches' => $matches], 422);
    }

    public static function versionConflict(string $message = 'Record was updated by someone else.'): JsonResponse
    {
        return self::error($message, code: 'version_conflict', status: 409);
    }
}
