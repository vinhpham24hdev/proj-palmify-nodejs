import express from 'express';
import { getMemberPointData, addMemberPoints } from './point-simulation';

const router = express.Router();

// POST /point-rollback - Rollback point redemption (restore points to member)
router.post('/rollback', async (req, res) => {
  try {
    // Log URL and request body
    console.log(`=== POINT ROLLBACK REQUEST ===`);
    console.log(`URL: ${req.protocol}://${req.get('host')}${req.originalUrl}`);
    console.log(`Body:`, JSON.stringify(req.body, null, 2));
    console.log(`==============================`);

    const { member_id, reference_id, point } = req.body;

    // Validate required fields
    if (!member_id || !reference_id || !point) {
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

    // Validate point amount (same rules as redemption)
    const minimum_point_required = 500;
    const maximum_point_redeemable = 5000;
    const multiplier = 100;

    if (point < minimum_point_required || point > maximum_point_redeemable || point % multiplier !== 0) {
      const errorResponse = {
        message_code: 3001 // Invalid point amount
      };
      console.log(`Point rollback validation failed: Invalid point amount ${point}`);
      console.log(`Response:`, JSON.stringify(errorResponse, null, 2));
      return res.status(200).json(errorResponse);
    }

    // Add points back to member (rollback the redemption)
    const pointAdded = addMemberPoints(member_id, point);
    if (!pointAdded) {
      const errorResponse = {
        message_code: 3004 // Point addition failed
      };
      console.log(`Point rollback failed for member ${member_id}`);
      console.log(`Response:`, JSON.stringify(errorResponse, null, 2));
      return res.status(200).json(errorResponse);
    }

    console.log(`Point rollback: Added ${point} points back to member ${member_id} for reference ${reference_id}`);

    const response = {
      reference_id,
      message_code: 0,
      error_message: ""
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