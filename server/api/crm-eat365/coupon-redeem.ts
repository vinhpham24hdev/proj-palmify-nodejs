import express from 'express';

const router = express.Router();

// POST /coupon/redeem - Redeem coupon
router.post('/redeem', async (req, res) => {
  try {
    // Log request body for debugging
    console.log('Coupon redeem request body:', JSON.stringify(req.body, null, 2));
    
    const { member_id, coupon_id, request_token } = req.body;
    
    // Generate a reference ID specifically for coupon redemption
    // Format: REDEEM-{MEMBER_ID}-{COUPON_ID}-{TIMESTAMP}-{RANDOM}
    const timestamp = Date.now();
    const randomSuffix = Math.random().toString(36).substr(2, 6).toUpperCase();
    const referenceId = `REDEEM-${member_id || 'UNKNOWN'}-${coupon_id || 'UNKNOWN'}-${timestamp}-${randomSuffix}`;
    
    // Return success response
    const response = {
      reference_id: referenceId,
      message_code: 0,
      error_message: ""
    };

    res.json(response);

  } catch (error) {
    console.error('Coupon redeem error:', error);
    
    // Return error response
    const errorResponse = {
      reference_id: "",
      message_code: 1,
      error_message: "An error occurred while redeeming coupon"
    };
    
    res.status(500).json(errorResponse);
  }
});

export default router;