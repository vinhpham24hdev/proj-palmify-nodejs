import { Request, Response } from 'express';

export function registerExchangeRatesRoutes(app: any) {
  
  // Get exchange rate between two currencies
  app.get('/api/exchange-rates/:from/:to', async (req: Request, res: Response) => {
    try {
      const { from, to } = req.params;
      
      // Import exchange rate functions
      const { getConversionRate } = await import('../exchangeRates');
      const rate = await getConversionRate(from.toUpperCase(), to.toUpperCase());
      
      res.json({ 
        from: from.toUpperCase(), 
        to: to.toUpperCase(), 
        rate,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      console.error('Exchange rate fetch failed:', error);
      res.status(500).json({ error: 'Failed to get exchange rate' });
    }
  });

  // Convert currency amount  
  app.post('/api/convert-currency', async (req: Request, res: Response) => {
    try {
      const { amount, from, to } = req.body;
      
      if (!amount || !from || !to) {
        return res.status(400).json({ error: 'Amount, from currency, and to currency are required' });
      }
      
      // Import exchange rate functions
      const { convertCurrency } = await import('../exchangeRates');
      const convertedAmount = await convertCurrency(
        parseFloat(amount), 
        from.toUpperCase(), 
        to.toUpperCase()
      );
      
      res.json({ 
        originalAmount: parseFloat(amount),
        convertedAmount,
        fromCurrency: from.toUpperCase(),
        toCurrency: to.toUpperCase(),
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      console.error('Currency conversion failed:', error);
      res.status(500).json({ error: 'Failed to convert currency' });
    }
  });

  // Get bulk exchange rates for a base currency
  app.get('/api/exchange-rates/bulk/:base', async (req: Request, res: Response) => {
    try {
      const { base } = req.params;
      const { currencies } = req.query;
      
      if (!currencies) {
        return res.status(400).json({ error: 'Target currencies parameter is required' });
      }
      
      const targetCurrencies = (currencies as string).split(',').map(c => c.trim().toUpperCase());
      
      // Import exchange rate functions
      const { getMultipleRates } = await import('../exchangeRates');
      const rates = await getMultipleRates(base.toUpperCase(), targetCurrencies);
      
      res.json({ 
        base: base.toUpperCase(),
        rates,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      console.error('Bulk exchange rates fetch failed:', error);
      res.status(500).json({ error: 'Failed to get bulk exchange rates' });
    }
  });
}