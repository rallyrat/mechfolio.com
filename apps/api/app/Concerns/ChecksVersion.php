<?php

namespace App\Concerns;

use App\Support\ApiResponse;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

trait ChecksVersion
{
    /** Every change says which version it was made on, so nobody overwrites work they have not seen. */
    protected function assertVersion(Model $model, Request $request): ?JsonResponse
    {
        $request->validate(['version' => ['required', 'integer']]);

        return $request->integer('version') === (int) $model->version ? null : ApiResponse::versionConflict();
    }

    protected function bumpVersion(Model $model): void
    {
        $model->version = (int) $model->version + 1;
    }
}
