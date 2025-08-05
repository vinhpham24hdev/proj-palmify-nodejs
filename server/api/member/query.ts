import express from 'express';
import { db } from '../../db';
import { customers, membershipLevels, discounts } from '../../../shared/schema';
import { eq, and, or } from 'drizzle-orm';
import { requireAuth } from '../../middleware/auth';

const router = express.Router();

// POST /api/member/query - Query member by phone number or member ID
router.post<{}, any, any, any>('/query', requireAuth, async (req, res) => {
  try {
    const { identifier_type, identifier } = req.body;

    // Validate request body
    if (!identifier_type || !identifier) {
      return res.status(400).json({
        message_code: 1,
        message: "Validation failed",
        error_message: "identifier_type and identifier are required fields"
      });
    }

    if (!['phone_number', 'member_id'].includes(identifier_type)) {
      return res.status(400).json({
        message_code: 1,
        message: "Validation failed", 
        error_message: "identifier_type must be 'phone_number' or 'member_id'"
      });
    }

    // Search for customer based on identifier type
    let customer;
    if (identifier_type === 'phone_number') {
      const customerResult = await db
        .select()
        .from(customers)
        .where(eq(customers.phone, identifier))
        .limit(1);
      customer = customerResult[0];
    } else if (identifier_type === 'member_id') {
      const customerResult = await db
        .select()
        .from(customers)
        .where(eq(customers.id, identifier))
        .limit(1);
      customer = customerResult[0];
    }

    if (!customer) {
      return res.status(404).json({
        message_code: 2,
        message: "Member not found",
        error_message: "No member found with the provided identifier"
      });
    }

    // Get membership level details
    let membershipLevel = null;
    if (customer.membershipLevel) {
      const levelResult = await db
        .select()
        .from(membershipLevels)
        .where(eq(membershipLevels.name, customer.membershipLevel))
        .limit(1);
      membershipLevel = levelResult[0];
    }

    // For now, use accumulated points from customer table - could be extended with transactions
    const totalAccumulatedPoints = customer.accumulatedPoints || 0;

    // Get active coupons/discounts for the customer
    const customerDiscounts = await db
      .select()
      .from(discounts)
      .where(eq(discounts.isActive, true));

    // Format response according to the specified structure
    const response = {
      member: {
        phone_number: customer.phone || "",
        member_id: customer.id || "",
        accumulated_points: totalAccumulatedPoints,
        point_balance: customer.points || 0,
        credit: 0, // Credit system not implemented in current schema
        first_name: customer.firstName || "",
        last_name: customer.lastName || "",
        remarks: "", // Notes field not in current schema
        date_of_birth: customer.birthDate || "",
        gender: customer.gender === 'male' ? 'M' : customer.gender === 'female' ? 'F' : 'U',
        extra_information: [], // Could be extended based on customer metadata
        coupon_list: customerDiscounts.map(discount => ({
          coupon_id: discount.id.toString(),
          name: {
            default: discount.name,
            tc: discount.name,
            sc: discount.name,
            en: discount.name
          },
          offer_list: [
            {
              offer_type: discount.type === 'percentage' ? 1 : 2,
              discount_percentage: discount.type === 'percentage' ? discount.value : null,
              discount_amount: discount.type === 'fixed_amount' ? discount.value : null,
              product_code_list: [] // Could be populated based on discount.applicableProductIds
            }
          ],
          condition_list: [
            {
              condition_type: 1,
              quantity: 0,
              total_price: discount.minimumOrderAmount,
              product_code_list: [],
              min_party_size: 0,
              has_max_party_size: false,
              max_party_size: 0
            }
          ],
          is_dine_in_supported: true,
          is_pick_up_supported: true,
          is_delivery_supported: true,
          is_verification_code_supported: false,
          is_referring_store_defined_discount: false,
          discount_code: discount.code || "",
          has_end_time: !!discount.validUntil,
          end_time: discount.validUntil ? new Date(discount.validUntil).getTime() : 0,
          override_end_time: false
        })),
        member_plan: membershipLevel ? {
          name: {
            default: membershipLevel.name,
            tc: membershipLevel.name,
            sc: membershipLevel.name,
            en: membershipLevel.name
          },
          discount_off: membershipLevel.discountPercentage,
          non_discountable_product_code_list: [],
          code: membershipLevel.name.toLowerCase().replace(/\s+/g, '_')
        } : null
      },
      metadata: {
        name_of_point: "Points",
        name_of_accumulated_point: "Total Points Earned",
        name_of_credit: "Store Credit"
      },
      message_code: 0,
      message: "Success",
      error_message: ""
    };

    res.json(response);

  } catch (error) {
    console.error('Member query error:', error);
    res.status(500).json({
      message_code: 3,
      message: "Internal server error",
      error_message: "An error occurred while querying member information"
    });
  }
});

export default router;