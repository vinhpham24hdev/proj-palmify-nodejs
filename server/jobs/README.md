# Jobs Directory

This directory contains Node.js-based background jobs for the e-commerce platform.

## Current Jobs

### PaymentTimeoutJob (`paymentTimeoutJob.ts`)

Handles automatic cleanup of expired payment intents and inventory restoration.

**Features:**
- Runs every 5 minutes using node-cron
- **Verifies payment status with Stripe before taking action**
- Processes orders pending for more than 15 minutes
- **Full webhook-equivalent processing for successful payments:**
  - Updates order status to 'paid' with payment timestamps
  - Records discount usage tracking
  - Updates customer totalSpent for membership progression
  - Awards reward points based on order amount
- **Extends timeout if payment still processing**
- Restores inventory only for truly failed payments
- Updates order status based on actual Stripe status
- Instance tracking for monitoring
- Graceful shutdown handling

**Kubernetes Ready:**
- No database extensions required
- Works with any PostgreSQL provider
- Proper signal handling (SIGTERM/SIGINT)
- Health monitoring endpoints
- Simple coordination to prevent overlaps

**Production Considerations:**
For multi-replica Kubernetes deployments, consider using:
- Redis for distributed locking
- Leader election patterns
- External job schedulers (Kubernetes CronJob)

**Usage:**
```typescript
import { paymentTimeoutJob } from './jobs/paymentTimeoutJob';

// Start the job
paymentTimeoutJob.start();

// Get health info
const health = paymentTimeoutJob.getHealthInfo();

// Manual trigger (for testing)
await paymentTimeoutJob.triggerCleanup();

// Stop the job
paymentTimeoutJob.stop();
```

## Architecture Benefits

1. **Cloud Native**: Works with any managed PostgreSQL service
2. **Kubernetes Compatible**: No special database privileges required  
3. **Observable**: All logs flow through application logging
4. **Testable**: Manual triggers and health endpoints
5. **Reliable**: Graceful shutdown and error handling