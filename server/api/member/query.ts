import express from 'express';
import { db } from '../../db';
import { customers, membershipLevels, discounts, customerMemberships } from '../../../shared/schema';
import { eq } from 'drizzle-orm';
import { 
  MemberQueryRequest, 
  MemberQueryResponse, 
  MemberQueryErrorResponse,
  memberQueryRequestSchema,
  Member,
  Coupon,
  LocalizedName,
  MemberPlan
} from '../../../types/member';

const router = express.Router();

// POST /api/member/query - Query member by phone number or member ID
router.post<{}, MemberQueryResponse | MemberQueryErrorResponse, MemberQueryRequest>('/query', async (req, res) => {
  try {
    // Log headers for debugging
    const authorization = req.headers.authorization;
    const sid = req.headers.sid;
    console.log('Member query request headers:', {
      authorization: authorization ? `Bearer ${authorization.substring(0, 20)}...` : 'None',
      sid: sid || 'None'
    });

    // Validate request body
    const validationResult = memberQueryRequestSchema.safeParse(req.body);
    if (!validationResult.success) {
      console.log('Validation failed:', validationResult.error.errors);
      return res.status(400).json({
        message_code: 1,
        message: "Validation failed",
        error_message: "Invalid request format. Required: identifier_type ('phone_number' or 'member_id') and identifier (string)"
      });
    }

    const { identifier_type, identifier } = validationResult.data;
    console.log('Member query request:', { identifier_type, identifier });



    // Search for customer based on identifier type
    let customer;
    if (identifier_type === 'phone_number') {
      const customerResult = await db
        .select()
        .from(customers)
        .where(eq(customers.phone, identifier))
        .limit(1);
      customer = customerResult[0];
    } else {
      // Search by membership number in customer_memberships table
      const membershipResult = await db
        .select({
          customer: customers,
          membership: customerMemberships
        })
        .from(customerMemberships)
        .innerJoin(customers, eq(customerMemberships.customerId, customers.id))
        .where(eq(customerMemberships.membershipNumber, identifier))
        .limit(1);
      
      if (membershipResult[0]) {
        customer = membershipResult[0].customer;
      }
    }

    if (!customer) {
      return res.status(404).json({
        message_code: 2,
        message: "Member not found",
        error_message: "No member found with the provided identifier"
      });
    }

    // Get membership level details - customer table doesn't have membershipLevel field
    // Using a default Bronze level for now
    const membershipLevel = await db
      .select()
      .from(membershipLevels)
      .where(eq(membershipLevels.name, 'Bronze'))
      .limit(1)
      .then(results => results[0] || null);

    // Calculate accumulated points - using totalSpent as proxy for accumulated points
    const totalAccumulatedPoints = Math.floor(customer.totalSpent * 10); // 10 points per dollar spent

    // Get active coupons/discounts for the customer
    const customerDiscounts = await db
      .select()
      .from(discounts)
      .where(eq(discounts.isActive, true));

    // Helper function to create localized name
    const createLocalizedName = (name: string): LocalizedName => ({
      default: name,
      tc: name,
      sc: name,
      en: name
    });

    // Format coupons
    const couponList: Coupon[] = customerDiscounts.map(discount => ({
      coupon_id: discount.id.toString(),
      name: createLocalizedName(discount.name),
      offer_list: [
        {
          offer_type: discount.type === 'percentage' ? 1 : 2,
          discount_percentage: discount.type === 'percentage' ? discount.value : null,
          discount_amount: discount.type === 'fixed_amount' ? discount.value : null,
          product_code_list: []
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
      has_end_time: !!discount.expiresAt,
      end_time: discount.expiresAt ? new Date(discount.expiresAt).getTime() : 0,
      override_end_time: false
    }));

    // Format member plan
    const memberPlan: MemberPlan | null = membershipLevel ? {
      name: createLocalizedName(membershipLevel.name),
      discount_off: membershipLevel.discountPercentage,
      non_discountable_product_code_list: [],
      code: membershipLevel.name.toLowerCase().replace(/\s+/g, '_')
    } : null;

    // Calculate birth date string from individual fields
    const birthDate = customer.birthYear && customer.birthMonth && customer.birthDay
      ? `${customer.birthYear}-${customer.birthMonth.toString().padStart(2, '0')}-${customer.birthDay.toString().padStart(2, '0')}`
      : "";

    // Format member data
    const member: Member = {
      phone_number: customer.phone || "",
      member_id: customer.id,
      accumulated_points: totalAccumulatedPoints,
      point_balance: totalAccumulatedPoints, // Using same value as accumulated for now
      credit: 0,
      first_name: customer.firstName,
      last_name: customer.lastName,
      remarks: "",
      date_of_birth: birthDate,
      gender: customer.gender === 'male' ? 'M' : customer.gender === 'female' ? 'F' : 'U',
      extra_information: [],
      coupon_list: couponList,
      member_plan: memberPlan
    };

    // Format response according to the specified structure
    const response: MemberQueryResponse = {
      member,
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
    const errorResponse: MemberQueryErrorResponse = {
      message_code: 3,
      message: "Internal server error",
      error_message: "An error occurred while querying member information"
    };
    res.status(500).json(errorResponse);
  }
});

export default router;