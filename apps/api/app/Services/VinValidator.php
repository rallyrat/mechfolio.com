<?php

namespace App\Services;

final class VinValidator
{
    /** Regions whose makers must use the check digit: North America, and China. */
    private const CHECK_DIGIT_REGIONS = ['1', '2', '3', '4', '5', 'L'];

    /** As stored: capitals, without the spaces and hyphens people add to read it. */
    public function normalize(?string $vin): ?string
    {
        $clean = strtoupper(preg_replace('/[\s\-]+/', '', (string) $vin) ?? '');

        return $clean === '' ? null : $clean;
    }

    /** 17 letters and digits. I, O and Q are never used: they look like 1 and 0. */
    public function isValid(string $vin): bool
    {
        return preg_match('/^[A-HJ-NPR-Z0-9]{17}$/', $vin) === 1;
    }

    /**
     * A check digit that doesn't add up, on a vehicle that should have one, is probably a typing mistake.
     * European makers don't have to use it, so it never refuses a VIN.
     */
    public function looksMistyped(string $vin): bool
    {
        return $this->isValid($vin)
            && in_array($vin[0], self::CHECK_DIGIT_REGIONS, true)
            && ! $this->checkDigitMatches($vin);
    }

    private function checkDigitMatches(string $vin): bool
    {
        $transliteration = [
            'A' => 1, 'B' => 2, 'C' => 3, 'D' => 4, 'E' => 5, 'F' => 6, 'G' => 7, 'H' => 8,
            'J' => 1, 'K' => 2, 'L' => 3, 'M' => 4, 'N' => 5, 'P' => 7, 'R' => 9,
            'S' => 2, 'T' => 3, 'U' => 4, 'V' => 5, 'W' => 6, 'X' => 7, 'Y' => 8, 'Z' => 9,
        ];
        $weights = [8, 7, 6, 5, 4, 3, 2, 10, 0, 9, 8, 7, 6, 5, 4, 3, 2];
        $sum = 0;
        for ($i = 0; $i < 17; $i++) {
            $char = $vin[$i];
            $value = is_numeric($char) ? (int) $char : ($transliteration[$char] ?? 0);
            $sum += $value * $weights[$i];
        }
        $remainder = $sum % 11;
        $expected = $remainder === 10 ? 'X' : (string) $remainder;

        return $vin[8] === $expected;
    }
}
