import express from 'express';
import memberQueryRouter from './member-query';
import transactionCloseRouter from './transaction-close';
import transactionVoidRouter from './transaction-void';
import transactionRefundRouter from './transaction-refund';
import couponRedeemRouter from './coupon-redeem';
import couponRollbackRouter from './coupon-rollback';
import couponSimulationRouter from './coupon-simulation';


const router = express.Router();

// Mount member query routes directly (for /member/query)
router.use('/', memberQueryRouter);

// Mount transaction routes directly (for /transaction/close, /transaction/void, /transaction/refund)
router.use('/', transactionCloseRouter);
router.use('/', transactionVoidRouter);
router.use('/', transactionRefundRouter);

// Mount coupon routes directly (for /coupon/redeem, /coupon/rollback, /coupon/simulation/*)
router.use('/', couponRedeemRouter);
router.use('/', couponRollbackRouter);
router.use('/', couponSimulationRouter);

// Note: Point conversion routes are now handled separately in point-conversion.ts

export default router;