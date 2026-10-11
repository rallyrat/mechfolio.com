<?php

namespace App\Services;

final class PlateNormalizer
{
    public function normalize(string $plate): string
    {
        $upper = mb_strtoupper(trim($plate));
        $collapsed = preg_replace('/[\s\-]+/u', '', $upper) ?? '';

        return $collapsed;
    }

    public function display(string $plate): string
    {
        return mb_strtoupper(trim($plate));
    }

    /**
     * Heuristic: short alphanumeric token with few spaces — likely a plate, not a person name.
     */
    public function looksLikePlate(string $value): bool
    {
        $normalized = $this->normalize($value);
        if ($normalized === '' || mb_strlen($normalized) > 12 || mb_strlen($normalized) < 3) {
            return false;
        }

        // Reject if it contains spaces and looks like "First Last"
        if (preg_match('/\s/', trim($value)) === 1 && preg_match('/^[A-Za-z]+(\s+[A-Za-z]+)+$/', trim($value)) === 1) {
            return false;
        }

        return preg_match('/^[A-Z0-9]+$/u', $normalized) === 1
            && preg_match('/\d/u', $normalized) === 1;
    }
}
