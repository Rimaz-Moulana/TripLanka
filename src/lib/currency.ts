import type { CurrencyItem } from './types';

export function formatMoneyFromLkr(
  amountLkr: number | string,
  targetCurrency: string,
  currencies: CurrencyItem[],
): string {
  const numericLkr = Number(amountLkr) || 0;
  const target = currencies.find((c) => c.code === targetCurrency);
  const rate = target?.exchangeRates?.[0]?.rateToLkr ? Number(target.exchangeRates[0].rateToLkr) : 1;
  const converted = targetCurrency === 'LKR' || !rate ? numericLkr : numericLkr / rate;
  const symbol = target?.symbol || (targetCurrency === 'LKR' ? 'Rs.' : '$');
  return `${symbol} ${converted.toLocaleString('en-US', {
    minimumFractionDigits: targetCurrency === 'LKR' ? 0 : 2,
    maximumFractionDigits: targetCurrency === 'LKR' ? 0 : 2,
  })}`;
}

export function formatMoneyDirect(amount: number | string, currencyCode: string): string {
  const num = Number(amount) || 0;
  const symbols: Record<string, string> = { LKR: 'Rs.', USD: '$', EUR: '€', GBP: '£', AUD: 'A$' };
  const sym = symbols[currencyCode] || `${currencyCode} `;
  return `${sym} ${num.toLocaleString('en-US', {
    minimumFractionDigits: currencyCode === 'LKR' ? 0 : 2,
    maximumFractionDigits: currencyCode === 'LKR' ? 0 : 2,
  })}`;
}
