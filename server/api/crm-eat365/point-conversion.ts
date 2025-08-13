import express from 'express';
import { getMemberPointData, reducePointBalance, addMemberPoints, recordPointTransaction, getPointTransaction, markTransactionRolledBack } from './point-simulation';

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

  // Check if point is a valid multiple of the multiplier (100)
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

// POST /policy/get - Get point conversion policy
router.post('/policy/get', async (req, res) => {
  try {
    console.log(`=== POINT CONVERSION POLICY REQUEST ===`);
    console.log(`URL: ${req.protocol}://${req.get('host')}${req.originalUrl}`);
    console.log(`Body:`, JSON.stringify(req.body, null, 2));
    console.log(`======================================`);

    const response = {
      minimum_point_required: 500,
      maximum_point_redeemable: 5000,
      multiplier: 100,
      conversion_rate: 0.01, // 100 points = 1 amount unit
      message_code: 0
    };

    console.log(`Response:`, JSON.stringify(response, null, 2));
    res.status(200).json(response);

  } catch (error) {
    console.error('Point conversion policy error:', error);
    const errorResponse = {
      message_code: 1
    };
    console.log(`Response:`, JSON.stringify(errorResponse, null, 2));
    res.status(500).json(errorResponse);
  }
});

// POST /preview - Preview point conversion
router.post('/preview', async (req, res) => {
  try {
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
    
    // Calculate amount without deducting points (preview only)
    const amount = calculatePointConversion(point);
    
    const response = {
      amount,
      message_code: 0
    };
    
    console.log(`Response:`, JSON.stringify(response, null, 2));
    res.status(200).json(response);

  } catch (error) {
    console.error('Point conversion preview error:', error);
    const errorResponse = {
      message_code: 1
    };
    console.log(`Response:`, JSON.stringify(errorResponse, null, 2));
    res.status(500).json(errorResponse);
  }
});

// POST /redeem - Redeem points for amount
router.post('/redeem', async (req, res) => {
  try {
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
    
    // Record the transaction for potential rollback
    recordPointTransaction(reference_id, member_id, point);
    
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

// POST /rollback - Rollback point redemption
router.post('/rollback', async (req, res) => {
  try {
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

    // Get the original transaction details
    const transaction = getPointTransaction(reference_id);
    if (!transaction) {
      const errorResponse = {
        message_code: 3005 // Transaction not found
      };
      console.log(`Point rollback failed: Transaction ${reference_id} not found`);
      console.log(`Response:`, JSON.stringify(errorResponse, null, 2));
      return res.status(200).json(errorResponse);
    }

    // Verify member_id matches the transaction
    if (transaction.member_id !== member_id) {
      const errorResponse = {
        message_code: 3006 // Member ID mismatch
      };
      console.log(`Point rollback failed: Member ID mismatch. Transaction: ${transaction.member_id}, Request: ${member_id}`);
      console.log(`Response:`, JSON.stringify(errorResponse, null, 2));
      return res.status(200).json(errorResponse);
    }

    // Check if transaction is already rolled back
    if (transaction.status === 'rolled_back') {
      const errorResponse = {
        message_code: 3007 // Already rolled back
      };
      console.log(`Point rollback failed: Transaction ${reference_id} already rolled back`);
      console.log(`Response:`, JSON.stringify(errorResponse, null, 2));
      return res.status(200).json(errorResponse);
    }

    // Add points back to member (rollback the redemption)
    const pointAdded = addMemberPoints(member_id, transaction.points_redeemed);
    if (!pointAdded) {
      const errorResponse = {
        message_code: 3004 // Point addition failed
      };
      console.log(`Point rollback failed for member ${member_id}`);
      console.log(`Response:`, JSON.stringify(errorResponse, null, 2));
      return res.status(200).json(errorResponse);
    }

    // Mark transaction as rolled back
    markTransactionRolledBack(reference_id);

    console.log(`Point rollback: Added ${transaction.points_redeemed} points back to member ${member_id} for reference ${reference_id}`);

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

export default router;