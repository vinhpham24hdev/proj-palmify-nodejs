import express from 'express';
import { handlePointConversionPolicyGet } from './point-conversion-policy';

const router = express.Router();

// POST /policy/get (mounted at /point-conversion)
router.post('/policy/get', handlePointConversionPolicyGet);

export default router;