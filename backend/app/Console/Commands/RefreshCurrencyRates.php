<?php

namespace App\Console\Commands;

use App\Services\CurrencyRateService;
use Illuminate\Console\Command;

class RefreshCurrencyRates extends Command
{
    protected $signature = 'currency:refresh {--fallback : Store configured fallback rates instead of calling the provider}';

    protected $description = 'Refresh MAD-based exchange rates for traveler-facing currency display.';

    public function handle(CurrencyRateService $currencyRates): int
    {
        try {
            $payload = $this->option('fallback')
                ? $currencyRates->storeFallback()
                : $currencyRates->refresh();

            $this->components->info(sprintf(
                'Currency rates ready: base %s, source %s, currencies %s.',
                $payload['base'],
                $payload['source'],
                implode(', ', array_keys($payload['rates'])),
            ));

            return self::SUCCESS;
        } catch (\Throwable $e) {
            $this->components->error($e->getMessage());

            return self::FAILURE;
        }
    }
}
