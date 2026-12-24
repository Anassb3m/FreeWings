import { ReactNode, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import apiService from '../services/api';
import type { CurrencyRates } from '../types';
import { SupportedLocale, loadLocaleResources, localeLabels, rtlLocales, supportedLocales } from '../i18n';
import { LocaleCurrencyContext, LocaleCurrencyContextValue, SupportedCurrency } from './LocaleCurrencyContextCore';

const supportedCurrencies: SupportedCurrency[] = ['MAD', 'EUR', 'USD', 'GBP'];

export const LocaleCurrencyProvider = ({ children }: { children: ReactNode }) => {
  const { i18n } = useTranslation();
  const [locale, setLocaleState] = useState<SupportedLocale>((i18n.language.slice(0, 2) as SupportedLocale) || 'en');
  const [currency, setCurrencyState] = useState<SupportedCurrency>((localStorage.getItem('freewings_currency') as SupportedCurrency | null) || 'MAD');
  const [rates, setRates] = useState<CurrencyRates | null>(null);

  useEffect(() => {
    const normalized = supportedLocales.includes(locale) ? locale : 'en';
    loadLocaleResources(normalized)
      .then(() => i18n.changeLanguage(normalized))
      .catch(() => i18n.changeLanguage('en'));
    localStorage.setItem('freewings_locale', normalized);
    document.documentElement.lang = normalized;
    document.documentElement.dir = rtlLocales.includes(normalized) ? 'rtl' : 'ltr';
  }, [i18n, locale]);

  useEffect(() => {
    localStorage.setItem('freewings_currency', currency);
  }, [currency]);

  useEffect(() => {
    let alive = true;
    apiService.getCurrencyRates()
      .then((payload) => {
        if (alive) setRates(payload);
      })
      .catch(() => {
        if (alive) {
          setRates({
            base: 'MAD',
            supported: supportedCurrencies,
            rates: { MAD: 1, EUR: 0.092, USD: 0.1, GBP: 0.078 },
            source: 'frontend-fallback',
            checkout_currency: 'MAD',
          });
        }
      });

    return () => {
      alive = false;
    };
  }, []);

  const value = useMemo<LocaleCurrencyContextValue>(() => {
    const setLocale = (next: SupportedLocale) => {
      if (supportedLocales.includes(next)) setLocaleState(next);
    };

    const setCurrency = (next: SupportedCurrency) => {
      if (supportedCurrencies.includes(next)) setCurrencyState(next);
    };

    const convertFromMad = (amountMad: number | string | null | undefined, currencyOverride = currency) => {
      const amount = Number(amountMad ?? 0);
      const rate = rates?.rates[currencyOverride] ?? (currencyOverride === 'MAD' ? 1 : 0);

      return Number.isFinite(amount) ? amount * rate : 0;
    };

    const formatMoney = (
      amountMad: number | string | null | undefined,
      options: { forceMad?: boolean; showApprox?: boolean } = {}
    ) => {
      const displayCurrency = options.forceMad ? 'MAD' : currency;
      const converted = options.forceMad ? Number(amountMad ?? 0) : convertFromMad(amountMad, displayCurrency);
      const formatted = new Intl.NumberFormat(locale === 'ar' ? 'ar-MA' : locale, {
        style: 'currency',
        currency: displayCurrency,
        maximumFractionDigits: displayCurrency === 'MAD' ? 0 : 2,
      }).format(converted);

      return options.showApprox && displayCurrency !== 'MAD' ? `≈ ${formatted}` : formatted;
    };

    return {
      locale,
      localeLabels,
      setLocale,
      direction: rtlLocales.includes(locale) ? 'rtl' : 'ltr',
      currency,
      setCurrency,
      supportedCurrencies,
      rates,
      formatMoney,
      convertFromMad,
    };
  }, [currency, locale, rates]);

  return (
    <LocaleCurrencyContext.Provider value={value}>
      {children}
    </LocaleCurrencyContext.Provider>
  );
};
