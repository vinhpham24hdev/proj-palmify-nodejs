import { Client, Pool } from 'pg';

/**
 * Direct PostgreSQL timeout service
 * Works with any PostgreSQL 12+ database instance
 */
export class PostgresTimeoutService {
  private pool: Pool;
  private isConnected: boolean = false;

  constructor(connectionString: string) {
    this.pool = new Pool({
      connectionString,
      max: 10, // Maximum number of clients in the pool
      idleTimeoutMillis: 30000, // Close idle clients after 30 seconds
      connectionTimeoutMillis: 2000, // Return error after 2 seconds if connection could not be established
    });

    // Handle pool errors
    this.pool.on('error', (err) => {
      console.error('PostgreSQL pool error:', err);
    });
  }

  async connect(): Promise<void> {
    try {
      // Test the connection
      const client = await this.pool.connect();
      client.release();
      this.isConnected = true;
      console.log('PostgreSQL timeout service connected successfully');
    } catch (error) {
      console.error('Failed to connect to PostgreSQL:', error);
      throw error;
    }
  }

  async disconnect(): Promise<void> {
    try {
      await this.pool.end();
      this.isConnected = false;
      console.log('PostgreSQL timeout service disconnected');
    } catch (error) {
      console.error('Error disconnecting PostgreSQL:', error);
      throw error;
    }
  }

  /**
   * Execute payment timeout cleanup
   */
  async executeTimeoutCleanup(): Promise<void> {
    try {
      if (!this.isConnected) {
        await this.connect();
      }

      const result = await this.pool.query('SELECT handle_payment_timeout_cleanup()');
      console.log('Payment timeout cleanup executed successfully');
      return result.rows[0];
    } catch (error) {
      console.error('Error executing timeout cleanup:', error);
      throw error;
    }
  }

  /**
   * Get pending payment timeouts
   */
  async getPendingTimeouts(): Promise<any[]> {
    try {
      if (!this.isConnected) {
        await this.connect();
      }

      const result = await this.pool.query('SELECT * FROM get_pending_payment_timeouts()');
      return result.rows;
    } catch (error) {
      console.error('Error fetching pending timeouts:', error);
      throw error;
    }
  }

  /**
   * Setup scheduled job (requires pg_cron extension)
   */
  async setupScheduledJob(): Promise<void> {
    try {
      if (!this.isConnected) {
        await this.connect();
      }

      // Enable pg_cron extension
      await this.pool.query('CREATE EXTENSION IF NOT EXISTS pg_cron');
      
      // Remove existing job if it exists
      try {
        await this.pool.query("SELECT cron.unschedule('payment-timeout-cleanup')");
      } catch (err) {
        // Job might not exist, ignore error
      }

      // Schedule cleanup every 5 minutes
      await this.pool.query(`
        SELECT cron.schedule(
          'payment-timeout-cleanup',
          '*/5 * * * *',
          'SELECT handle_payment_timeout_cleanup();'
        )
      `);
      
      console.log('Scheduled payment timeout cleanup job created (every 5 minutes)');
    } catch (error) {
      console.error('Error setting up scheduled job:', error);
      console.log('Note: pg_cron extension may require superuser privileges');
      throw error;
    }
  }

  /**
   * Remove scheduled job
   */
  async removeScheduledJob(): Promise<void> {
    try {
      if (!this.isConnected) {
        await this.connect();
      }

      await this.pool.query("SELECT cron.unschedule('payment-timeout-cleanup')");
      console.log('Scheduled payment timeout cleanup job removed');
    } catch (error) {
      console.error('Error removing scheduled job:', error);
      throw error;
    }
  }

  /**
   * Check if functions exist
   */
  async checkFunctionsExist(): Promise<boolean> {
    try {
      if (!this.isConnected) {
        await this.connect();
      }

      const result = await this.pool.query(`
        SELECT EXISTS (
          SELECT 1 FROM pg_proc 
          WHERE proname = 'handle_payment_timeout_cleanup'
        ) AND EXISTS (
          SELECT 1 FROM pg_proc 
          WHERE proname = 'get_pending_payment_timeouts'
        ) as functions_exist
      `);
      
      return result.rows[0].functions_exist;
    } catch (error) {
      console.error('Error checking functions:', error);
      return false;
    }
  }

  /**
   * Get timeout statistics
   */
  async getTimeoutStatistics(): Promise<any> {
    try {
      if (!this.isConnected) {
        await this.connect();
      }

      const result = await this.pool.query('SELECT * FROM get_timeout_statistics()');
      return result.rows[0];
    } catch (error) {
      console.error('Error fetching timeout statistics:', error);
      throw error;
    }
  }

  /**
   * Initialize database functions and scheduled job
   */
  async initialize(): Promise<void> {
    try {
      await this.connect();
      
      // Check if functions exist
      const functionsExist = await this.checkFunctionsExist();
      
      if (!functionsExist) {
        console.warn('⚠️  Payment timeout functions not found in database');
        console.log('📄 Please run: psql $DATABASE_URL < database/postgresql_setup.sql');
        console.log('🔧 Or run the SQL commands from database/postgresql_setup.sql in your database admin tool');
        return;
      }

      console.log('✅ Payment timeout functions found in database');

      // Try to setup scheduled job
      try {
        await this.setupScheduledJob();
        console.log('🕐 Automatic cleanup scheduled every 5 minutes via pg_cron');
      } catch (error) {
        console.warn('⚠️  Could not setup automatic scheduled job (pg_cron may not be available)');
        console.log('💡 Manual option: Call POST /api/admin/payment-timeouts/cleanup as needed');
      }

      // Test functions and get statistics
      try {
        const stats = await this.getTimeoutStatistics();
        console.log(`📊 Timeout system ready - ${stats.pending_orders} orders currently pending`);
      } catch (error) {
        console.log('📊 Timeout system ready - statistics function available via API');
      }

    } catch (error) {
      console.error('❌ Error initializing PostgreSQL timeout service:', error);
      throw error;
    }
  }
}

// Create singleton instance
let postgresTimeoutService: PostgresTimeoutService | null = null;

export function createPostgresTimeoutService(connectionString: string): PostgresTimeoutService {
  if (!postgresTimeoutService) {
    postgresTimeoutService = new PostgresTimeoutService(connectionString);
  }
  return postgresTimeoutService;
}

export function getPostgresTimeoutService(): PostgresTimeoutService | null {
  return postgresTimeoutService;
}