import express from 'express';

const router = express.Router();

// POST /coupon/rollback - Rollback coupon redemption
router.post('/rollback', async (req, res) => {
  try {
    // Log request details for debugging (including headers and source)
    console.log('=== COUPON ROLLBACK REQUEST ===');
    console.log('Headers:', JSON.stringify(req.headers, null, 2));
    console.log('Body:', JSON.stringify(req.body, null, 2));
    console.log('Source IP:', req.ip || req.connection.remoteAddress);
    console.log('User-Agent:', req.get('User-Agent'));
    console.log('================================');
    
    const { member_id, reference_id } = req.body;
    
    // Validate required fields
    if (!member_id || !reference_id) {
      const response = {
        message_code: 1 // Error code for missing required fields
      };
      res.status(400).json(response);
      return;
    }

    // Simulate rollback processing
    // In a real implementation, this would:
    // 1. Validate the member_id exists
    // 2. Verify the reference_id is a valid redeemed coupon
    // 3. Rollback the coupon redemption in the system
    // 4. Restore the coupon to the member's available coupons
    
    console.log(`Processing rollback for member: ${member_id}, reference: ${reference_id}`);
    
    // Return success response
    const response = {
      message_code: 0
    };

    res.json(response);

  } catch (error) {
    console.error('Coupon rollback error:', error);
    
    // Return error response
    const errorResponse = {
      message_code: 500
    };
    
    res.status(500).json(errorResponse);
  }
});

export default router;