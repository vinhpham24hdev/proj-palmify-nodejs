import express from 'express';
import memberQueryRouter from './member-query';
import transactionCloseRouter from './transaction-close';
import transactionVoidRouter from './transaction-void';
import transactionRefundRouter from './transaction-refund';

const router = express.Router();

// Mount member query routes directly (for /member/query)
router.use('/', memberQueryRouter);

// Mount transaction routes directly (for /transaction/close, /transaction/void, /transaction/refund)
router.use('/', transactionCloseRouter);
router.use('/', transactionVoidRouter);
router.use('/', transactionRefundRouter);

export default router;