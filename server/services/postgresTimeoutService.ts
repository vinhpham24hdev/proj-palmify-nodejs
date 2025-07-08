import { Client } from 'pg';

/**
 * PostgreSQL timeout service for self-hosted databases
 * Alternative to Supabase RPC calls when using standard PostgreSQL
 */
export class PostgresTimeoutService {
  private client: Client;

  constructor(connectionString: string) {
    this.client = new Client({
      connectionString,
    });
  }

  async connect(): Promise<void> {
    await this.client.connect();
  }

  async disconnect(): Promise<void> {
    await this.client.end();
  }

  /**
   * Execute payment timeout cleanup
   */
  async executeTimeoutCleanup(): Promise<void> {
    try {
      const result = await this.client.query('SELECT handle_payment_timeout_cleanup()');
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
      const result = await this.client.query('SELECT * FROM get_pending_payment_timeouts()');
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
      // Enable pg_cron extension
      await this.client.query('CREATE EXTENSION IF NOT EXISTS pg_cron');
      
      // Schedule cleanup every 5 minutes
      await this.client.query(`
        SELECT cron.schedule(
          'payment-timeout-cleanup',
          '*/5 * * * *',
          'SELECT handle_payment_timeout_cleanup();'
        )
      `);
      
      console.log('Scheduled payment timeout cleanup job created');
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
      await this.client.query("SELECT cron.unschedule('payment-timeout-cleanup')");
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
      const result = await this.client.query(`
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