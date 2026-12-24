<?php

namespace App\Services;

use App\Models\Booking;
use Illuminate\Support\Arr;
use Illuminate\Support\Str;

class CmiPaymentService
{
    private const ENVIRONMENTS = ['mock', 'certification', 'production'];

    public function checkoutPayload(Booking $booking): array
    {
        $booking->loadMissing('user');

        $orderId = $booking->payment_order_id ?: $this->generateOrderId($booking);
        $amount = $this->formatAmount((float) $booking->total_price);
        $fields = array_filter([
            'clientid' => $this->clientId(),
            'amount' => $amount,
            'oid' => $orderId,
            'okUrl' => config('services.cmi.ok_url'),
            'failUrl' => config('services.cmi.fail_url'),
            'callbackUrl' => config('services.cmi.callback_url'),
            'TranType' => config('services.cmi.transaction_type', 'Auth'),
            'currency' => config('services.cmi.currency', '504'),
            'rnd' => Str::random(20),
            'storetype' => config('services.cmi.store_type', '3D_PAY_HOSTING'),
            'hashAlgorithm' => 'ver3',
            'lang' => config('services.cmi.lang', 'fr'),
            'BillToName' => $booking->user?->name,
            'email' => $booking->user?->email,
            'shopurl' => config('app.url'),
            'description' => 'FreeWings booking '.$booking->id,
            'encoding' => 'UTF-8',
        ], fn ($value) => $value !== null && $value !== '');

        $fields['HASH'] = $this->hash($fields);

        return [
            'gateway_url' => $this->gatewayUrl(),
            'method' => 'POST',
            'fields' => $fields,
            'order_id' => $orderId,
        ];
    }

    public function verifyCallback(array $payload): bool
    {
        $receivedHash = $this->callbackHash($payload);

        if (! $receivedHash) {
            return false;
        }

        return hash_equals($this->hash($payload), $receivedHash);
    }

    public function isSuccessfulPayment(array $payload): bool
    {
        $procReturnCode = (string) Arr::get($payload, 'ProcReturnCode', '');
        $response = strtolower((string) Arr::get($payload, 'Response', ''));
        $mdStatus = (string) Arr::get($payload, 'mdStatus', '');

        return $procReturnCode === '00'
            && in_array($mdStatus, ['1', '2', '3', '4'], true)
            && ($response === '' || $response === 'approved');
    }

    public function eventId(array $payload): string
    {
        $candidate = Arr::get($payload, 'TransId')
            ?: Arr::get($payload, 'transid')
            ?: Arr::get($payload, 'ReturnOid')
            ?: Arr::get($payload, 'oid');

        if ($candidate) {
            return (string) $candidate;
        }

        return 'payload-'.hash('sha256', json_encode($payload, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE));
    }

    public function orderId(array $payload): ?string
    {
        $orderId = Arr::get($payload, 'oid') ?: Arr::get($payload, 'ReturnOid');

        return $orderId ? (string) $orderId : null;
    }

    public function paymentReference(array $payload): string
    {
        return (string) (
            Arr::get($payload, 'TransId')
            ?: Arr::get($payload, 'AuthCode')
            ?: Arr::get($payload, 'oid')
            ?: 'cmi-'.now()->format('YmdHis')
        );
    }

    public function authorizationCode(array $payload): ?string
    {
        $code = Arr::get($payload, 'AuthCode') ?: Arr::get($payload, 'AUTHCODE');

        return $code ? (string) $code : null;
    }

    public function callbackHash(array $payload): ?string
    {
        $hash = Arr::get($payload, 'HASH') ?: Arr::get($payload, 'hash');

        return $hash ? (string) $hash : null;
    }

    public function hash(array $fields): string
    {
        $hashFields = collect($fields)
            ->reject(fn ($value, $key) => in_array(strtolower((string) $key), ['hash', 'encoding'], true))
            ->sortKeysUsing(fn ($a, $b) => strcasecmp((string) $a, (string) $b));

        $hashString = $hashFields
            ->map(fn ($value) => $this->escapeHashValue((string) $value))
            ->implode('|');

        $storeKey = $this->storeKey();

        return base64_encode(hash('sha512', $hashString.'|'.$this->escapeHashValue($storeKey), true));
    }

    public function formatAmount(float $amount): string
    {
        return number_format($amount, 2, '.', '');
    }

    public function generateOrderId(Booking $booking): string
    {
        return 'FW'.Str::upper(Str::of($booking->id)->replace('-', '')->substr(0, 18));
    }

    public function configured(): bool
    {
        return $this->configurationReport()['blocking_count'] === 0;
    }

    public function gatewayUrl(): string
    {
        if ($this->environment() === 'mock') {
            return (string) url('/api/payments/cmi/mock-gateway');
        }

        if (filled(config('services.cmi.gateway_url'))) {
            return (string) config('services.cmi.gateway_url');
        }

        return (string) config('services.cmi.gateway_url', 'https://payment.cmi.co.ma/fim/est3Dgate');
    }

    public function environment(): string
    {
        $environment = strtolower((string) config('services.cmi.environment', 'mock'));

        return in_array($environment, self::ENVIRONMENTS, true) ? $environment : 'mock';
    }

    public function certificationEnabled(): bool
    {
        return (bool) config('services.cmi.certification_enabled', false);
    }

    public function configurationReport(): array
    {
        $checks = [
            $this->checkEnvironment(),
            $this->checkRequired('client_id', 'CMI_CLIENT_ID must be set for Morocco card payments.'),
            $this->checkRequired('store_key', 'CMI_STORE_KEY must be set for callback hash verification.'),
            $this->checkStoreKey(),
            $this->checkRequired('gateway_url', 'CMI_GATEWAY_URL is required.'),
            $this->checkUrl('gateway_url', 'CMI_GATEWAY_URL'),
            $this->checkUrl('ok_url', 'CMI_OK_URL'),
            $this->checkUrl('fail_url', 'CMI_FAIL_URL'),
            $this->checkUrl('callback_url', 'CMI_CALLBACK_URL'),
            $this->checkCurrency(),
            $this->checkStoreType(),
            $this->checkTransactionType(),
            $this->checkLanguage(),
            $this->checkProductionGatewayHost(),
            $this->checkProductionCredentialSafety(),
            $this->checkCertificationModeSafety(),
        ];

        $blocking = collect($checks)->where('severity', 'blocking')->values();

        return [
            'environment' => $this->environment(),
            'certification_enabled' => $this->certificationEnabled(),
            'virtual_account_enabled' => $this->environment() === 'mock',
            'ready_for_checkout' => $blocking->isEmpty(),
            'ready_for_production' => $this->environment() === 'production' && $blocking->isEmpty(),
            'blocking_count' => $blocking->count(),
            'checks' => $checks,
            'public_config' => [
                'gateway_url' => $this->gatewayUrl(),
                'ok_url' => config('services.cmi.ok_url'),
                'fail_url' => config('services.cmi.fail_url'),
                'callback_url' => config('services.cmi.callback_url'),
                'currency' => config('services.cmi.currency'),
                'store_type' => config('services.cmi.store_type'),
                'transaction_type' => config('services.cmi.transaction_type'),
                'lang' => config('services.cmi.lang'),
                'production_gateway_host' => config('services.cmi.production_gateway_host'),
                'virtual_account' => $this->environment() === 'mock' ? 'FreeWings Virtual CMI' : null,
            ],
        ];
    }

    public function certificationCallbackPayload(Booking $booking, string $scenario = 'approved', ?float $amount = null): array
    {
        $orderId = $booking->payment_order_id ?: $this->generateOrderId($booking);
        $amount = $this->formatAmount($amount ?? (float) $booking->total_price);
        $base = [
            'clientid' => $this->clientId(),
            'oid' => $orderId,
            'ReturnOid' => $orderId,
            'amount' => $amount,
            'currency' => (string) config('services.cmi.currency', '504'),
            'encoding' => 'UTF-8',
            'mdStatus' => '1',
            'TransId' => 'CMI-CERT-'.Str::upper(Str::random(12)),
            'AuthCode' => 'CERT'.Str::upper(Str::random(6)),
        ];

        $payload = match ($scenario) {
            'declined' => [
                ...$base,
                'ProcReturnCode' => '05',
                'Response' => 'Declined',
                'mdStatus' => '1',
                'ErrMsg' => 'Certification decline fixture',
            ],
            'authentication_failed' => [
                ...$base,
                'ProcReturnCode' => '99',
                'Response' => 'Declined',
                'mdStatus' => '0',
                'ErrMsg' => '3DS authentication failed fixture',
            ],
            'cancelled' => [
                ...$base,
                'ProcReturnCode' => '17',
                'Response' => 'Cancelled',
                'mdStatus' => '0',
                'ErrMsg' => 'Traveler cancelled virtual checkout',
            ],
            default => [
                ...$base,
                'ProcReturnCode' => '00',
                'Response' => 'Approved',
            ],
        };

        $payload['HASH'] = $this->hash($payload);

        return $payload;
    }

    private function escapeHashValue(string $value): string
    {
        return str_replace(['\\', '|'], ['\\\\', '\\|'], $value);
    }

    private function checkEnvironment(): array
    {
        $raw = strtolower((string) config('services.cmi.environment', 'mock'));

        return $this->status(
            in_array($raw, self::ENVIRONMENTS, true),
            'environment',
            "CMI_ENVIRONMENT must be one of: ".implode(', ', self::ENVIRONMENTS).'.',
            "CMI_ENVIRONMENT is {$this->environment()}."
        );
    }

    private function checkRequired(string $key, string $message): array
    {
        if ($this->environment() === 'mock' && in_array($key, ['client_id', 'store_key', 'gateway_url'], true)) {
            return $this->ok($key, "{$key} uses a safe virtual value in mock mode.");
        }

        return $this->status(filled(config("services.cmi.{$key}")), $key, $message, "{$key} is configured.");
    }

    private function checkStoreKey(): array
    {
        $storeKey = $this->storeKey();

        return $this->status(
            strlen($storeKey) >= 16,
            'store_key_strength',
            'CMI_STORE_KEY must be at least 16 characters.',
            'CMI_STORE_KEY length is acceptable.'
        );
    }

    private function checkUrl(string $key, string $label): array
    {
        $url = $key === 'gateway_url'
            ? $this->gatewayUrl()
            : (string) config("services.cmi.{$key}");
        $valid = filter_var($url, FILTER_VALIDATE_URL) !== false;
        $requiresHttps = in_array($this->environment(), ['certification', 'production'], true);

        if (! $valid) {
            return $this->blocking($key, "{$label} must be a valid URL.");
        }

        if ($requiresHttps && ! Str::startsWith($url, 'https://')) {
            return $this->blocking($key, "{$label} must use HTTPS in production.");
        }

        if ($this->environment() === 'production' && Str::contains($url, ['localhost', '127.0.0.1', '0.0.0.0'])) {
            return $this->blocking($key, "{$label} must not point to localhost in production.");
        }

        return $this->ok($key, "{$label} is valid.");
    }

    private function checkCurrency(): array
    {
        return $this->status(
            (string) config('services.cmi.currency') === '504',
            'currency',
            'CMI_CURRENCY must be 504 for Moroccan dirham payments.',
            'CMI currency is MAD (504).'
        );
    }

    private function checkStoreType(): array
    {
        return $this->status(
            (string) config('services.cmi.store_type') === '3D_PAY_HOSTING',
            'store_type',
            'CMI_STORE_TYPE must be 3D_PAY_HOSTING.',
            'CMI store type is 3D_PAY_HOSTING.'
        );
    }

    private function checkTransactionType(): array
    {
        $type = (string) config('services.cmi.transaction_type', 'Auth');

        return $this->status(
            in_array($type, ['Auth', 'PreAuth', 'Sale'], true),
            'transaction_type',
            'CMI_TRANSACTION_TYPE must be Auth, PreAuth, or Sale.',
            "CMI transaction type is {$type}."
        );
    }

    private function checkLanguage(): array
    {
        $lang = (string) config('services.cmi.lang', 'fr');

        return $this->status(
            in_array($lang, ['fr', 'en', 'ar'], true),
            'lang',
            'CMI_LANG must be fr, en, or ar.',
            "CMI language is {$lang}."
        );
    }

    private function checkProductionGatewayHost(): array
    {
        if ($this->environment() !== 'production') {
            return $this->ok('production_gateway_host', 'Production gateway host check is not enforced outside production mode.');
        }

        $host = parse_url($this->gatewayUrl(), PHP_URL_HOST);
        $expected = (string) config('services.cmi.production_gateway_host');

        return $this->status(
            $host === $expected,
            'production_gateway_host',
            "CMI_GATEWAY_URL host must be {$expected} in production.",
            "CMI production gateway host is {$expected}."
        );
    }

    private function checkProductionCredentialSafety(): array
    {
        if ($this->environment() !== 'production') {
            return $this->ok('production_credentials', 'Production credential check is not enforced outside production mode.');
        }

        $clientId = strtolower((string) config('services.cmi.client_id'));
        $storeKey = strtolower((string) config('services.cmi.store_key'));
        $unsafe = Str::contains($clientId.$storeKey, ['test', 'mock', 'demo', 'cert', 'placeholder', 'release-gate']);

        return $this->status(
            ! $unsafe,
            'production_credentials',
            'Production CMI credentials must not look like test/mock/demo/certification placeholders.',
            'Production CMI credentials do not match known placeholder patterns.'
        );
    }

    private function checkCertificationModeSafety(): array
    {
        if ($this->environment() === 'production' && $this->certificationEnabled()) {
            return $this->blocking('certification_mode', 'CMI_CERTIFICATION_ENABLED must be false in production.');
        }

        if ($this->certificationEnabled() && $this->environment() === 'mock') {
            return $this->warning('certification_mode', 'CMI certification fixtures are enabled while CMI_ENVIRONMENT is mock.');
        }

        return $this->ok('certification_mode', 'CMI certification mode is safely configured.');
    }

    private function status(bool $passes, string $key, string $failure, string $success): array
    {
        return $passes ? $this->ok($key, $success) : $this->blocking($key, $failure);
    }

    private function ok(string $key, string $message): array
    {
        return ['key' => $key, 'severity' => 'ok', 'message' => $message];
    }

    private function warning(string $key, string $message): array
    {
        return ['key' => $key, 'severity' => 'warning', 'message' => $message];
    }

    private function blocking(string $key, string $message): array
    {
        return ['key' => $key, 'severity' => 'blocking', 'message' => $message];
    }

    private function clientId(): string
    {
        return (string) (config('services.cmi.client_id') ?: 'freewings-virtual-cmi');
    }

    private function storeKey(): string
    {
        return (string) (config('services.cmi.store_key') ?: 'freewings-virtual-store-key-2026');
    }
}
