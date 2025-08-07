import express from 'express';
import memberQueryRouter from './member-query';

const router = express.Router();

// Mount member query routes
router.use('/member', memberQueryRouter);

export default router;