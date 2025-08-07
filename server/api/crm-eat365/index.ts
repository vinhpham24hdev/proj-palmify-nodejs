import express from 'express';
import memberQueryRouter from './member-query';
import transactionCloseRouter from './transaction-close';
import transactionVoidRouter from './transaction-void';

const router = express.Router();

// Mount member query routes directly (for /member/query)
router.use('/', memberQueryRouter);

// Mount transaction routes directly (for /transaction/close and /transaction/void)
router.use('/', transactionCloseRouter);
router.use('/', transactionVoidRouter);

export default router;