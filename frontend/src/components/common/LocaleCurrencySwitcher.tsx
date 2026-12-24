import { useTranslation } from 'react-i18next';
import { useLocaleCurrency } from '../../context/useLocaleCurrency';
import { SupportedLocale, supportedLocales } from '../../i18n';

const LocaleCurrencySwitcher = ({ compact = false }: { compact?: boolean }) => {
  const { t } = useTranslation();
  const {
    locale,
    localeLabels,
    setLocale,
    currency,
    setCurrency,
    supportedCurrencies,
    rates,
  } = useLocaleCurrency();

  return (
    <div className={compact ? 'locale-currency-switcher compact' : 'locale-currency-switcher'} aria-label="Language and currency">
      <label>
        <span className="sr-only">{t('app.language')}</span>
        <select value={locale} onChange={(event) => setLocale(event.target.value as SupportedLocale)}>
          {supportedLocales.map((code) => (
            <option key={code} value={code}>{localeLabels[code]}</option>
          ))}
        </select>
      </label>
      <label>
        <span className="sr-only">{t('app.currency')}</span>
        <select value={currency} onChange={(event) => setCurrency(event.target.value as typeof supportedCurrencies[number])}>
          {supportedCurrencies.map((code) => (
            <option key={code} value={code}>{code}</option>
          ))}
        </select>
      </label>
      {!compact && (
        <span className="locale-currency-note">
          {rates?.checkout_currency ?? 'MAD'} checkout
        </span>
      )}
    </div>
  );
};

export default LocaleCurrencySwitcher;
