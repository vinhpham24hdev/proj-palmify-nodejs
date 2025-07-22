import { Express } from 'express';
import { adminAuth } from '../middleware/auth';
import { executeDrizzleTimeoutCleanup, getDrizzlePendingTimeouts, getDrizzleTimeoutStatistics } from '../lib/drizzleDatabase';

/**
 * Drizzle-based timeout management API endpoints
 * Demonstrates how to use Drizzle ORM instead of raw SQL functions
 */
export function registerDrizzleTimeoutRoutes(app: Express) {
  
  // Execute timeout cleanup using Drizzle ORM
  app.post('/api/timeout/drizzle/cleanup', adminAuth, async (req, res) => {
    try {
      const result = await executeDrizzleTimeoutCleanup();
      
      res.json({
        success: true,
        message: 'Drizzle timeout cleanup executed successfully',
        data: {
          ordersProcessed: result.ordersProcessed,
          totalInventoryRestored: result.totalInventoryRestored
        },
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      console.error('Drizzle timeout cleanup failed:', error);
      res.status(500).json({
        error: 'Drizzle timeout cleanup failed',
        message: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString()
      });
    }
  });

  // Get pending timeouts using Drizzle ORM
  app.get('/api/timeout/drizzle/pending', adminAuth, async (req, res) => {
    try {
      const pendingTimeouts = await getDrizzlePendingTimeouts();
      
      res.json({
        success: true,
        data: pendingTimeouts,
        count: pendingTimeouts.length,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      console.error('Failed to get Drizzle pending timeouts:', error);
      res.status(500).json({
        error: 'Failed to get pending timeouts',
        message: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString()
      });
    }
  });

  // Get timeout statistics using Drizzle ORM
  app.get('/api/timeout/drizzle/stats', adminAuth, async (req, res) => {
    try {
      const statistics = await getDrizzleTimeoutStatistics();
      
      res.json({
        success: true,
        data: statistics,
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      console.error('Failed to get Drizzle timeout statistics:', error);
      res.status(500).json({
        error: 'Failed to get timeout statistics',
        message: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString()
      });
    }
  });

  // Compare both approaches (SQL vs Drizzle)
  app.get('/api/timeout/compare', adminAuth, async (req, res) => {
    try {
      const [drizzleStats, drizzlePending] = await Promise.all([
        getDrizzleTimeoutStatistics(),
        getDrizzlePendingTimeouts()
      ]);
      
      res.json({
        success: true,
        message: 'Comparison between SQL functions and Drizzle ORM approaches',
        drizzle: {
          statistics: drizzleStats,
          pending: drizzlePending,
          pendingCount: drizzlePending.length
        },
        comparison: {
          approach: 'Drizzle ORM',
          benefits: [
            'Type safety with TypeScript',
            'Better error handling and debugging',
            'More maintainable and testable code',
            'Direct integration with existing codebase',
            'No need for raw SQL function management'
          ],
          considerations: [
            'May have slightly higher overhead than raw SQL',
            'Requires external scheduling for automatic cleanup',
            'Less database-centric scheduling (no pg_cron dependency)'
          ]
        },
        timestamp: new Date().toISOString()
      });
    } catch (error) {
      console.error('Failed to compare timeout approaches:', error);
      res.status(500).json({
        error: 'Failed to compare timeout approaches',
        message: error instanceof Error ? error.message : 'Unknown error',
        timestamp: new Date().toISOString()
      });
    }
  });
}