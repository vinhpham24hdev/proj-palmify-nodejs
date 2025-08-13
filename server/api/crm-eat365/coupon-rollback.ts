import express from 'express';
import { rollbackCoupon } from './coupon-simulation';

const router = express.Router();

// POST /coupon/rollback - Rollback coupon redemption
router.post('/rollback', async (req, res) => {
  try {
    // Log URL and request body
    console.log(`=== COUPON ROLLBACK REQUEST ===`);
    console.log(`URL: ${req.protocol}://${req.get('host')}${req.originalUrl}`);
    console.log(`Body:`, JSON.stringify(req.body, null, 2));
    console.log(`================================`);
    
    const { member_id, reference_id } = req.body;
    
    // Attempt to rollback the coupon using reference_id as coupon_id
    if (member_id && reference_id) {
      rollbackCoupon(member_id, reference_id);
    }
    
    // Always return success response (as per API specification)
    const response = {
      message_code: 0
    };

    // Log response
    console.log(`Response:`, JSON.stringify(response, null, 2));
    
    res.json(response);

  } catch (error) {
    console.error('Coupon rollback error:', error);
    
    // Return error response
    const errorResponse = {
      message_code: 1
    };
    
    // Log error response
    console.log(`Response:`, JSON.stringify(errorResponse, null, 2));
    
    res.status(500).json(errorResponse);
  }
});

export default router;