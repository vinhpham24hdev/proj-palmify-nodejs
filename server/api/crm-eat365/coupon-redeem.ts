import express from 'express';
import { db } from '../../db';
import { customers, customerMemberships } from '../../../shared/schema';
import { eq, sql } from 'drizzle-orm';

const router = express.Router();

// Valid coupon IDs that exist in the system
const VALID_COUPON_IDS = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"];

// POST /coupon/redeem - Redeem coupon
router.post('/redeem', async (req, res) => {
  try {
    // Log request body for debugging
    console.log('Coupon redeem request body:', JSON.stringify(req.body, null, 2));
    
    const { member_id, coupon_id, request_token } = req.body;

    // Validate required fields
    if (!member_id || !coupon_id || !request_token) {
      return res.json({
        reference_id: "",
        message_code: 1,
        error_message: "Missing required fields: member_id, coupon_id, request_token"
      });
    }

    // Check if coupon_id is valid
    if (!VALID_COUPON_IDS.includes(coupon_id)) {
      return res.json({
        reference_id: "",
        message_code: 1000, // Coupon not exist error code
        error_message: "Coupon is not exist"
      });
    }

    // Validate member exists
    let customer = null;
    let customerMembership = null;

    // Try to find member by membership number first
    const membershipResult = await db
      .select({
        customer: customers,
        membership: customerMemberships
      })
      .from(customerMemberships)
      .innerJoin(customers, eq(customerMemberships.customerId, customers.id))
      .where(eq(customerMemberships.membershipNumber, member_id))
      .limit(1);

    if (membershipResult[0]) {
      customer = membershipResult[0].customer;
      customerMembership = membershipResult[0].membership;
    } else {
      // Try to find by customer ID as fallback
      const customerResult = await db
        .select()
        .from(customers)
        .where(eq(customers.id, member_id))
        .limit(1);

      if (customerResult[0]) {
        customer = customerResult[0];
      }
    }

    if (!customer) {
      return res.json({
        reference_id: "",
        message_code: 2000, // Member not found error code
        error_message: "Member not found"
      });
    }

    // Use coupon_id as the reference_id for successful redemption
    const referenceId = coupon_id;
    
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
      message_code: 3,
      error_message: "An error occurred while redeeming coupon"
    };
    
    res.status(500).json(errorResponse);
  }
});

export default router;