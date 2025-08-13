import express from 'express';
import { handlePointConversionPolicyGet } from './point-conversion-policy';

const router = express.Router();

// Only mount point conversion policy route - NO redeem/rollback endpoints
// POST /policy/get (mounted at /point-conversion)
router.post('/policy/get', handlePointConversionPolicyGet);

// POST /preview - Preview point conversion
router.post('/preview', async (req, res) => {
  try {
    // Log URL and request body
    console.log(`=== POINT CONVERSION PREVIEW REQUEST ===`);
    console.log(`URL: ${req.protocol}://${req.get('host')}${req.originalUrl}`);
    console.log(`Body:`, JSON.stringify(req.body, null, 2));
    console.log(`=======================================`);
    
    const { member_id, point = 0, sub_total = 0, service_charge = 0, order_surcharge = 0, discount = 0 } = req.body;
    
    // Calculate the converted amount based on the multiplier from policy (100 points = 1 unit)
    // Using the hardcoded multiplier of 100 from the policy endpoint
    const amount = Math.floor(point / 100);
    
    // Return success response
    const response = {
      amount,
      message_code: 0
    };

    // Log response
    console.log(`Response:`, JSON.stringify(response, null, 2));
    
    res.json(response);

  } catch (error) {
    console.error('Point conversion preview error:', error);
    
    // Return error response
    const errorResponse = {
      amount: 0,
      message_code: 1
    };
    
    // Log error response
    console.log(`Response:`, JSON.stringify(errorResponse, null, 2));
    
    res.status(500).json(errorResponse);
  }
});

// POST /redeem - Redeem points for amount
router.post('/redeem', async (req, res) => {
  try {
    // Log URL and request body
    console.log(`=== POINT CONVERSION REDEEM REQUEST ===`);
    console.log(`URL: ${req.protocol}://${req.get('host')}${req.originalUrl}`);
    console.log(`Body:`, JSON.stringify(req.body, null, 2));
    console.log(`=======================================`);
    
    const { 
      member_id, 
      request_token, 
      point = 0, 
      sub_total = 0, 
      service_charge = 0, 
      order_surcharge = 0, 
      discount = 0 
    } = req.body;
    
    // Hardcoded policy values (same as policy endpoint)
    const minimum_point_required = 500;
    const maximum_point_redeemable = 5000;
    const multiplier = 100;
    
    // Validate point amount
    if (point < minimum_point_required) {
      const errorResponse = {
        amount: 0,
        reference_id: "",
        message_code: 3001
      };
      console.log(`Point validation failed: ${point} is below minimum required ${minimum_point_required}`);
      console.log(`Response:`, JSON.stringify(errorResponse, null, 2));
      return res.status(200).json(errorResponse);
    }
    
    if (point > maximum_point_redeemable) {
      const errorResponse = {
        amount: 0,
        reference_id: "",
        message_code: 3001
      };
      console.log(`Point validation failed: ${point} exceeds maximum redeemable ${maximum_point_redeemable}`);
      console.log(`Response:`, JSON.stringify(errorResponse, null, 2));
      return res.status(200).json(errorResponse);
    }
    
    // Check if point is a valid multiple of minimum_point_required
    if ((point - minimum_point_required) % minimum_point_required !== 0) {
      const errorResponse = {
        amount: 0,
        reference_id: "",
        message_code: 3001
      };
      console.log(`Point validation failed: ${point} is not a valid redemption amount. Valid amounts are multiples of ${minimum_point_required} starting from ${minimum_point_required}`);
      console.log(`Response:`, JSON.stringify(errorResponse, null, 2));
      return res.status(200).json(errorResponse);
    }
    
    // Calculate the converted amount based on the multiplier from policy
    const amount = Math.floor(point / multiplier);
    
    // Generate a unique reference ID for this redemption
    const reference_id = `PCR${Date.now()}${Math.random().toString(36).substr(2, 5).toUpperCase()}`;
    
    // Return success response
    const response = {
      amount,
      reference_id,
      message_code: 0
    };

    console.log(`Point conversion redeem: Member ${member_id} redeemed ${point} points for ${amount} amount units`);
    console.log(`Response:`, JSON.stringify(response, null, 2));
    
    res.json(response);

  } catch (error) {
    console.error('Point conversion redeem error:', error);
    
    // Return error response
    const errorResponse = {
      amount: 0,
      reference_id: "",
      message_code: 1
    };
    
    // Log error response
    console.log(`Response:`, JSON.stringify(errorResponse, null, 2));
    
    res.status(500).json(errorResponse);
  }
});

export default router;