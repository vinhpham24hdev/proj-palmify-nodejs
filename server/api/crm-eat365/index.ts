import express from 'express';
import memberQueryRouter from './member-query';

const router = express.Router();

// Mount member query routes directly
router.use('/', memberQueryRouter);

export default router;