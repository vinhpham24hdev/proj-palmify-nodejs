import express from 'express';
import memberQueryRouter from './member-query';
import transactionCloseRouter from './transaction-close';

const router = express.Router();

// Mount member query routes directly (for /member/query)
router.use('/', memberQueryRouter);

// Mount transaction routes directly (for /transaction/close)
router.use('/', transactionCloseRouter);

export default router;