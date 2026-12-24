import { useContext } from 'react';
import { LocaleCurrencyContext } from './LocaleCurrencyContextCore';

export const useLocaleCurrency = () => {
  const context = useContext(LocaleCurrencyContext);
  if (!context) {
    throw new Error('useLocaleCurrency must be used within LocaleCurrencyProvider');
  }

  return context;
};
