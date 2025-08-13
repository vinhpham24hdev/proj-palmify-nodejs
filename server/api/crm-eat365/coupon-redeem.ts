import express from 'express';
import { markCouponAsRedeemed, isCouponRedeemed } from './coupon-simulation';

const router = express.Router();

// POST /coupon/redeem - Redeem coupon
router.post('/redeem', async (req, res) => {
  try {
    // Log URL and request body
    console.log(`=== COUPON REDEEM REQUEST ===`);
    console.log(`URL: ${req.protocol}://${req.get('host')}${req.originalUrl}`);
    console.log(`Body:`, JSON.stringify(req.body, null, 2));
    console.log(`=============================`);
    
    const { member_id, coupon_id, request_token } = req.body;
    
    // Use coupon_id as the reference_id
    const referenceId = coupon_id || "";
    
    // Check if coupon is already redeemed
    if (member_id && coupon_id && isCouponRedeemed(member_id, coupon_id)) {
      // Return 200 status but with message_code 2001 for already redeemed coupon
      const response = {
        reference_id: referenceId,
        message_code: 2001,
        error_message: "Coupon is redeemed"
      };
      
      // Log response
      console.log(`Response:`, JSON.stringify(response, null, 2));
      
      return res.json(response);
    }
    
    // Mark coupon as redeemed in simulation
    if (member_id && coupon_id) {
      markCouponAsRedeemed(member_id, coupon_id);
    }
    
    // Return success response
    const response = {
      reference_id: referenceId,
      message_code: 0,
      error_message: ""
    };

    // Log response
    console.log(`Response:`, JSON.stringify(response, null, 2));
    
    res.json(response);

  } catch (error) {
    console.error('Coupon redeem error:', error);
    
    // Return error response
    const errorResponse = {
      reference_id: "",
      message_code: 1,
      error_message: "An error occurred while redeeming coupon"
    };
    
    // Log error response
    console.log(`Response:`, JSON.stringify(errorResponse, null, 2));
    
    res.status(500).json(errorResponse);
  }
});

export default router;