<?php

namespace App\Services;

use App\Models\ExchangeRate;
use Carbon\CarbonInterface;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use RuntimeException;

class CurrencyRateService
{
    private const CACHE_KEY = 'freewings.currency.rates';

    public function latest(): array
    {
        return Cache::remember(self::CACHE_KEY, now()->addHours(6), function () {
            $latest = ExchangeRate::query()
                ->where('base_currency', $this->baseCurrency())
                ->latest('fetched_at')
                ->first();

            if (! $latest) {
                return $this->fallbackPayload();
            }

            return $this->payload($latest->rates, $latest->source, $latest->fetched_at, $latest->source_timestamp);
        });
    }

    public function refresh(): array
    {
        $appId = config('currency.open_exchange_rates.app_id');

        if (! $appId) {
            return $this->store($this->fallbackRates(), 'fallback');
        }

        $response = Http::timeout((float) config('currency.open_exchange_rates.timeout_seconds', 8))
            ->acceptJson()
            ->get((string) config('currency.open_exchange_rates.endpoint'), [
                'app_id' => $appId,
                'base' => config('currency.open_exchange_rates.source_base', 'USD'),
            ]);

        if (! $response->successful()) {
            throw new RuntimeException('Currency provider request failed with status '.$response->status());
        }

        $data = $response->json();
        $providerRates = $data['rates'] ?? [];
        $madRate = (float) ($providerRates[$this->baseCurrency()] ?? 0);

        if ($madRate <= 0) {
            throw new RuntimeException('Currency provider response did not include MAD.');
        }

        $rates = collect($this->supportedCurrencies())
            ->mapWithKeys(function (string $currency) use ($providerRates, $madRate) {
                if ($currency === $this->baseCurrency()) {
                    return [$currency => 1.0];
                }

                return [$currency => round(((float) ($providerRates[$currency] ?? 0)) / $madRate, 8)];
            })
            ->filter(fn (float $rate) => $rate > 0)
            ->all();

        return $this->store($rates, 'openexchangerates', isset($data['timestamp']) ? Carbon::createFromTimestamp((int) $data['timestamp']) : null);
    }

    public function storeFallback(): array
    {
        return $this->store($this->fallbackRates(), 'fallback');
    }

    public function convertFromMad(float $amount, string $currency): float
    {
        $currency = strtoupper($currency);
        $rates = $this->latest()['rates'];

        return round($amount * (float) ($rates[$currency] ?? 1), 2);
    }

    private function store(array $rates, string $source, ?CarbonInterface $sourceTimestamp = null): array
    {
        $record = ExchangeRate::create([
            'base_currency' => $this->baseCurrency(),
            'rates' => $this->normalizeRates($rates),
            'source' => $source,
            'source_timestamp' => $sourceTimestamp,
            'fetched_at' => now(),
        ]);

        $payload = $this->payload($record->rates, $record->source, $record->fetched_at, $record->source_timestamp);
        Cache::put(self::CACHE_KEY, $payload, now()->addDay());

        return $payload;
    }

    private function fallbackPayload(): array
    {
        return $this->payload($this->fallbackRates(), 'fallback', null, null);
    }

    private function payload(array $rates, string $source, ?CarbonInterface $fetchedAt, ?CarbonInterface $sourceTimestamp): array
    {
        return [
            'base' => $this->baseCurrency(),
            'supported' => $this->supportedCurrencies(),
            'rates' => $this->normalizeRates($rates),
            'source' => $source,
            'fetched_at' => $fetchedAt?->toISOString(),
            'source_timestamp' => $sourceTimestamp?->toISOString(),
            'checkout_currency' => 'MAD',
        ];
    }

    private function normalizeRates(array $rates): array
    {
        return collect($this->supportedCurrencies())
            ->mapWithKeys(fn (string $currency) => [$currency => round((float) ($rates[$currency] ?? ($currency === $this->baseCurrency() ? 1 : 0)), 8)])
            ->filter(fn (float $rate) => $rate > 0)
            ->all();
    }

    private function fallbackRates(): array
    {
        return $this->normalizeRates(config('currency.fallback_rates', ['MAD' => 1]));
    }

    private function supportedCurrencies(): array
    {
        return array_values(array_unique(array_map('strtoupper', config('currency.supported', ['MAD']))));
    }

    private function baseCurrency(): string
    {
        return Str::upper((string) config('currency.base', 'MAD'));
    }
}
