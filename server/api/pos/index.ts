import express from 'express';
import eat365ConfigRouter from './eat365/config';
import eat365ConnectionRouter from './eat365/connection';
import eat365SyncRouter from './eat365/sync';
import eat365WebhooksRouter from './eat365/webhooks';
import eat365AuthRouter from './eat365/auth';
import eat365TokenRouter from './eat365/token';
import eat365ProductsRouter from './eat365/products';

const router = express.Router();

// Mount Eat 365 integration routes
router.use('/eat365', eat365ConfigRouter);
router.use('/eat365', eat365ConnectionRouter);
router.use('/eat365', eat365SyncRouter);
router.use('/eat365', eat365WebhooksRouter);
router.use('/eat365', eat365AuthRouter);
router.use('/eat365', eat365TokenRouter);
router.use('/eat365', eat365ProductsRouter);

// Health check endpoint for POS module
router.get('/health', (req, res) => {
  res.json({
    success: true,
    message: 'POS API is healthy',
    timestamp: new Date().toISOString(),
    integrations: {
      eat365: 'available'
    }
  });
});

export default router;