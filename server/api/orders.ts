import { Express } from 'express';
import { ordersStorage } from '../storage/orders';

export function registerOrdersRoutes(app: Express) {
  // Create order endpoint with proper initial status
  app.post('/api/orders/create', async (req, res) => {
    try {
      const orderData = req.body;

      // Set initial order status for new orders
      const newOrder = {
        ...orderData,
        status: 'pending', // Initial status before payment
        fulfillmentStatus: 'unfulfilled',
        createdAt: new Date(),
      };

      // Create order in storage
      const createdOrder = await ordersStorage.createOrder(newOrder);

      res.json({
        success: true,
        order: createdOrder,
        message: 'Order created successfully with pending status'
      });

    } catch (error) {
      console.error('Error creating order:', error);
      res.status(500).json({
        error: 'Failed to create order',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // Cancel order endpoint
  app.post('/api/orders/:orderId/cancel', async (req, res) => {
    try {
      const orderId = parseInt(req.params.orderId);
      
      // Get order details
      const order = await ordersStorage.getOrder(orderId);
      if (!order) {
        return res.status(404).json({ error: 'Order not found' });
      }

      // Only allow cancellation for unpaid or processing orders
      if (!['pending', 'processing', 'payment_failed'].includes(order.status)) {
        return res.status(400).json({ 
          error: 'Cannot cancel order',
          message: `Orders with status '${order.status}' cannot be cancelled`
        });
      }

      // Cancel order
      await ordersStorage.updateOrder(orderId, {
        status: 'cancelled',
        cancelledAt: new Date(),
      });

      res.json({ 
        success: true, 
        message: 'Order cancelled successfully',
        orderId,
        status: 'cancelled'
      });

    } catch (error) {
      console.error('Error cancelling order:', error);
      res.status(500).json({ 
        error: 'Failed to cancel order',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });
}