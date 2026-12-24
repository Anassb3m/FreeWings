import { createContext } from 'react';
import { CurrencyRates } from '../types';
import { SupportedLocale, localeLabels } from '../i18n';

export type SupportedCurrency = 'MAD' | 'EUR' | 'USD' | 'GBP';

export interface LocaleCurrencyContextValue {
  locale: SupportedLocale;
  localeLabels: typeof localeLabels;
  setLocale: (locale: SupportedLocale) => void;
  direction: 'ltr' | 'rtl';
  currency: SupportedCurrency;
  setCurrency: (currency: SupportedCurrency) => void;
  supportedCurrencies: SupportedCurrency[];
  rates: CurrencyRates | null;
  formatMoney: (amountMad: number | string | null | undefined, options?: { forceMad?: boolean; showApprox?: boolean }) => string;
  convertFromMad: (amountMad: number | string | null | undefined, currencyOverride?: SupportedCurrency) => number;
}

export const LocaleCurrencyContext = createContext<LocaleCurrencyContextValue | null>(null);
