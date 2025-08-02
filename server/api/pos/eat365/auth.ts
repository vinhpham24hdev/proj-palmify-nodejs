import express from 'express';
import { db } from '../../../db';
import { eat365Configs } from '../../../../shared/schema';
import { eq } from 'drizzle-orm';
import { requireAuth } from '../../../middleware/auth';

const router = express.Router();

// POST /api/pos/eat365/auth/token - Get OAuth Bearer token
router.post<{}, any, any, any>('/auth/token', requireAuth, async (req, res) => {
  try {
    console.log('Getting Eat365 OAuth Bearer token');
    
    // Get configuration
    const [config] = await db
      .select()
      .from(eat365Configs)
      .limit(1);

    if (!config || !config.apiKey || !config.storeId) {
      return res.status(400).json({
        success: false,
        message: 'Eat365 API credentials not configured. Please configure API Key and Store ID first.'
      });
    }

    // Make OAuth request to get Bearer token
    const tokenUrl = `${config.apiUrl}/oauth/token`;
    
    const response = await fetch(tokenUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        grant_type: 'client_credentials',
        client_id: config.storeId,
        client_secret: config.apiKey,
      }),
    });

    const tokenData = await response.json();

    if (!response.ok) {
      console.error('OAuth token request failed:', response.status, tokenData);
      return res.status(response.status).json({
        success: false,
        message: 'Failed to get OAuth token from Eat365',
        error: tokenData
      });
    }

    // Store the token temporarily (in production, use proper token storage/caching)
    const bearerToken = tokenData.access_token;
    const expiresIn = tokenData.expires_in || 3600; // Default 1 hour

    console.log('OAuth token obtained successfully, expires in:', expiresIn, 'seconds');

    res.json({
      success: true,
      message: 'Bearer token obtained successfully',
      data: {
        access_token: bearerToken,
        token_type: tokenData.token_type || 'Bearer',
        expires_in: expiresIn
      }
    });

  } catch (error: any) {
    console.error('Error getting OAuth token:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get OAuth Bearer token',
      error: error.message
    });
  }
});

export default router;