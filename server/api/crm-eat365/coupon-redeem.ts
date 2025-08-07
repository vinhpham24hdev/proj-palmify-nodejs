import express from 'express';

const router = express.Router();

// POST /coupon/redeem - Redeem coupon (COMMENTED OUT FOR TESTING)
/* 
router.post('/redeem', async (req, res) => {
  try {
    // Log request body for debugging
    console.log('Coupon redeem request body:', JSON.stringify(req.body, null, 2));
    
    const { member_id, coupon_id, request_token } = req.body;
    
    // Temporarily disable coupon redemption for testing
    console.log('Coupon redemption disabled for testing');
    
    // Return disabled response
    const response = {
      reference_id: "",
      message_code: 1001,
      error_message: "Coupon redemption is temporarily disabled for testing"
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
*/

export default router;