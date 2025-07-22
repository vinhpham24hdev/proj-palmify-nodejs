import { db } from '../db';
import { exchangeRates } from '../../shared/schema';
import { eq, and } from 'drizzle-orm';

// Popular free exchange rate APIs
const EXCHANGE_RATE_APIS = {
  // Free tier: 1000 requests/month
  exchangeRateApi: 'https://api.exchangerate-api.com/v4/latest/',
  // Free tier: 1000 requests/month  
  fixer: 'https://api.fixer.io/latest',
  // Free tier: 100 requests/month
  currencyLayer: 'https://api.currencylayer.com/live',
  // Free tier: 1500 requests/month
  openExchangeRates: 'https://openexchangerates.org/api/latest.json'
};

interface ExchangeRateResponse {
  base: string;
  rates: Record<string, number>;
  date: string;
}

export class ExchangeRatesService {
  /**
   * Fetch current exchange rates from external API
   */
  static async fetchExchangeRates(baseCurrency: string = 'USD'): Promise<ExchangeRateResponse> {
    try {
      // Using ExchangeRate-API (free tier)
      const response = await fetch(`${EXCHANGE_RATE_APIS.exchangeRateApi}${baseCurrency}`);
      
      if (!response.ok) {
        throw new Error(`Exchange rate API error: ${response.statusText}`);
      }
      
      const data = await response.json();
      return {
        base: data.base,
        rates: data.rates,
        date: data.date
      };
    } catch (error) {
      console.error('Failed to fetch exchange rates:', error);
      throw new Error('Unable to fetch current exchange rates');
    }
  }

  /**
   * Update exchange rates in database
   */
  static async updateExchangeRates(baseCurrency: string = 'USD') {
    try {
      const rateData = await this.fetchExchangeRates(baseCurrency);
      
      // Update each currency rate
      for (const [currency, rate] of Object.entries(rateData.rates)) {
        await db.insert(exchangeRates)
          .values({
            fromCurrency: baseCurrency,
            toCurrency: currency,
            rate: rate,
            updatedAt: new Date()
          })
          .onConflictDoUpdate({
            target: [exchangeRates.fromCurrency, exchangeRates.toCurrency],
            set: {
              rate: rate,
              updatedAt: new Date()
            }
          });
      }
      
      console.log(`Updated exchange rates for ${Object.keys(rateData.rates).length} currencies`);
      return rateData;
    } catch (error) {
      console.error('Failed to update exchange rates:', error);
      throw error;
    }
  }

  /**
   * Get conversion rate between two currencies
   */
  static async getConversionRate(fromCurrency: string, toCurrency: string): Promise<number> {
    if (fromCurrency === toCurrency) {
      return 1;
    }
    
    try {
      // Check database first
      const existingRate = await db.select()
        .from(exchangeRates)
        .where(and(
          eq(exchangeRates.fromCurrency, fromCurrency),
          eq(exchangeRates.toCurrency, toCurrency)
        ))
        .limit(1);
      
      if (existingRate.length > 0) {
        const rate = existingRate[0];
        const hoursSinceUpdate = (Date.now() - rate.updatedAt.getTime()) / (1000 * 60 * 60);
        
        // Use cached rate if less than 1 hour old
        if (hoursSinceUpdate < 1) {
          return rate.rate;
        }
      }
      
      // Fetch fresh rates if none cached or too old
      const rateData = await this.fetchExchangeRates(fromCurrency);
      const rate = rateData.rates[toCurrency];
      
      if (!rate) {
        throw new Error(`No exchange rate found for ${fromCurrency} to ${toCurrency}`);
      }
      
      // Cache the rate
      await db.insert(exchangeRates)
        .values({
          fromCurrency,
          toCurrency,
          rate,
          updatedAt: new Date()
        })
        .onConflictDoUpdate({
          target: [exchangeRates.fromCurrency, exchangeRates.toCurrency],
          set: {
            rate,
            updatedAt: new Date()
          }
        });
      
      return rate;
    } catch (error) {
      console.error(`Failed to get conversion rate ${fromCurrency} to ${toCurrency}:`, error);
      throw error;
    }
  }

  /**
   * Convert amount between currencies
   */
  static async convertCurrency(
    amount: number, 
    fromCurrency: string, 
    toCurrency: string
  ): Promise<number> {
    const rate = await this.getConversionRate(fromCurrency, toCurrency);
    return Math.round((amount * rate) * 100) / 100; // Round to 2 decimal places
  }

  /**
   * Get multiple conversion rates for a base currency
   */
  static async getMultipleRates(
    baseCurrency: string, 
    targetCurrencies: string[]
  ): Promise<Record<string, number>> {
    const rates: Record<string, number> = {};
    
    for (const currency of targetCurrencies) {
      try {
        rates[currency] = await this.getConversionRate(baseCurrency, currency);
      } catch (error) {
        console.error(`Failed to get rate for ${currency}:`, error);
        rates[currency] = 1; // Fallback to 1:1 ratio
      }
    }
    
    return rates;
  }

  /**
   * Scheduled job to update exchange rates (run every hour)
   */
  static startExchangeRateUpdater() {
    // Update rates immediately on startup
    this.updateExchangeRates().catch(console.error);
    
    // Then update every hour
    setInterval(async () => {
      try {
        await this.updateExchangeRates();
      } catch (error) {
        console.error('Scheduled exchange rate update failed:', error);
      }
    }, 60 * 60 * 1000); // 1 hour
  }
}