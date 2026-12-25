<?php

namespace App\Services;

use Illuminate\Database\Eloquent\Builder;
use Normalizer;

/**
 * Finds records the way people type them: words in any order, with or without accents and
 * apostrophes, and phone numbers in any notation. Every word typed has to be found somewhere.
 */
final class RecordSearch
{
    /** Shorter numbers are more likely part of a plate than of the owner's phone number. */
    private const MIN_OWNER_PHONE_DIGITS = 6;

    /** Letters that don't split into a base letter and an accent; the apostrophes at the end are dropped. */
    private const FOLD_FROM = 'ĦħĐđØøŁłı\'’‘ʼ`´';

    private const FOLD_TO = 'hhddoolli';

    public function __construct(private readonly PlateNormalizer $plates) {}

    public function clients(Builder $query, string $term): Builder
    {
        $words = $this->words($term);
        if ($words === []) {
            return $query->whereRaw('false');
        }
        $phone = $this->phoneDigits($term);

        return $query->where(function (Builder $q) use ($words, $phone) {
            $q->where(function (Builder $all) use ($words) {
                foreach ($words as $word) {
                    $all->where(function (Builder $any) use ($word) {
                        $any->whereRaw($this->folded('first_name', 'surname', 'email').' like ?', [$this->contains($word)]);
                        if (preg_match('/^\d{3,}$/', $word)) {
                            $any->orWhereRaw($this->digits('phone').' like ?', ["%{$word}%"]);
                        }
                    });
                }
            });
            if ($phone !== null) {
                $q->orWhere(fn (Builder $p) => $this->wherePhone($p, $phone));
            }
        });
    }

    public function vehicles(Builder $query, string $term): Builder
    {
        $words = $this->words($term);
        if ($words === []) {
            return $query->whereRaw('false');
        }
        $phone = $this->phoneDigits($term);

        return $query->where(function (Builder $q) use ($words, $phone, $term) {
            $q->where(fn (Builder $all) => $this->everyWordInVehicle($all, $words))
                ->orWhere('plate_normalized', 'like', $this->contains($this->plates->normalize($term)));
            if ($phone !== null && strlen($phone) >= self::MIN_OWNER_PHONE_DIGITS) {
                $q->orWhereHas('client', fn (Builder $c) => $this->wherePhone($c, $phone));
            }
        });
    }

    public function jobs(Builder $query, string $term): Builder
    {
        $words = $this->words($term);
        if ($words === []) {
            return $query->whereRaw('false');
        }

        return $query->where(function (Builder $q) use ($words, $term) {
            $q->where(function (Builder $all) use ($words) {
                foreach ($words as $word) {
                    $all->where(fn (Builder $any) => $any
                        ->whereHas('vehicle', fn (Builder $v) => $v->where(fn (Builder $w) => $this->wordInVehicle($w, $word)))
                        // The client at the time of the job, who may have sold the vehicle since.
                        ->orWhereHas('client', fn (Builder $c) => $this->wordInName($c, $word)));
                }
            })->orWhereHas('vehicle', fn (Builder $v) => $v
                ->where('plate_normalized', 'like', $this->contains($this->plates->normalize($term))));
        });
    }

    /** The same number, whether or not either was written with its country code. */
    public function wherePhone(Builder $query, string $digits, bool $whole = false): Builder
    {
        $national = ltrim($digits, '0');
        $needle = strlen($national) >= 3 ? $national : $digits;
        $stored = "ltrim({$this->digits('phone')}, '0')";
        if ($whole) {
            $query->whereRaw("{$stored} = ?", [$needle]);
            if (strlen($needle) >= 7) {
                $query->orWhereRaw("(length({$stored}) >= 7 and {$stored} like ?)", ["%{$needle}"]);
            }
        } else {
            $query->whereRaw("{$this->digits('phone')} like ?", ["%{$needle}%"]);
        }
        if (strlen($needle) >= 7) {
            $query->orWhereRaw("(length({$stored}) >= 7 and ? like '%' || {$stored})", [$needle]);
        }

        return $query;
    }

    /** The digits of a phone number, or null when the text is something else. */
    public function phoneDigits(string $text): ?string
    {
        if (preg_match('/^[+\d\s().\/-]+$/', trim($text)) !== 1) {
            return null;
        }
        $digits = preg_replace('/\D+/', '', $text) ?? '';

        return strlen($digits) >= 3 ? $digits : null;
    }

    /** @param  list<string>  $words */
    private function everyWordInVehicle(Builder $query, array $words): void
    {
        foreach ($words as $word) {
            $query->where(fn (Builder $any) => $this->wordInVehicle($any, $word)
                ->orWhereHas('client', fn (Builder $c) => $this->wordInName($c, $word)));
        }
    }

    private function wordInVehicle(Builder $query, string $word): Builder
    {
        $query->whereRaw($this->folded('make', 'model', 'vin').' like ?', [$this->contains($word)]);
        $plate = $this->plates->normalize($word);

        return $plate === '' ? $query : $query->orWhere('plate_normalized', 'like', $this->contains($plate));
    }

    private function wordInName(Builder $query, string $word): Builder
    {
        return $query->whereRaw($this->folded('first_name', 'surname').' like ?', [$this->contains($word)]);
    }

    /** @return list<string> Punctuation on its own is not a word. */
    private function words(string $term): array
    {
        $words = preg_split('/[\s\p{C}]+/u', $this->fold($term), -1, PREG_SPLIT_NO_EMPTY) ?: [];

        return array_slice(array_values(array_filter($words, fn (string $w) => preg_match('/[\p{L}\p{N}]/u', $w) === 1)), 0, 8);
    }

    /** Must do the same as folded() does in the database. */
    private function fold(string $text): string
    {
        $split = Normalizer::normalize($text, Normalizer::FORM_D) ?: $text;
        $from = mb_str_split(self::FOLD_FROM);
        $to = array_pad(str_split(self::FOLD_TO), count($from), '');

        return mb_strtolower(preg_replace('/[\x{0300}-\x{036f}]/u', '', strtr($split, array_combine($from, $to))) ?? $text);
    }

    private function folded(string ...$columns): string
    {
        $text = "normalize(concat_ws(' ', ".implode(', ', $columns).'), NFD)';
        $from = str_replace("'", "''", self::FOLD_FROM);
        $to = self::FOLD_TO;

        return "lower(regexp_replace(translate({$text}, '{$from}', '{$to}'), '[\\u0300-\\u036f]', '', 'g'))";
    }

    private function digits(string $column): string
    {
        return "regexp_replace(coalesce({$column}, ''), '[^0-9]', '', 'g')";
    }

    private function contains(string $text): string
    {
        return '%'.addcslashes($text, '%_\\').'%';
    }
}
