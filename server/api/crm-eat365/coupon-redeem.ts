import express from 'express';

const router = express.Router();

// POST /coupon/redeem - Redeem coupon
router.post('/redeem', async (req, res) => {
  try {
    // Log request details for debugging (including headers and source)
    console.log('=== COUPON REDEEM REQUEST ===');
    console.log('Headers:', JSON.stringify(req.headers, null, 2));
    console.log('Body:', JSON.stringify(req.body, null, 2));
    console.log('Source IP:', req.ip || req.connection.remoteAddress);
    console.log('User-Agent:', req.get('User-Agent'));
    console.log('=============================');
    
    const { member_id, coupon_id, request_token } = req.body;
    
    // Use coupon_id as the reference_id
    const referenceId = coupon_id || "";
    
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