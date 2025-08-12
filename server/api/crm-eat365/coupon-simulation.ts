import express from 'express';

const router = express.Router();

// In-memory storage for redeemed coupons by member
// Format: { member_id: Set<coupon_id> }
const redeemedCoupons = new Map<string, Set<string>>();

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
  
  res.json({
    member_id: memberId,
    redeemed_coupons: memberRedeemed ? Array.from(memberRedeemed) : [],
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