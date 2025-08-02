import express from 'express';
import { db } from '../../../db';
import { eat365Configs, InsertEat365Config } from '../../../../shared/schema';
import { eq } from 'drizzle-orm';
import { requireAuth } from '../../../middleware/auth';
import { createInsertSchema } from 'drizzle-zod';
import { z } from 'zod';

const router = express.Router();

// Validation schema for Eat 365 configuration
const eat365ConfigSchema = createInsertSchema(eat365Configs).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
}).extend({
  enabled: z.boolean(),
  apiUrl: z.string().url('Invalid API URL format'),
  apiKey: z.string().min(1, 'API Key is required'),
  storeId: z.string().min(1, 'Store ID is required'),
  restaurantCode: z.string().min(1, 'Restaurant Code is required'),
  webhookSecret: z.string().optional(),
  syncProducts: z.boolean(),
  syncOrders: z.boolean(),
  autoUpdateInventory: z.boolean(),
});

// GET /api/pos/eat365/config - Get current configuration
router.get<{}, any, any, any>('/config', requireAuth, async (req, res) => {
  try {
    console.log('Fetching Eat 365 configuration');
    
    const [config] = await db
      .select()
      .from(eat365Configs)
      .limit(1);

    if (!config) {
      // Return default configuration if none exists
      const defaultConfig = {
        enabled: false,
        apiUrl: 'https://dev.eats365pos.net/v2',
        apiKey: '',
        storeId: '',
        restaurantCode: '',
        webhookSecret: '',
        syncProducts: false,
        syncOrders: false,
        autoUpdateInventory: false,
        status: 'disconnected' as const,
        lastSync: null,  
      };
      
      return res.json(defaultConfig);
    }

    console.log('Eat 365 configuration retrieved:', { id: config.id, enabled: config.enabled });
    
    // Don't expose sensitive data in logs, but return full config to frontend
    res.json({
      ...config,
      // Transform database fields to match frontend expectations
      status: config.status || 'disconnected',
    });
    
  } catch (error: any) {
    console.error('Error fetching Eat 365 configuration:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch Eat 365 configuration',
      error: error.message
    });
  }
});

// PUT /api/pos/eat365/config - Update configuration
router.put<{}, any, Partial<InsertEat365Config>, any>('/config', requireAuth, async (req, res) => {
  try {
    console.log('Updating Eat 365 configuration');
    
    // Validate request body
    const validationResult = eat365ConfigSchema.safeParse(req.body);
    if (!validationResult.success) {
      return res.status(400).json({
        success: false,
        message: 'Invalid configuration data',
        errors: validationResult.error.errors
      });
    }

    const configData = validationResult.data;
    
    // Check if configuration already exists
    const [existingConfig] = await db
      .select()
      .from(eat365Configs)
      .limit(1);

    let savedConfig;
    
    if (existingConfig) {
      // Update existing configuration
      [savedConfig] = await db
        .update(eat365Configs)
        .set({
          ...configData,
          updatedAt: new Date(),
        })
        .where(eq(eat365Configs.id, existingConfig.id))
        .returning();
        
      console.log('Eat 365 configuration updated:', { id: savedConfig.id });
    } else {
      // Create new configuration
      [savedConfig] = await db
        .insert(eat365Configs)
        .values({
          ...configData,
          status: 'disconnected', // Default status for new config
        })
        .returning();
        
      console.log('Eat 365 configuration created:', { id: savedConfig.id });
    }

    res.json({
      success: true,
      message: 'Configuration updated successfully',
      data: savedConfig
    });
    
  } catch (error: any) {
    console.error('Error updating Eat 365 configuration:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update Eat 365 configuration',
      error: error.message
    });
  }
});

export default router;