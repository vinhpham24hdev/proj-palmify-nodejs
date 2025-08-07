import express from 'express';
import { handlePointConversionPolicyGet } from './point-conversion-policy';

const router = express.Router();

// Only mount point conversion policy route - NO redeem/rollback endpoints
// POST /policy/get (mounted at /point-conversion)
router.post('/policy/get', handlePointConversionPolicyGet);

export default router;