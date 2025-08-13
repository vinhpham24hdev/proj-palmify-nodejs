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
  MemberPlan
} from '../../../types/member';
import { getAvailableCouponsForMember } from './coupon-simulation';
import { getMemberPointData, getSimulatedCreditBalance } from './point-simulation';

const router = express.Router();

// POST /member/query - Query member by phone number or member ID
router.post<{}, MemberQueryResponse | MemberQueryErrorResponse, MemberQueryRequest>('/query', async (req, res) => {
  try {
    // Log URL and request body
    console.log(`=== MEMBER QUERY REQUEST ===`);
    console.log(`URL: ${req.protocol}://${req.get('host')}${req.originalUrl}`);
    console.log(`Body:`, JSON.stringify(req.body, null, 2));
    console.log(`=============================`);

    // Validate request body
    const validationResult = memberQueryRequestSchema.safeParse(req.body);
    if (!validationResult.success) {
      return res.status(400).json({
        message_code: 1,
        message: "Validation failed",
        error_message: "Invalid request format. Required: identifier_type ('phone_number' or 'member_id') and identifier (string)"
      });
    }

    const { identifier_type, identifier } = validationResult.data;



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

    // Get member ID for point calculation and coupon retrieval
    const memberId = customerMembership?.membershipNumber || customer.id;
    
    // Get point data from simulation system
    let totalAccumulatedPoints;
    let pointBalance;
    
    const memberPointData = getMemberPointData(memberId);
    if (memberPointData) {
      pointBalance = memberPointData.point_balance;
      totalAccumulatedPoints = memberPointData.accumulated_points;
    } else {
      // Fallback for members not in simulation system
      totalAccumulatedPoints = Math.floor(customer.totalSpent * 10) + 200; // 10 points per dollar spent + 200 bonus points
      pointBalance = totalAccumulatedPoints;
    }

    // Helper function to create localized name
    const createLocalizedName = (name: string): LocalizedName => ({
      default: name,
      tc: name,
      sc: name,
      en: name
    });

    // Get available coupons for the member (filtering out redeemed ones)
    const couponList = getAvailableCouponsForMember(memberId);
    console.log(`Member query: Member ${memberId} has ${couponList.length} available coupons`);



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

    // Get simulated credit balance
    const creditBalance = getSimulatedCreditBalance(memberId);
    console.log(`Credit simulation: Member ${memberId} has credit balance: ${creditBalance}`);
    
    // Format member data
    const member: Member = {
      phone_number: (customer.phone || "").replace(/[\s\-\(\)]/g, ''), // Remove spaces and formatting
      member_id: customerMembership?.membershipNumber || customer.id,
      accumulated_points: totalAccumulatedPoints,
      point_balance: pointBalance,
      credit: creditBalance,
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

    // Helper function to remove null values recursively
    const removeNullValues = (obj: any): any => {
      if (Array.isArray(obj)) {
        return obj.map(removeNullValues);
      } else if (obj !== null && typeof obj === 'object') {
        const cleanObj: any = {};
        for (const [key, value] of Object.entries(obj)) {
          if (value !== null) {
            cleanObj[key] = removeNullValues(value);
          }
        }
        return cleanObj;
      }
      return obj;
    };

    // Clean the response by removing null values
    const cleanResponse = removeNullValues(response);

    // Log response
    console.log(`Response:`, JSON.stringify(cleanResponse, null, 2));
    
    res.json(cleanResponse);

  } catch (error) {
    const errorResponse: MemberQueryErrorResponse = {
      message_code: 3,
      message: "Internal server error",
      error_message: "An error occurred while querying member information"
    };
    
    // Log error response
    console.log(`Response:`, JSON.stringify(errorResponse, null, 2));
    
    res.status(500).json(errorResponse);
  }
});

export default router;