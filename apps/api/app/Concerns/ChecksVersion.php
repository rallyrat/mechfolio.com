<?php

namespace App\Concerns;

use App\Support\ApiResponse;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\JsonResponse;

trait ChecksVersion
{
    protected function assertVersion(Model $model, ?int $expectedVersion): JsonResponse|null
    {
        if ($expectedVersion === null) {
            return null;
        }

        if ((int) $model->version !== $expectedVersion) {
            return ApiResponse::versionConflict();
        }

        return null;
    }

    protected function bumpVersion(Model $model): void
    {
        $model->version = (int) $model->version + 1;
    }
}
