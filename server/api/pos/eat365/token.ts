import express from 'express';
import { requireAuth } from '../../../middleware/auth';
import tokenManager from './token-manager';

const router = express.Router();

// GET /api/pos/eat365/token/info - Get token information (for debugging)
router.get<{}, any, any, any>('/token/info', requireAuth, async (req, res) => {
  try {
    const tokenInfo = tokenManager.getTokenInfo();
    
    res.json({
      success: true,
      message: 'Token information retrieved',
      data: tokenInfo
    });

  } catch (error: any) {
    console.error('Error getting token info:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get token information',
      error: error.message
    });
  }
});

// POST /api/pos/eat365/token/refresh - Force refresh token
router.post<{}, any, any, any>('/token/refresh', requireAuth, async (req, res) => {
  try {
    console.log('Force refreshing Eat365 OAuth token');
    
    const newToken = await tokenManager.refreshToken();
    
    res.json({
      success: true,
      message: 'Token refreshed successfully',
      data: {
        token_obtained: true,
        token_length: newToken.length,
        timestamp: new Date().toISOString()
      }
    });

  } catch (error: any) {
    console.error('Error refreshing token:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to refresh token',
      error: error.message
    });
  }
});

// DELETE /api/pos/eat365/token/clear - Clear token cache
router.delete<{}, any, any, any>('/token/clear', requireAuth, async (req, res) => {
  try {
    tokenManager.clearCache();
    
    res.json({
      success: true,
      message: 'Token cache cleared successfully'
    });

  } catch (error: any) {
    console.error('Error clearing token cache:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to clear token cache',
      error: error.message
    });
  }
});

// POST /api/pos/eat365/token/test - Test token validity
router.post<{}, any, any, any>('/token/test', requireAuth, async (req, res) => {
  try {
    console.log('Testing Eat365 OAuth token');
    
    const token = await tokenManager.getValidToken();
    
    res.json({
      success: true,
      message: 'Token obtained and valid',
      data: {
        token_length: token.length,
        token_prefix: token.substring(0, 10) + '...',
        timestamp: new Date().toISOString()
      }
    });

  } catch (error: any) {
    console.error('Error testing token:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to get valid token',
      error: error.message
    });
  }
});

export default router;