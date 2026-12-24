<?php

namespace App\Rules;

use Closure;
use Illuminate\Contracts\Validation\ValidationRule;

class LocalizedText implements ValidationRule
{
    public function __construct(private readonly ?int $max = null)
    {
    }

    public function validate(string $attribute, mixed $value, Closure $fail): void
    {
        if (is_string($value)) {
            $this->validateString($attribute, $value, $fail);

            return;
        }

        if (! is_array($value) || array_is_list($value)) {
            $fail("The {$attribute} field must be text or a locale keyed object.");

            return;
        }

        $supported = config('localization.supported', ['en']);
        $hasTranslation = false;

        foreach ($value as $locale => $translation) {
            if (! in_array($locale, $supported, true)) {
                $fail("The {$attribute}.{$locale} locale is not supported.");

                return;
            }

            if ($translation === null || $translation === '') {
                continue;
            }

            if (! is_string($translation)) {
                $fail("The {$attribute}.{$locale} translation must be text.");

                return;
            }

            $this->validateString("{$attribute}.{$locale}", $translation, $fail);
            $hasTranslation = true;
        }

        if (! $hasTranslation) {
            $fail("The {$attribute} field must contain at least one translation.");
        }
    }

    private function validateString(string $attribute, string $value, Closure $fail): void
    {
        if (trim($value) === '') {
            $fail("The {$attribute} field must not be empty.");
        }

        if ($this->max !== null && mb_strlen($value) > $this->max) {
            $fail("The {$attribute} field must not be greater than {$this->max} characters.");
        }
    }
}
