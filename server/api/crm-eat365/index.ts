import express from 'express';
import memberQueryRouter from './member-query';
import transactionCloseRouter from './transaction-close';
import transactionVoidRouter from './transaction-void';
import transactionRefundRouter from './transaction-refund';
import couponRedeemRouter from './coupon-redeem';
import couponRollbackRouter from './coupon-rollback';
import creditDeductionRouter from './credit-deduction';
import couponSimulationRouter from './coupon-simulation';
import pointConversionPolicyRouter from './point-conversion-policy-router';
import pointConversionPreviewRouter from './point-conversion-preview-router';

const router = express.Router();

// Mount member query routes directly (for /member/query)
router.use('/', memberQueryRouter);

// Mount credit deduction routes FIRST (for /credit/deduct and /credit/refund) - priority over transaction routes
router.use('/', creditDeductionRouter);

// Mount transaction routes directly (for /transaction/close, /transaction/void, /transaction/refund)
router.use('/', transactionCloseRouter);
router.use('/', transactionVoidRouter);
router.use('/', transactionRefundRouter);

// Mount coupon routes directly (for /coupon/redeem, /coupon/rollback, /coupon/simulation/*)
router.use('/', couponRedeemRouter);
router.use('/', couponRollbackRouter);
router.use('/', couponSimulationRouter);

// Mount point conversion policy route directly (for /point-conversion/policy/get)
router.use('/', pointConversionPolicyRouter);

// Mount point conversion preview route directly (for /point-conversion/preview)
router.use('/', pointConversionPreviewRouter);

export default router;