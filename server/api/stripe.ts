import { Express } from 'express';
import { IStorage } from '../storage';
import { adminAuth } from '../middleware/auth';

export function registerStripeRoutes(app: Express, storage: IStorage) {
  // Admin - Get Stripe settings
  app.get('/api/stripe-settings', adminAuth, async (req, res) => {
    try {
      const settings = await storage.getStripeSettings();
      if (!settings) {
        return res.status(404).json({ error: 'Stripe settings not found' });
      }
      res.json(settings);
    } catch (error) {
      console.error('Error fetching Stripe settings:', error);
      res.status(500).json({ error: 'Failed to fetch Stripe settings' });
    }
  });

  // Admin - Update Stripe settings
  app.patch('/api/stripe-settings', adminAuth, async (req, res) => {
    try {
      const { publishableKey, secretKey, testMode } = req.body;
      
      // Validate required fields
      if (!publishableKey || !secretKey) {
        return res.status(400).json({ error: 'Publishable key and secret key are required' });
      }

      const updatedSettings = await storage.updateStripeSettings({
        publishableKey,
        secretKey,
        testMode: testMode || false
      });

      res.json(updatedSettings);
    } catch (error) {
      console.error('Error updating Stripe settings:', error);
      res.status(500).json({ error: 'Failed to update Stripe settings' });
    }
  });

  // Public - Get Stripe publishable key (no auth required for frontend payment processing)
  app.get('/api/stripe/publishable-key', async (req, res) => {
    try {
      const settings = await storage.getStripeSettings();
      
      if (!settings || !settings.publishableKey) {
        return res.status(404).json({ error: 'Stripe configuration not found' });
      }
      
      // Only return the publishable key and test mode - never expose secret key
      res.json({
        publishableKey: settings.publishableKey,
        testMode: settings.testMode
      });
    } catch (error) {
      console.error('Error fetching Stripe publishable key:', error);
      res.status(500).json({ error: 'Failed to fetch Stripe configuration' });
    }
  });
}