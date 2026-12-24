<?php

namespace App\Http\Controllers;

use App\Services\CurrencyRateService;

class CurrencyController extends Controller
{
    public function __invoke(CurrencyRateService $currencyRates)
    {
        return response()->json($currencyRates->latest());
    }
}
