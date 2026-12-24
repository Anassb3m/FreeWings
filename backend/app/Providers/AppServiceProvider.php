<?php

namespace App\Providers;

use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        if ($this->app->runningInConsole() && (bool) env('FREEWINGS_SUPPRESS_VENDOR_DEPRECATIONS', false)) {
            error_reporting(error_reporting() & ~E_DEPRECATED & ~E_USER_DEPRECATED);
        }
    }
}
