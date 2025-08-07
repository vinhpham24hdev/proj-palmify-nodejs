import express from 'express';
import memberQueryRouter from './member-query';
import transactionCloseRouter from './transaction-close';
import transactionVoidRouter from './transaction-void';
import transactionRefundRouter from './transaction-refund';
import couponRedeemRouter from './coupon-redeem';
import couponRollbackRouter from './coupon-rollback';


const router = express.Router();

// Mount member query routes directly (for /member/query)
router.use('/', memberQueryRouter);

// Mount transaction routes directly (for /transaction/close, /transaction/void, /transaction/refund)
router.use('/', transactionCloseRouter);
router.use('/', transactionVoidRouter);
router.use('/', transactionRefundRouter);

// Mount coupon routes directly (for /coupon/redeem, /coupon/rollback)
router.use('/', couponRedeemRouter);
router.use('/', couponRollbackRouter);



// Point conversion policy endpoint
router.post('/policy/get', async (req, res) => {
  try {
    const { member_id, sub_total, service_charge, order_surcharge, discount } = req.body;

    // Validate required fields
    if (typeof member_id !== 'string' || 
        typeof sub_total !== 'number' || 
        typeof service_charge !== 'number' || 
        typeof order_surcharge !== 'number' || 
        typeof discount !== 'number') {
      return res.status(400).json({
        policy: {
          maximum_point_redeemable: 0,
          minimum_point_required: 0,
          multiplier: 0
        },
        message_code: 1
      });
    }

    // Calculate total order amount
    const totalOrderAmount = sub_total + service_charge + order_surcharge - discount;

    // Point conversion policy logic
    const minimumPointRequired = 100;
    const multiplier = 0.01; // 1 point = $0.01
    
    // Calculate maximum redeemable points
    let finalMaximumPointRedeemable = 0;
    
    // Ensure minimum order requirement is met first ($1.00 minimum)
    if (totalOrderAmount >= (minimumPointRequired * multiplier)) {
      // Maximum redeemable: 50% of total order amount in points
      const maxRedeemableAmount = totalOrderAmount * 0.5;
      finalMaximumPointRedeemable = Math.floor(maxRedeemableAmount / multiplier);
    }

    res.json({
      policy: {
        maximum_point_redeemable: finalMaximumPointRedeemable,
        minimum_point_required: minimumPointRequired,
        multiplier: multiplier
      },
      message_code: 0
    });

  } catch (error) {
    console.error('Point conversion policy error:', error);
    res.status(500).json({
      policy: {
        maximum_point_redeemable: 0,
        minimum_point_required: 0,
        multiplier: 0
      },
      message_code: 1
    });
  }
});

export default router;