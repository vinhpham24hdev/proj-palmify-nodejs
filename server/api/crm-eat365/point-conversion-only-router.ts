import express from 'express';
import { handlePointConversionPolicyGet } from './point-conversion-policy';
import { getMemberPointData, reducePointBalance, addMemberPoints } from './point-simulation';

const router = express.Router();

// Shared validation function for point conversion
function validatePointConversion(point: number) {
  const minimum_point_required = 500;
  const maximum_point_redeemable = 5000;
  const multiplier = 100;

  // Check minimum
  if (point < minimum_point_required) {
    return { isValid: false, error: `${point} is below minimum required ${minimum_point_required}` };
  }

  // Check maximum
  if (point > maximum_point_redeemable) {
    return { isValid: false, error: `${point} exceeds maximum redeemable ${maximum_point_redeemable}` };
  }

  // Check if point is a valid multiple of the multiplier (100), not minimum_point_required
  if (point % multiplier !== 0) {
    return { isValid: false, error: `${point} is not a valid redemption amount. Valid amounts are multiples of ${multiplier}` };
  }

  return { isValid: true, error: null };
}

// Shared calculation function
function calculatePointConversion(point: number) {
  const multiplier = 100;
  return Math.floor(point / multiplier);
}

// Point conversion policy and rollback endpoints
// POST /policy/get (mounted at /point-conversion)
router.post('/policy/get', handlePointConversionPolicyGet);

// POST /rollback - Rollback point redemption
router.post('/rollback', async (req, res) => {
  try {
    // Log URL and request body
    console.log(`=== POINT CONVERSION ROLLBACK REQUEST ===`);
    console.log(`URL: ${req.protocol}://${req.get('host')}${req.originalUrl}`);
    console.log(`Body:`, JSON.stringify(req.body, null, 2));
    console.log(`=========================================`);

    const { member_id, reference_id } = req.body;

    // Validate required fields
    if (!member_id || !reference_id) {
      const errorResponse = {
        message_code: 3001 // Validation error
      };
      console.log(`Point rollback validation failed: Missing required fields`);
      console.log(`Response:`, JSON.stringify(errorResponse, null, 2));
      return res.status(200).json(errorResponse);
    }

    // Check if member exists in simulation system
    const memberPointData = getMemberPointData(member_id);
    if (!memberPointData) {
      const errorResponse = {
        message_code: 3002 // Member not found
      };
      console.log(`Point rollback failed: Member ${member_id} not found in simulation system`);
      console.log(`Response:`, JSON.stringify(errorResponse, null, 2));
      return res.status(200).json(errorResponse);
    }

    // For rollback, we need to extract the point amount from the reference_id or use a default
    // Since reference_id format is PCR{timestamp}{randomChars}, we'll use a default rollback of 500 points
    // In a real system, you'd store the original transaction details
    const defaultRollbackPoints = 500;

    // Add points back to member (rollback the redemption)
    const pointAdded = addMemberPoints(member_id, defaultRollbackPoints);
    if (!pointAdded) {
      const errorResponse = {
        message_code: 3004 // Point addition failed
      };
      console.log(`Point rollback failed for member ${member_id}`);
      console.log(`Response:`, JSON.stringify(errorResponse, null, 2));
      return res.status(200).json(errorResponse);
    }

    console.log(`Point rollback: Added ${defaultRollbackPoints} points back to member ${member_id} for reference ${reference_id}`);

    const response = {
      message_code: 0
    };

    console.log(`Response:`, JSON.stringify(response, null, 2));
    res.status(200).json(response);

  } catch (error) {
    console.error('Point rollback error:', error);
    
    const errorResponse = {
      message_code: 1 // System error
    };
    
    console.log(`Response:`, JSON.stringify(errorResponse, null, 2));
    res.status(500).json(errorResponse);
  }
});

// POST /preview - Preview point conversion
router.post('/preview', async (req, res) => {
  try {
    // Log URL and request body
    console.log(`=== POINT CONVERSION PREVIEW REQUEST ===`);
    console.log(`URL: ${req.protocol}://${req.get('host')}${req.originalUrl}`);
    console.log(`Body:`, JSON.stringify(req.body, null, 2));
    console.log(`=======================================`);
    
    const { member_id, point = 0, sub_total = 0, service_charge = 0, order_surcharge = 0, discount = 0 } = req.body;
    
    // Validate point amount using shared validation function
    const validation = validatePointConversion(point);
    if (!validation.isValid) {
      const errorResponse = {
        message_code: 3001
      };
      console.log(`Point validation failed: ${validation.error}`);
      console.log(`Response:`, JSON.stringify(errorResponse, null, 2));
      return res.status(200).json(errorResponse);
    }
    
    // Calculate the converted amount using shared function
    const amount = calculatePointConversion(point);
    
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
    
    // Validate point amount using shared validation function
    const validation = validatePointConversion(point);
    if (!validation.isValid) {
      const errorResponse = {
        message_code: 3001
      };
      console.log(`Point validation failed: ${validation.error}`);
      console.log(`Response:`, JSON.stringify(errorResponse, null, 2));
      return res.status(200).json(errorResponse);
    }
    
    // Check if member has sufficient points in simulation system
    const memberPointData = getMemberPointData(member_id);
    if (!memberPointData) {
      const errorResponse = {
        message_code: 3002 // Member not found
      };
      console.log(`Point validation failed: Member ${member_id} not found in simulation system`);
      console.log(`Response:`, JSON.stringify(errorResponse, null, 2));
      return res.status(200).json(errorResponse);
    }

    if (memberPointData.point_balance < point) {
      const errorResponse = {
        message_code: 3003 // Insufficient points
      };
      console.log(`Point validation failed: Member ${member_id} has insufficient points. Balance: ${memberPointData.point_balance}, Required: ${point}`);
      console.log(`Response:`, JSON.stringify(errorResponse, null, 2));
      return res.status(200).json(errorResponse);
    }

    // Reduce points in simulation system
    const pointReduced = reducePointBalance(member_id, point);
    if (!pointReduced) {
      const errorResponse = {
        message_code: 3004 // Point reduction failed
      };
      console.log(`Point reduction failed for member ${member_id}`);
      console.log(`Response:`, JSON.stringify(errorResponse, null, 2));
      return res.status(200).json(errorResponse);
    }

    // Calculate the converted amount using shared function
    const amount = calculatePointConversion(point);
    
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
      message_code: 1
    };
    
    // Log error response
    console.log(`Response:`, JSON.stringify(errorResponse, null, 2));
    
    res.status(500).json(errorResponse);
  }
});

export default router;