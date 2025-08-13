import express from 'express';
import { Coupon } from '../../../types/member';

const router = express.Router();

// In-memory storage for redeemed coupons by member
// Format: { member_id: Set<coupon_id> }
const redeemedCoupons = new Map<string, Set<string>>();

// Complete coupon list based on the provided images
export const availableCoupons: Coupon[] = [
  {
    coupon_id: "I",
    name: {
      default: "10% Whole Bill Discount",
      tc: "全單10%折扣",
      sc: "全单10%折扣",
      en: "10% Whole Bill Discount"
    },
    offer_list: [
      {
        offer_type: 1,
        discount_percentage: 10,
        product_code_list: null
      }
    ],
    condition_list: [],
    is_dine_in_supported: true,
    is_pick_up_supported: true,
    is_delivery_supported: true,
    is_verification_code_supported: false,
    is_referring_store_defined_discount: false,
    has_end_time: false,
    end_time: 0,
    override_end_time: false
  },
  {
    coupon_id: "II",
    name: {
      default: "15% Whole Bill Discount",
      tc: "全單15%折扣",
      sc: "全单15%折扣",
      en: "15% Whole Bill Discount"
    },
    offer_list: [
      {
        offer_type: 1,
        discount_percentage: 15,
        product_code_list: null
      }
    ],
    condition_list: [
      {
        condition_type: 1,
        quantity: 2,
        total_price: null,
        product_code_list: ["000001"],
        min_party_size: null,
        has_max_party_size: false,
        max_party_size: null
      }
    ],
    is_dine_in_supported: true,
    is_pick_up_supported: true,
    is_delivery_supported: true,
    is_verification_code_supported: false,
    is_referring_store_defined_discount: false,
    has_end_time: false,
    end_time: 0,
    override_end_time: false
  },
  {
    coupon_id: "III",
    name: {
      default: "$20 Off Order",
      tc: "訂單減$20",
      sc: "订单减$20",
      en: "$20 Off Order"
    },
    offer_list: [
      {
        offer_type: 2,
        discount_percentage: null,
        discount_amount: 20,
        product_code_list: null
      }
    ],
    condition_list: [],
    is_dine_in_supported: true,
    is_pick_up_supported: true,
    is_delivery_supported: true,
    is_verification_code_supported: false,
    is_referring_store_defined_discount: false,
    has_end_time: false,
    end_time: 0,
    override_end_time: false
  },
  {
    coupon_id: "IV",
    name: {
      default: "$25 Off Order",
      tc: "訂單減$25",
      sc: "订单减$25",
      en: "$25 Off Order"
    },
    offer_list: [
      {
        offer_type: 2,
        discount_percentage: null,
        discount_amount: 25,
        product_code_list: null
      }
    ],
    condition_list: [
      {
        condition_type: 2,
        quantity: null,
        total_price: 100,
        product_code_list: null,
        min_party_size: null,
        has_max_party_size: false,
        max_party_size: null
      }
    ],
    is_dine_in_supported: true,
    is_pick_up_supported: true,
    is_delivery_supported: true,
    is_verification_code_supported: false,
    is_referring_store_defined_discount: false,
    has_end_time: false,
    end_time: 0,
    override_end_time: false
  },
  {
    coupon_id: "V",
    name: {
      default: "20% Product Discount",
      tc: "產品20%折扣",
      sc: "产品20%折扣",
      en: "20% Product Discount"
    },
    offer_list: [
      {
        offer_type: 3,
        discount_percentage: 20,
        product_code_list: ["000001"]
      }
    ],
    condition_list: [],
    is_dine_in_supported: true,
    is_pick_up_supported: true,
    is_delivery_supported: true,
    is_verification_code_supported: false,
    is_referring_store_defined_discount: false,
    has_end_time: false,
    end_time: 0,
    override_end_time: false
  },
  {
    coupon_id: "VI",
    name: {
      default: "25% Product Discount",
      tc: "產品25%折扣",
      sc: "产品25%折扣",
      en: "25% Product Discount"
    },
    offer_list: [
      {
        offer_type: 3,
        discount_percentage: 25,
        product_code_list: ["000001"]
      }
    ],
    condition_list: [
      {
        condition_type: 3,
        quantity: 5,
        total_price: null,
        product_code_list: null,
        min_party_size: null,
        has_max_party_size: false,
        max_party_size: null
      }
    ],
    is_dine_in_supported: true,
    is_pick_up_supported: true,
    is_delivery_supported: true,
    is_verification_code_supported: false,
    is_referring_store_defined_discount: false,
    has_end_time: false,
    end_time: 0,
    override_end_time: false
  },
  {
    coupon_id: "VII",
    name: {
      default: "$10 Product Discount",
      tc: "產品減$10",
      sc: "产品减$10",
      en: "$10 Product Discount"
    },
    offer_list: [
      {
        offer_type: 4,
        discount_percentage: null,
        discount_amount: 10,
        product_code_list: ["000001", "000002"]
      }
    ],
    condition_list: [],
    is_dine_in_supported: true,
    is_pick_up_supported: true,
    is_delivery_supported: true,
    is_verification_code_supported: false,
    is_referring_store_defined_discount: false,
    has_end_time: false,
    end_time: 0,
    override_end_time: false
  },
  {
    coupon_id: "VIII",
    name: {
      default: "Free Shipping",
      tc: "免費送貨",
      sc: "免费送货",
      en: "Free Shipping"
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
    has_end_time: false,
    end_time: 0,
    override_end_time: false
  }
];

// Helper function to get available coupons for a member (filtering out redeemed ones)
export function getAvailableCouponsForMember(memberId: string): Coupon[] {
  const memberRedeemed = redeemedCoupons.get(memberId);
  if (!memberRedeemed) {
    return [...availableCoupons]; // Return all coupons if none redeemed
  }
  
  return availableCoupons.filter(coupon => !memberRedeemed.has(coupon.coupon_id));
}

// Helper function to check if a coupon is redeemed for a member
export function isCouponRedeemed(memberId: string, couponId: string): boolean {
  const memberRedeemed = redeemedCoupons.get(memberId);
  return memberRedeemed ? memberRedeemed.has(couponId) : false;
}

// Helper function to mark a coupon as redeemed
export function markCouponAsRedeemed(memberId: string, couponId: string): void {
  if (!redeemedCoupons.has(memberId)) {
    redeemedCoupons.set(memberId, new Set());
  }
  redeemedCoupons.get(memberId)!.add(couponId);
  console.log(`Coupon simulation: Marked coupon ${couponId} as redeemed for member ${memberId}`);
}

// Helper function to reset coupon state (for testing)
export function resetCouponState(memberId?: string): void {
  if (memberId) {
    redeemedCoupons.delete(memberId);
    console.log(`Coupon simulation: Reset coupon state for member ${memberId}`);
  } else {
    redeemedCoupons.clear();
    console.log(`Coupon simulation: Reset all coupon states`);
  }
}

// GET /coupon/simulation/status - Get redemption status for a member
router.get('/simulation/status/:memberId', (req, res) => {
  const { memberId } = req.params;
  const memberRedeemed = redeemedCoupons.get(memberId);
  const availableCouponsForMember = getAvailableCouponsForMember(memberId);
  
  res.json({
    member_id: memberId,
    total_coupons: availableCoupons.length,
    available_coupons: availableCouponsForMember.length,
    available_coupon_ids: availableCouponsForMember.map(c => c.coupon_id),
    redeemed_coupons: memberRedeemed ? Array.from(memberRedeemed) : [],
    message_code: 0,
    message: "Success"
  });
});

// GET /coupon/simulation/list - Get all available coupons
router.get('/simulation/list', (req, res) => {
  res.json({
    coupons: availableCoupons,
    total_count: availableCoupons.length,
    message_code: 0,
    message: "Success"
  });
});

// POST /coupon/simulation/reset - Reset coupon state for testing
router.post('/simulation/reset', (req, res) => {
  const { member_id } = req.body;
  
  resetCouponState(member_id);
  
  res.json({
    member_id: member_id || "all",
    message_code: 0,
    message: "Coupon state reset successfully"
  });
});

// POST /coupon/simulation/mark-redeemed - Manually mark coupon as redeemed (for testing)
router.post('/simulation/mark-redeemed', (req, res) => {
  const { member_id, coupon_id } = req.body;
  
  if (!member_id || !coupon_id) {
    return res.status(400).json({
      message_code: 1,
      message: "Missing member_id or coupon_id"
    });
  }
  
  markCouponAsRedeemed(member_id, coupon_id);
  
  res.json({
    member_id,
    coupon_id,
    message_code: 0,
    message: "Coupon marked as redeemed"
  });
});

export default router;