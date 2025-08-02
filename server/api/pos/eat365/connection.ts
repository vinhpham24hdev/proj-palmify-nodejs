import express from 'express';
import { db } from '../../../db';
import { eat365Configs } from '../../../../shared/schema';
import { eq } from 'drizzle-orm';
import { requireAuth } from '../../../middleware/auth';

const router = express.Router();

// POST /api/pos/eat365/test-connection - Test connection to Eat 365 API
router.post<{}, any, any, any>('/test-connection', requireAuth, async (req, res) => {
  try {
    console.log('Testing Eat 365 API connection');
    
    // Get current configuration
    const [config] = await db
      .select()
      .from(eat365Configs)
      .limit(1);

    if (!config) {
      return res.status(400).json({
        success: false,
        message: 'No Eat 365 configuration found. Please configure the integration first.',
      });
    }

    if (!config.enabled) {
      return res.status(400).json({
        success: false,
        message: 'Eat 365 integration is disabled. Please enable it first.',
      });
    }

    if (!config.apiKey || !config.storeId || !config.apiUrl) {
      return res.status(400).json({
        success: false,
        message: 'Missing required configuration: API Key, Store ID, or API URL.',
      });
    }

    // Test connection to Eat 365 API
    const testResult = await testEat365Connection(config);
    
    // Update configuration status based on test result
    await db
      .update(eat365Configs)
      .set({
        status: testResult.success ? 'connected' : 'error',
        lastSync: testResult.success ? new Date() : config.lastSync,
        updatedAt: new Date(),
      })
      .where(eq(eat365Configs.id, config.id));

    if (testResult.success) {
      console.log('Eat 365 connection test successful');
      res.json({
        success: true,
        message: 'Successfully connected to Eat 365 API',
        data: testResult.data
      });
    } else {
      console.log('Eat 365 connection test failed:', testResult.error);
      res.status(400).json({
        success: false,
        message: testResult.error || 'Failed to connect to Eat 365 API',
      });
    }
    
  } catch (error: any) {
    console.error('Error testing Eat 365 connection:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error during connection test',
      error: error.message
    });
  }
});

// Helper function to test Eat 365 API connection using OAuth2
async function testEat365Connection(config: any): Promise<{ success: boolean; data?: any; error?: string }> {
  try {
    // Use the OAuth2 token endpoint for testing connection
    const apiUrl = config.apiUrl.endsWith('/') ? config.apiUrl.slice(0, -1) : config.apiUrl;
    const tokenUrl = `${apiUrl}/o/oauth2/token`;
    
    console.log('Testing connection to:', tokenUrl);
    
    // Prepare form data for OAuth2 token request
    const formData = new URLSearchParams();
    formData.append('client_id', config.storeId); // Store ID is used as client_id
    formData.append('grant_type', 'client_credentials');
    formData.append('client_secret', config.apiKey); // API Key is used as client_secret

    const response = await fetch(tokenUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Accept': 'application/json',
        'User-Agent': 'Palmify-POS-Integration/1.0'
      },
      body: formData,
      signal: AbortSignal.timeout(10000), // 10 second timeout
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.log('Eat 365 OAuth2 error response:', response.status, errorText);
      
      switch (response.status) {
        case 400:
          return { success: false, error: 'Invalid client credentials or grant type' };
        case 401:
          return { success: false, error: 'Invalid client ID or client secret' };
        case 403:
          return { success: false, error: 'Access forbidden. Check your API credentials' };
        case 429:
          return { success: false, error: 'Rate limit exceeded. Please try again later' };
        default:
          return { success: false, error: `OAuth2 error: ${response.status} - ${errorText}` };
      }
    }

    const data = await response.json();
    
    // Check if we got a valid access token
    if (data.access_token) {
      console.log('Eat 365 OAuth2 connection test successful');
      
      return {
        success: true,
        data: {
          tokenType: data.token_type || 'Bearer',
          expiresIn: data.expires_in || 3600,
          scope: data.scope || 'default',
          testedAt: new Date().toISOString()
        }
      };
    } else {
      return { success: false, error: 'No access token received from OAuth2 endpoint' };
    }
    
  } catch (error: any) {
    console.error('Eat 365 connection test error:', error);
    
    if (error.name === 'AbortError' || error.name === 'TimeoutError') {
      return { success: false, error: 'Connection timeout. Please check your API URL and network connection' };
    }
    
    if (error.code === 'ENOTFOUND' || error.code === 'ECONNREFUSED') {
      return { success: false, error: 'Cannot reach Eat 365 API. Please check your API URL' };
    }
    
    return { success: false, error: `Connection failed: ${error.message}` };
  }
}

export default router;