import express from 'express';
import { db } from '../../db';
import { customers, membershipLevels, discounts, customerMemberships } from '../../../shared/schema';
import { eq, sql } from 'drizzle-orm';
import { 
  MemberQueryRequest, 
  MemberQueryResponse, 
  MemberQueryErrorResponse,
  memberQueryRequestSchema,
  Member,
  Coupon,
  CouponOffer,
  LocalizedName,
  MemberPlan,
  MemberOffer
} from '../../../types/member';

const router = express.Router();

// POST /member/query - Query member by phone number or member ID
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
    let customerMembership = null;
    
    if (identifier_type === 'phone_number') {
      // First try exact match
      let customerResult = await db
        .select()
        .from(customers)
        .where(eq(customers.phone, identifier))
        .limit(1);
      
      // If no exact match, try normalized search (remove spaces, hyphens, etc.)
      if (customerResult.length === 0) {
        const normalizedIdentifier = identifier.replace(/[\s\-\(\)]/g, '');
        customerResult = await db
          .select()
          .from(customers)  
          .where(sql`REPLACE(REPLACE(REPLACE(REPLACE(${customers.phone}, ' ', ''), '-', ''), '(', ''), ')', '') = ${normalizedIdentifier}`)
          .limit(1);
      }
      
      customer = customerResult[0];
      
      // Get customer membership if exists
      if (customer) {
        const membershipResult = await db
          .select()
          .from(customerMemberships)
          .where(eq(customerMemberships.customerId, customer.id))
          .limit(1);
        customerMembership = membershipResult[0] || null;
      }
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
        customerMembership = membershipResult[0].membership;
      }
    }

    if (!customer) {
      return res.status(200).json({
        message_code: 1000,
        message: "success",
        error_message: "not found member"
      });
    }

    // Get membership level details from customer_memberships table
    let membershipLevel = null;
    if (customerMembership) {
      const levelResult = await db
        .select()
        .from(membershipLevels)
        .where(eq(membershipLevels.id, customerMembership.membershipLevelId))
        .limit(1);
      membershipLevel = levelResult[0] || null;
    }

    // Calculate accumulated points - using totalSpent as proxy for accumulated points
    const totalAccumulatedPoints = Math.floor(customer.totalSpent * 10); // 10 points per dollar spent

    // Helper function to create localized name
    const createLocalizedName = (name: string): LocalizedName => ({
      default: name,
      tc: name,
      sc: name,
      en: name
    });

    // Create coupon_list with 8 coupons matching the coupon setup table
    const couponList: Coupon[] = [
      {
        coupon_id: "COUPON_I",
        name: {
          default: "10% Whole Bill Discount",
          tc: "全單10%折扣",
          sc: "全单10%折扣",
          en: "10% Whole Bill Discount"
        },
        offer_list: [
          {
            offer_type: 1,
            discount_percentage: 10.0,
            discount_amount: null,
            product_code_list: null
          }
        ],
        condition_list: [],
        is_dine_in_supported: true,
        is_pick_up_supported: true,
        is_delivery_supported: true,
        is_verification_code_supported: false,
        is_referring_store_defined_discount: false,
        discount_code: "WHOLE10",
        has_end_time: false,
        end_time: 0,
        override_end_time: false
      },
      {
        coupon_id: "COUPON_II",
        name: {
          default: "15% Whole Bill Discount",
          tc: "全單15%折扣",
          sc: "全单15%折扣",
          en: "15% Whole Bill Discount"
        },
        offer_list: [
          {
            offer_type: 1,
            discount_percentage: 15.0,
            discount_amount: null,
            product_code_list: null
          }
        ],
        condition_list: [],
        is_dine_in_supported: true,
        is_pick_up_supported: true,
        is_delivery_supported: true,
        is_verification_code_supported: false,
        is_referring_store_defined_discount: false,
        discount_code: "WHOLE15",
        has_end_time: false,
        end_time: 0,
        override_end_time: false
      },
      {
        coupon_id: "COUPON_III",
        name: {
          default: "$20 Whole Bill Discount",
          tc: "全單$20折扣",
          sc: "全单$20折扣",
          en: "$20 Whole Bill Discount"
        },
        offer_list: [
          {
            offer_type: 2,
            discount_percentage: null,
            discount_amount: 20.0,
            product_code_list: null
          }
        ],
        condition_list: [],
        is_dine_in_supported: true,
        is_pick_up_supported: true,
        is_delivery_supported: true,
        is_verification_code_supported: false,
        is_referring_store_defined_discount: false,
        discount_code: "AMOUNT20",
        has_end_time: false,
        end_time: 0,
        override_end_time: false
      },
      {
        coupon_id: "COUPON_IV",
        name: {
          default: "$25 Whole Bill Discount",
          tc: "全單$25折扣",
          sc: "全单$25折扣",
          en: "$25 Whole Bill Discount"
        },
        offer_list: [
          {
            offer_type: 2,
            discount_percentage: null,
            discount_amount: 25.0,
            product_code_list: null
          }
        ],
        condition_list: [],
        is_dine_in_supported: true,
        is_pick_up_supported: true,
        is_delivery_supported: true,
        is_verification_code_supported: false,
        is_referring_store_defined_discount: false,
        discount_code: "AMOUNT25",
        has_end_time: false,
        end_time: 0,
        override_end_time: false
      },
      {
        coupon_id: "COUPON_V",
        name: {
          default: "20% Item Discount",
          tc: "商品20%折扣",
          sc: "商品20%折扣",
          en: "20% Item Discount"
        },
        offer_list: [
          {
            offer_type: 3,
            discount_percentage: 20.0,
            discount_amount: null,
            product_code_list: ["000001"]
          }
        ],
        condition_list: [],
        is_dine_in_supported: true,
        is_pick_up_supported: true,
        is_delivery_supported: true,
        is_verification_code_supported: false,
        is_referring_store_defined_discount: false,
        discount_code: "ITEM20",
        has_end_time: false,
        end_time: 0,
        override_end_time: false
      },
      {
        coupon_id: "COUPON_VI",
        name: {
          default: "25% Item Discount",
          tc: "商品25%折扣",
          sc: "商品25%折扣",
          en: "25% Item Discount"
        },
        offer_list: [
          {
            offer_type: 3,
            discount_percentage: 25.0,
            discount_amount: null,
            product_code_list: ["000001"]
          }
        ],
        condition_list: [],
        is_dine_in_supported: true,
        is_pick_up_supported: true,
        is_delivery_supported: true,
        is_verification_code_supported: false,
        is_referring_store_defined_discount: false,
        discount_code: "ITEM25",
        has_end_time: false,
        end_time: 0,
        override_end_time: false
      },
      {
        coupon_id: "COUPON_VII",
        name: {
          default: "$10 Item Discount",
          tc: "商品$10折扣",
          sc: "商品$10折扣",
          en: "$10 Item Discount"
        },
        offer_list: [
          {
            offer_type: 4,
            discount_percentage: null,
            discount_amount: 10.0,
            product_code_list: ["000001", "000002"]
          }
        ],
        condition_list: [],
        is_dine_in_supported: true,
        is_pick_up_supported: true,
        is_delivery_supported: true,
        is_verification_code_supported: false,
        is_referring_store_defined_discount: false,
        discount_code: "ITEMAMT10",
        has_end_time: false,
        end_time: 0,
        override_end_time: false
      },
      {
        coupon_id: "COUPON_VIII",
        name: {
          default: "Free Item",
          tc: "免費商品",
          sc: "免费商品",
          en: "Free Item"
        },
        offer_list: [
          {
            offer_type: 5,
            discount_percentage: null,
            discount_amount: null,
            product_code_list: ["000001"]
          }
        ],
        condition_list: [],
        is_dine_in_supported: true,
        is_pick_up_supported: true,
        is_delivery_supported: true,
        is_verification_code_supported: false,
        is_referring_store_defined_discount: false,
        discount_code: "FREEITEM",
        has_end_time: false,
        end_time: 0,
        override_end_time: false
      }
    ];

    // Create offer_list with data matching the coupon setup image
    const offerList: MemberOffer[] = [
      {
        offer_type: 1, // Coupon I - Percentage Discount on Whole Bill
        discount_percentage: 10.0,
        discount_amount: null,
        product_code_list: null
      },
      {
        offer_type: 1, // Coupon II - Percentage Discount on Whole Bill
        discount_percentage: 15.0,
        discount_amount: null,
        product_code_list: null
      },
      {
        offer_type: 2, // Coupon III - Amount Discount on Whole Bill
        discount_percentage: null,
        discount_amount: 20.0,
        product_code_list: null
      },
      {
        offer_type: 2, // Coupon IV - Amount Discount on Whole Bill
        discount_percentage: null,
        discount_amount: 25.0,
        product_code_list: null
      },
      {
        offer_type: 3, // Coupon V - Percentage Discount on Item
        discount_percentage: 20.0,
        discount_amount: null,
        product_code_list: ["000001"]
      },
      {
        offer_type: 3, // Coupon VI - Percentage Discount on Item
        discount_percentage: 25.0,
        discount_amount: null,
        product_code_list: ["000001"]
      },
      {
        offer_type: 4, // Coupon VII - Amount Discount on Item
        discount_percentage: null,
        discount_amount: 10.0,
        product_code_list: ["000001", "000002"]
      },
      {
        offer_type: 5, // Coupon VIII - Free Items
        discount_percentage: null,
        discount_amount: null,
        product_code_list: ["000001"]
      }
    ];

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
      phone_number: (customer.phone || "").replace(/[\s\-\(\)]/g, ''), // Remove spaces and formatting
      member_id: customerMembership?.membershipNumber || customer.id,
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
      member_plan: memberPlan,
      offer_list: offerList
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