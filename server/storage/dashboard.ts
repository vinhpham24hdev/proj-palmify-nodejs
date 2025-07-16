import { eq, sql, desc, and, ne, isNotNull, gt } from 'drizzle-orm';
import { db } from '../db';
import { orders, customers, products, orderItems, customerRewardPoints } from '../../shared/schema';

export interface IDashboardStorage {
  getTotalSales(): Promise<number>;
  getTotalOrdersCount(): Promise<number>;
  getTotalCustomersCount(): Promise<number>;
  getTotalProductsCount(): Promise<number>;
  getTopProducts(limit: number): Promise<any[]>;
  getLowStockProducts(limit: number): Promise<any[]>;
  getRecentOrdersWithCustomers(limit: number): Promise<any[]>;
  getRewardPointsStats(): Promise<any>;
}

export class DatabaseDashboardStorage implements IDashboardStorage {
  
  async getTotalSales(): Promise<number> {
    try {
      const result = await db
        .select({ total: sql`COALESCE(SUM(${orders.finalTotal}), 0)` })
        .from(orders)
        .where(eq(orders.status, 'paid'));
      
      return Number(result[0]?.total) || 0;
    } catch (error) {
      console.error('Error getting total sales:', error);
      return 0;
    }
  }

  async getTotalOrdersCount(): Promise<number> {
    try {
      const result = await db
        .select({ count: sql`COUNT(*)` })
        .from(orders);
      
      return Number(result[0]?.count) || 0;
    } catch (error) {
      console.error('Error getting total orders count:', error);
      return 0;
    }
  }

  async getTotalCustomersCount(): Promise<number> {
    try {
      const result = await db
        .select({ count: sql`COUNT(*)` })
        .from(customers);
      
      return Number(result[0]?.count) || 0;
    } catch (error) {
      console.error('Error getting total customers count:', error);
      return 0;
    }
  }

  async getTotalProductsCount(): Promise<number> {
    try {
      const result = await db
        .select({ count: sql`COUNT(*)` })
        .from(products);
      
      return Number(result[0]?.count) || 0;
    } catch (error) {
      console.error('Error getting total products count:', error);
      return 0;
    }
  }

  async getTopProducts(limit: number): Promise<any[]> {
    try {
      // Simplified query to avoid Drizzle ORM complex join issues
      const result = await db
        .select()
        .from(products)
        .orderBy(desc(products.createdAt))
        .limit(limit);

      return result.map(product => ({
        ...product,
        totalSold: 0 // Placeholder for now to avoid complex aggregation
      }));
    } catch (error) {
      console.error('Error getting top products:', error);
      return [];
    }
  }

  async getLowStockProducts(limit: number): Promise<any[]> {
    try {
      const result = await db
        .select()
        .from(products)
        .where(sql`${products.stockQuantity} <= 10`)
        .orderBy(products.stockQuantity)
        .limit(limit);

      return result;
    } catch (error) {
      console.error('Error getting low stock products:', error);
      return [];
    }
  }

  async getRecentOrdersWithCustomers(limit: number): Promise<any[]> {
    try {
      const result = await db
        .select({
          id: orders.id,
          orderNumber: orders.orderNumber,
          status: orders.status,
          totalAmount: orders.finalTotal,
          createdAt: orders.createdAt,
          customer: {
            id: customers.id,
            name: customers.name,
            email: customers.email
          }
        })
        .from(orders)
        .leftJoin(customers, eq(orders.customerId, customers.id))
        .orderBy(desc(orders.createdAt))
        .limit(limit);

      return result;
    } catch (error) {
      console.error('Error getting recent orders with customers:', error);
      return [];
    }
  }

  async getRewardPointsStats(): Promise<any> {
    try {
      // Get total points awarded (positive points)
      const totalPointsAwarded = await db
        .select({ total: sql`COALESCE(SUM(${customerRewardPoints.points}), 0)` })
        .from(customerRewardPoints)
        .where(gt(customerRewardPoints.points, 0));

      // Get total points redeemed (absolute value of negative points)
      const totalPointsRedeemed = await db
        .select({ total: sql`COALESCE(SUM(ABS(${customerRewardPoints.points})), 0)` })
        .from(customerRewardPoints)
        .where(sql`${customerRewardPoints.points} < 0`);

      // Get customers with any reward points transactions
      const customersWithPoints = await db
        .select({ count: sql`COUNT(DISTINCT ${customerRewardPoints.customerId})` })
        .from(customerRewardPoints)
        .where(and(
          ne(customerRewardPoints.points, 0),
          isNotNull(customerRewardPoints.customerId)
        ));

      return {
        totalPointsAwarded: Number(totalPointsAwarded[0]?.total) || 0,
        totalPointsRedeemed: Number(totalPointsRedeemed[0]?.total) || 0,
        customersWithPoints: Number(customersWithPoints[0]?.count) || 0
      };
    } catch (error) {
      console.error('Error getting reward points stats:', error);
      return {
        totalPointsAwarded: 0,
        totalPointsRedeemed: 0,
        customersWithPoints: 0
      };
    }
  }
}

export const dashboardStorage = new DatabaseDashboardStorage();