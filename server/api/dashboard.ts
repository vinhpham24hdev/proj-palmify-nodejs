import { Request, Response, Express } from 'express';
import { adminAuth } from '../middleware/auth';
import { dashboardStorage } from '../storage/dashboard';
// Removed centralized storage import - using dedicated dashboardStorage

export function registerDashboardRoutes(app: Express): void {

  // Dashboard - Get overall statistics
  app.get("/api/dashboard/stats", adminAuth, async (req: Request, res: Response) => {
    try {
      const totalSales = await dashboardStorage.getTotalSales();
      const ordersCount = await dashboardStorage.getTotalOrdersCount();
      const customersCount = await dashboardStorage.getTotalCustomersCount();
      const productsCount = await dashboardStorage.getTotalProductsCount();

      res.json({
        totalSales: totalSales.toString(),
        ordersCount: ordersCount.toString(),
        customersCount: customersCount.toString(),
        productsCount: productsCount.toString()
      });
    } catch (error) {
      console.error('Error fetching dashboard stats:', error);
      res.status(500).json({ error: 'Failed to fetch dashboard statistics' });
    }
  });

  // Dashboard - Get recent orders
  app.get("/api/dashboard/recent-orders", adminAuth, async (req: Request, res: Response) => {
    try {
      const orders = await dashboardStorage.getRecentOrdersWithCustomers(5);
      res.json(orders);
    } catch (error) {
      console.error('Error fetching recent orders:', error);
      res.status(500).json({ error: 'Failed to fetch recent orders' });
    }
  });

  // Dashboard - Get top products
  app.get("/api/dashboard/top-products", adminAuth, async (req: Request, res: Response) => {
    try {
      const products = await dashboardStorage.getTopProducts(5);
      res.json(products);
    } catch (error) {
      console.error('Error fetching top products:', error);
      res.status(500).json({ error: 'Failed to fetch top products' });
    }
  });

  // Dashboard - Get low stock products
  app.get("/api/dashboard/low-stock", adminAuth, async (req: Request, res: Response) => {
    try {
      const products = await dashboardStorage.getLowStockProducts(10);
      res.json(products);
    } catch (error) {
      console.error('Error fetching low stock products:', error);
      res.status(500).json({ error: 'Failed to fetch low stock products' });
    }
  });

  // Dashboard - Get reward points statistics
  app.get("/api/dashboard/reward-points-stats", adminAuth, async (req: Request, res: Response) => {
    try {
      const stats = await dashboardStorage.getRewardPointsStats();
      res.json(stats);
    } catch (error) {
      console.error('Error fetching reward points stats:', error);
      res.status(500).json({ error: 'Failed to fetch reward points statistics' });
    }
  });

}