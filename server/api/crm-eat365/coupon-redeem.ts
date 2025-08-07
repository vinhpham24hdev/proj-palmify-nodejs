import express from 'express';

const router = express.Router();

// POST /coupon/redeem - Redeem coupon
router.post('/redeem', async (req, res) => {
  try {
    // Log request body for debugging
    console.log('Coupon redeem request body:', JSON.stringify(req.body, null, 2));
    
    // Generate a reference ID for the redemption
    const referenceId = `COUP-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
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