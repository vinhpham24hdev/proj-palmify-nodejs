import { Express } from 'express';
import { ordersStorage } from '../storage/orders';
import { productsStorage } from '../storage/products';
import { paymentMethodsStorage } from '../storage/payments';
import { marketsStorage } from '../storage/markets';
import { customersStorage } from '../storage/customers';
import { db } from "../db";
import { orders, customers, Order } from "@shared/schema";
import { eq, desc } from "drizzle-orm";
import InventoryService from '../services/inventoryService';
import { adminAuth } from '../middleware/auth';
import { toISOString } from '../utils/dateUtils';
import type {
  OrderApiResponse,
  OrderListSuccessResponse,
  OrderWithDetailsApiResponse,
  OrderWithDetailsSuccessResponse,
  OrderResponse,
  OrderCreateApiRequest,
  OrderUpdateApiRequest,
  OrderDeleteSuccessResponse,
  OrderErrorResponse,
  OrderItemApiResponse,
  OrderItemListSuccessResponse,
  OrderQueryParams,
  OrdersQueryOptions,
  OrderWithCustomer,
  OrderWithDetails,
  OrderItemWithProduct,
  OrderIdParams,
  OrderIdByOrderIdParams,
  OrderListQueryParams,
  OrderCreateRequestBody,
  OrderUpdateRequestBody
} from '../../types/orders';
// Removed centralized storage import - using dedicated ordersStorage

export function registerOrdersRoutes(app: Express) {
  // Get all orders with pagination and filtering
  app.get<{}, OrderListSuccessResponse | OrderErrorResponse, {}, OrderListQueryParams>("/api/orders", async (req, res) => {
    try {
      // Validate order status filter
      const validStatuses = ['pending', 'paid', 'processing', 'shipped', 'completed', 'cancelled', 'payment_failed'] as const;
      const validFulfillmentStatuses = ['unfulfilled', 'fulfilled', 'partially_fulfilled', 'restocked'] as const;
      
      const statusParam = req.query.status;
      const fulfillmentStatusParam = req.query.fulfillmentStatus;
      
      // Validate status parameter
      let validatedStatus: Order['status'] | undefined = undefined;
      if (statusParam && statusParam !== 'all') {
        if (validStatuses.includes(statusParam as typeof validStatuses[number])) {
          validatedStatus = statusParam as Order['status'];
        }
      }
      
      // Validate fulfillment status parameter
      let validatedFulfillmentStatus: Order['fulfillmentStatus'] | undefined = undefined;
      if (fulfillmentStatusParam && fulfillmentStatusParam !== 'all') {
        if (validFulfillmentStatuses.includes(fulfillmentStatusParam as typeof validFulfillmentStatuses[number])) {
          validatedFulfillmentStatus = fulfillmentStatusParam as Order['fulfillmentStatus'];
        }
      }
      
      const params: OrderQueryParams = {
        page: parseInt(req.query.page as string) || 1,
        limit: parseInt(req.query.limit as string) || 10,
        search: req.query.search as string,
        status: validatedStatus || (statusParam === 'all' ? 'all' : undefined),
        fulfillmentStatus: validatedFulfillmentStatus || (fulfillmentStatusParam === 'all' ? 'all' : undefined),
        sortBy: (req.query.sortBy as 'createdAt' | 'updatedAt' | 'finalTotal' | 'orderNumber') || 'createdAt',
        sortOrder: (req.query.sortOrder as 'asc' | 'desc') || 'desc'
      };
      
      // Convert parameters for storage layer (filter out 'all' values)
      const storageParams: OrdersQueryOptions = {
        page: params.page,
        limit: params.limit,
        search: params.search,
        status: params.status === 'all' ? 'all' : validatedStatus,
        fulfillmentStatus: params.fulfillmentStatus === 'all' ? 'all' : validatedFulfillmentStatus,
        sortBy: params.sortBy,
        sortOrder: params.sortOrder
      };
      
      const ordersResult = await ordersStorage.getOrders(storageParams);
      
      // Transform orders to API response format
      if (Array.isArray(ordersResult)) {
        // Simple array response
        const ordersWithCustomers: OrderWithCustomer[] = await Promise.all(
          ordersResult.map(async (order) => {
            let customer = null;
            if (order.customerId) {
              const customerData = await customersStorage.getCustomer(order.customerId);
              if (customerData) {
                customer = {
                  id: customerData.id,
                  firstName: customerData.firstName,
                  lastName: customerData.lastName,
                  name: customerData.name,
                  email: customerData.email,
                  phone: customerData.phone
                };
              }
            }
            return { ...order, customer };
          })
        );
        
        const response: OrderApiResponse[] = ordersWithCustomers.map(order => ({
          id: order.id,
          customerId: order.customerId,
          orderNumber: order.orderNumber,
          status: order.status,
          fulfillmentStatus: order.fulfillmentStatus,
          subtotalAmount: order.subtotalAmount,
          appliedDiscounts: order.appliedDiscounts,
          ignoredDiscounts: order.ignoredDiscounts,
          shippingAmount: order.shippingAmount,
          taxAmount: order.taxAmount,
          shippingMethodId: order.shippingMethodId,
          paymentMethodId: order.paymentMethodId,
          shippingAddress: order.shippingAddress,
          billingAddress: order.billingAddress,
          paymentIntentId: order.paymentIntentId,
          paidAt: toISOString(order.paidAt),
          paymentFailedAt: toISOString(order.paymentFailedAt),
          cancelledAt: toISOString(order.cancelledAt),
          currency: order.currency,
          finalTotal: order.finalTotal,
          createdAt: toISOString(order.createdAt),
          customer: order.customer
        }));
        
        const successResponse: OrderListSuccessResponse = {
          success: true,
          data: {
            orders: response,
            total: response.length,
            page: 1,
            limit: response.length,
            totalPages: 1
          }
        };
        res.json(successResponse);
      } else if (ordersResult?.orders) {
        // Paginated response
        const ordersWithCustomers: OrderWithCustomer[] = await Promise.all(
          ordersResult.orders.map(async (order) => {
            let customer = null;
            if (order.customerId) {
              const customerData = await customersStorage.getCustomer(order.customerId);
              if (customerData) {
                customer = {
                  id: customerData.id,
                  firstName: customerData.firstName,
                  lastName: customerData.lastName,
                  name: customerData.name,
                  email: customerData.email,
                  phone: customerData.phone
                };
              }
            }
            return { ...order, customer };
          })
        );
        
        const ordersApiResponse = ordersWithCustomers.map(order => ({
          id: order.id,
          customerId: order.customerId,
          orderNumber: order.orderNumber,
          status: order.status,
          fulfillmentStatus: order.fulfillmentStatus,
          subtotalAmount: order.subtotalAmount,
          appliedDiscounts: order.appliedDiscounts,
          ignoredDiscounts: order.ignoredDiscounts,
          shippingAmount: order.shippingAmount,
          taxAmount: order.taxAmount,
          shippingMethodId: order.shippingMethodId,
          paymentMethodId: order.paymentMethodId,
          shippingAddress: order.shippingAddress,
          billingAddress: order.billingAddress,
          paymentIntentId: order.paymentIntentId,
          paidAt: toISOString(order.paidAt),
          paymentFailedAt: toISOString(order.paymentFailedAt),
          cancelledAt: toISOString(order.cancelledAt),
          currency: order.currency,
          finalTotal: order.finalTotal,
          createdAt: toISOString(order.createdAt),
          customer: order.customer
        }));
        
        const successResponse: OrderListSuccessResponse = {
          success: true,
          data: {
            orders: ordersApiResponse,
            total: ordersResult.total,
            page: ordersResult.page,
            limit: ordersResult.limit,
            totalPages: ordersResult.totalPages
          }
        };
        res.json(successResponse);
      } else {
        // Handle unexpected response format
        const errorResponse: OrderErrorResponse = {
          success: false,
          error: "Unexpected response format from orders storage"
        };
        res.status(500).json(errorResponse);
      }
    } catch (error) {
      console.error("Error fetching orders:", error);
      const errorResponse: OrderErrorResponse = {
        success: false,
        error: "Failed to get orders",
        details: error instanceof Error ? error.message : "Unknown error"
      };
      res.status(500).json(errorResponse);
    }
  });

  // Get order by ID with complete details
  app.get<OrderIdParams, OrderResponse | OrderErrorResponse>("/api/orders/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const order = await ordersStorage.getOrder(id);
      if (!order) {
        const errorResponse: OrderErrorResponse = {
          success: false,
          error: "Order not found"
        };
        return res.status(404).json(errorResponse);
      }
      
      // Get order items with product information
      const orderItems = await ordersStorage.getOrderItems(id);
      const orderItemsWithProducts = await Promise.all(
        orderItems.map(async (item) => {
          const product = await productsStorage.getProduct(item.productId);
          return { 
            ...item, 
            product,
            productName: product?.name || `Product ${item.productId}`,
            unitPrice: item.unitPrice || product?.price || 0,
            totalPrice: item.totalPrice || (product?.price || 0) * item.quantity
          };
        })
      );

      // Get payment method information
      let paymentMethod = null;
      if (order.paymentMethodId) {
        paymentMethod = await paymentMethodsStorage.getPaymentMethod(order.paymentMethodId);
      }

      // Get shipping method information - check both regular and market shipping methods
      let shippingMethod = null;
      if (order.shippingMethodId) {
        // First try regular shipping methods
        shippingMethod = await marketsStorage.getShippingMethod(order.shippingMethodId);
        
        // If not found, check market shipping methods
        if (!shippingMethod) {
          const marketMethods = await marketsStorage.getMarketShippingMethods();
          shippingMethod = marketMethods.find((method: any) => method.id === order.shippingMethodId);
        }
      }
      
      // Calculate total items value using compare prices (original prices before discounts)
      const totalItemsValue = orderItemsWithProducts.reduce((sum, item) => {
        const originalPrice = item.product?.comparePrice || item.product?.price || item.unitPrice || 0;
        return sum + (originalPrice * item.quantity);
      }, 0);
      
      // Calculate product discount from compare prices (sale discount)
      const productDiscount = orderItemsWithProducts.reduce((sum, item) => {
        if (item.product?.comparePrice && item.product.comparePrice > (item.product.price || 0)) {
          const itemDiscount = (item.product.comparePrice - item.product.price) * item.quantity;
          return sum + itemDiscount;
        }
        return sum;
      }, 0);
      
      // Extract applied discounts array safely for promotional discounts
      const appliedDiscountsArray = Array.isArray(order.appliedDiscounts) ? order.appliedDiscounts : [];
      const promoDiscount = appliedDiscountsArray.reduce((sum: number, discount: any) => 
        sum + (discount.discountAmount || 0), 0
      );
      
      // Total discount is sum of product discount and promo discount
      const totalDiscount = productDiscount + promoDiscount;

      // Format currency based on shipping address country for mobile compatibility
      const shippingAddr = order.shippingAddress as { country?: string };
      const currency = shippingAddr?.country === 'HK' ? 'HK$' : 
                      shippingAddr?.country === 'US' ? '$' : 
                      shippingAddr?.country === 'GB' ? '£' : 
                      shippingAddr?.country === 'AU' ? 'A$' : 
                      shippingAddr?.country === 'MO' ? 'HK$' : '$';

      // Get customer information
      let customer = null;
      if (order.customerId) {
        const customerData = await customersStorage.getCustomer(order.customerId);
        if (customerData) {
          customer = {
            id: customerData.id,
            firstName: customerData.firstName,
            lastName: customerData.lastName,
            name: customerData.name,
            email: customerData.email,
            phone: customerData.phone
          };
        }
      }

      // Transform items to API response format
      const itemsApiResponse: OrderItemApiResponse[] = orderItemsWithProducts.map(item => ({
        id: item.id,
        orderId: item.orderId,
        productId: item.productId,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        totalPrice: item.totalPrice,
        fulfillmentStatus: item.fulfillmentStatus,
        fulfilledQuantity: item.fulfilledQuantity,
        trackingNumber: item.trackingNumber,
        shippingCarrier: item.shippingCarrier,
        createdAt: toISOString(item.createdAt),
        product: item.product ? {
          id: item.product.id,
          name: item.product.name,
          sku: item.product.sku || '',
          featuredImageUrl: (item.product as { featuredImageUrl?: string }).featuredImageUrl || null,
          price: item.product.price,
          comparePrice: item.product.comparePrice
        } : undefined
      }));

      // Create calculation model for mobile app compatibility
      const calculationModel = {
        totalItemsValue: totalItemsValue,
        productDiscount: productDiscount,
        promoDiscount: promoDiscount,
        totalDiscount: totalDiscount,
        subtotal: order.subtotalAmount || 0,
        shippingAmount: shippingMethod?.price || order.shippingAmount || 0,
        taxAmount: order.taxAmount || 0,
        finalTotal: order.finalTotal
      };
      
      // Create order model matching mobile app expectations
      const orderModel = {
        id: order.id,
        customerId: order.customerId,
        orderNumber: order.orderNumber,
        status: order.status,
        fulfillmentStatus: order.fulfillmentStatus,
        subtotalAmount: order.subtotalAmount,
        shippingAmount: order.shippingAmount,
        taxAmount: order.taxAmount,
        finalTotal: order.finalTotal,
        paidAt: order.paidAt ? toISOString(order.paidAt) : null,
        paymentFailedAt: order.paymentFailedAt ? toISOString(order.paymentFailedAt) : null,
        cancelledAt: order.cancelledAt ? toISOString(order.cancelledAt) : null,
        createdAt: toISOString(order.createdAt),
        paymentIntentId: order.paymentIntentId
      };
      
      // Return flat structure for order response
      const orderResponse = {
        success: true,
        order: orderModel,
        calculation: calculationModel,
        items: itemsApiResponse,
        currency: currency,
        shippingAddress: order.shippingAddress,
        billingAddress: order.billingAddress,
        shippingMethod: shippingMethod ? {
          id: shippingMethod.id,
          name: shippingMethod.name,
          price: shippingMethod.price,
          estimatedDays: (shippingMethod as { estimatedDays?: number }).estimatedDays || null
        } : null,
        paymentMethod: paymentMethod ? {
          id: paymentMethod.id,
          name: paymentMethod.name,
          description: paymentMethod.description,
          type: paymentMethod.type,
          provider: paymentMethod.provider,
          iconType: paymentMethod.iconType,
          iconName: paymentMethod.iconName,
          isActive: paymentMethod.isActive
        } : null,
        appliedDiscounts: appliedDiscountsArray
      };
      
      res.json(orderResponse);
    } catch (error) {
      console.error("Error fetching order details:", error);
      const errorResponse: OrderErrorResponse = {
        success: false,
        error: "Failed to get order details",
        details: error instanceof Error ? error.message : "Unknown error"
      };
      res.status(500).json(errorResponse);
    }
  });

  // Get order items endpoint
  app.get<OrderIdParams, OrderItemListSuccessResponse | OrderErrorResponse>("/api/orders/:id/items", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const orderItems = await ordersStorage.getOrderItems(id);
      
      // Transform to API response format
      const itemsApiResponse: OrderItemApiResponse[] = orderItems.map(item => ({
        id: item.id,
        orderId: item.orderId,
        productId: item.productId,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        totalPrice: item.totalPrice,
        fulfillmentStatus: item.fulfillmentStatus,
        fulfilledQuantity: item.fulfilledQuantity,
        trackingNumber: item.trackingNumber,
        shippingCarrier: item.shippingCarrier,
        createdAt: toISOString(item.createdAt),
        product: item.product ? {
          id: item.product.id,
          name: item.product.name,
          sku: item.product.sku || '',
          featuredImageUrl: (item.product as { featuredImageUrl?: string }).featuredImageUrl || null,
          price: item.product.price,
          comparePrice: item.product.comparePrice
        } : undefined
      }));
      
      const successResponse: OrderItemListSuccessResponse = {
        success: true,
        data: {
          items: itemsApiResponse
        }
      };
      
      res.json(successResponse);
    } catch (error) {
      console.error("Error fetching order items:", error);
      const errorResponse: OrderErrorResponse = {
        success: false,
        error: "Failed to fetch order items",
        details: error instanceof Error ? error.message : "Unknown error"
      };
      res.status(500).json(errorResponse);
    }
  });

  // Create order endpoint with proper initial status
  app.post<{}, {}, OrderCreateRequestBody>('/api/orders/create', async (req, res) => {
    try {
      const orderData = req.body;

      // Set initial order status for new orders
      const newOrder = {
        ...orderData,
        status: 'pending' as const, // Initial status before payment
        fulfillmentStatus: 'unfulfilled' as const,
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
  app.post<OrderIdByOrderIdParams>('/api/orders/:orderId/cancel', async (req, res) => {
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

      // Release reserved inventory for cancelled order
      try {
        const orderItems = await ordersStorage.getOrderItems(orderId);
        const inventoryUpdates = [];
        for (const item of orderItems) {
          if (item.productId) {
            inventoryUpdates.push({
              productId: item.productId,
              quantity: item.quantity,
              orderId: orderId,
              notes: `Cancellation of order ${order.orderNumber}`
            });
          }
        }
        
        if (inventoryUpdates.length > 0) {
          await InventoryService.releaseReservedInventory(inventoryUpdates);
          console.log(`Released reserved inventory for ${inventoryUpdates.length} products in cancelled order ${orderId}`);
        }
      } catch (inventoryError) {
        console.warn("Could not release reserved inventory:", inventoryError);
      }

      // Cancel order
      await ordersStorage.updateOrder(orderId, {
        status: 'cancelled',
        cancelledAt: toISOString(new Date()),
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

  // Update order endpoint
  app.patch<OrderIdParams, {}, OrderUpdateRequestBody>("/api/orders/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const orderData = req.body;
      const order = await ordersStorage.updateOrder(id, orderData);
      if (!order) {
        return res.status(404).json({ message: "Order not found" });
      }
      res.json(order);
    } catch (error) {
      console.error("Error updating order:", error);
      res.status(500).json({ message: "Failed to update order" });
    }
  });

  // Fulfill order endpoint
  app.post<OrderIdParams>("/api/orders/:id/fulfill", async (req, res) => {
    try {
      const orderId = parseInt(req.params.id);
      const { trackingNumber, shippingCarrier, notifyCustomer, selectedItems, fulfillQuantities } = req.body;

      // Get order to verify it exists
      const order = await ordersStorage.getOrder(orderId);
      if (!order) {
        return res.status(404).json({ message: "Order not found" });
      }

      // Get order items
      const orderItems = await ordersStorage.getOrderItems(orderId);
      
      // Update fulfillment status for selected items (or all items if none specified)
      const itemsToFulfill = selectedItems && selectedItems.length > 0 ? selectedItems : orderItems.map(item => item.id);
      
      for (const itemId of itemsToFulfill) {
        const item = orderItems.find(oi => oi.id === itemId);
        if (item) {
          const fulfillQuantity = fulfillQuantities?.[itemId] || item.quantity;
          
          // Update item fulfillment status
          await ordersStorage.updateOrderItem(itemId, {
            fulfillmentStatus: 'fulfilled',
            fulfilledQuantity: fulfillQuantity,
            trackingNumber: trackingNumber || null,
            shippingCarrier: shippingCarrier || null
          });
        }
      }

      // Check if all items are now fulfilled
      const updatedItems = await ordersStorage.getOrderItems(orderId);
      const allItemsFulfilled = updatedItems.every(item => 
        item.fulfillmentStatus === 'fulfilled' && 
        (item.fulfilledQuantity || 0) >= item.quantity
      );

      // Update order fulfillment status
      const newFulfillmentStatus = allItemsFulfilled ? 'fulfilled' : 'partially_fulfilled';
      await ordersStorage.updateOrder(orderId, {
        fulfillmentStatus: newFulfillmentStatus
      });

      // Finalize inventory for fulfilled items (move from reserved to sold)
      try {
        const inventoryUpdates = [];
        for (const itemId of itemsToFulfill) {
          const item = orderItems.find(oi => oi.id === itemId);
          if (item && item.productId) {
            const fulfillQuantity = fulfillQuantities?.[itemId] || item.quantity;
            inventoryUpdates.push({
              productId: item.productId,
              quantity: fulfillQuantity,
              orderId: orderId,
              notes: `Fulfillment of order ${order.orderNumber}`
            });
          }
        }
        
        if (inventoryUpdates.length > 0) {
          // Add admin user ID to inventory updates for fulfillment
          const adminUserId = (req as { user?: { id: string } }).user?.id;
          const updatesWithAdmin = inventoryUpdates.map(update => ({
            ...update,
            adminUserId: adminUserId,
            notes: `${update.notes} - fulfilled by admin`
          }));
          
          await InventoryService.finalizeInventory(updatesWithAdmin);
          console.log(`Finalized inventory for ${inventoryUpdates.length} products in order ${orderId} by admin ${adminUserId}`);
        }
      } catch (inventoryError) {
        console.warn("Could not finalize inventory:", inventoryError);
      }

      // Create fulfillment batch record (if storage supports it)
      try {
        if (ordersStorage.createFulfillmentBatch) {
          await ordersStorage.createFulfillmentBatch({
            orderId,
            trackingNumber: trackingNumber || '',
            shippingCarrier: shippingCarrier || '',
            fulfilledAt: toISOString(new Date()),
            itemIds: itemsToFulfill,
            notifyCustomer: notifyCustomer || false
          });
        }
      } catch (batchError) {
        console.warn("Could not create fulfillment batch:", batchError);
      }

      res.json({
        success: true,
        message: "Order fulfilled successfully",
        orderId,
        fulfillmentStatus: newFulfillmentStatus,
        trackingNumber,
        shippingCarrier,
        fulfilledItems: itemsToFulfill.length
      });

    } catch (error) {
      console.error("Error fulfilling order:", error);
      res.status(500).json({ 
        success: false,
        message: "Failed to fulfill order",
        error: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // Get fulfillment batches endpoint
  app.get<OrderIdParams>("/api/orders/:id/fulfillment-batches", async (req, res) => {
    try {
      const orderId = parseInt(req.params.id);
      
      // Check if order exists
      const order = await ordersStorage.getOrder(orderId);
      if (!order) {
        return res.status(404).json({ message: "Order not found" });
      }

      // Return empty array if no fulfillment batch support
      // In a full implementation, this would query fulfillment_batches table
      res.json([]);
    } catch (error) {
      console.error("Error fetching fulfillment batches:", error);
      res.status(500).json({ message: "Failed to get fulfillment batches" });
    }
  });

  // Manual payment confirmation endpoint
  app.post("/api/orders/:id/confirm-payment", adminAuth, async (req, res) => {
    try {
      const orderId = parseInt(req.params.id);
      const adminUserId = (req as { user?: { id: string } }).user?.id; // Get admin user ID from authenticated request
      
      // Get order details
      const order = await ordersStorage.getOrder(orderId);
      if (!order) {
        return res.status(404).json({ error: 'Order not found' });
      }

      // Verify this is a manual payment order that's pending
      const paymentMethodId = (order as { paymentMethodId?: number }).paymentMethodId;
      if (!paymentMethodId) {
        return res.status(400).json({ 
          error: 'Missing payment method',
          message: 'Order does not have a valid payment method ID'
        });
      }
      const paymentMethod = await paymentMethodsStorage.getPaymentMethod(paymentMethodId);
      if (!paymentMethod || paymentMethod.type !== 'manual') {
        return res.status(400).json({ 
          error: 'Invalid payment method',
          message: 'This endpoint is only for manual payment methods'
        });
      }

      if (order.status !== 'pending') {
        return res.status(400).json({ 
          error: 'Invalid order status',
          message: `Order status is '${order.status}'. Only pending orders can be confirmed.`
        });
      }

      // Update order status to paid
      await ordersStorage.updateOrder(orderId, {
        status: 'paid',
        paidAt: toISOString(new Date()),
      });

      console.log(`Manual payment confirmed for order ${orderId} (${order.orderNumber}) by admin ${adminUserId}`);

      res.json({
        success: true,
        message: 'Payment confirmed successfully',
        orderId,
        status: 'paid'
      });

    } catch (error) {
      console.error('Error confirming manual payment:', error);
      res.status(500).json({ 
        error: 'Failed to confirm payment',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // Manual payment rejection endpoint
  app.post("/api/orders/:id/reject-payment", adminAuth, async (req, res) => {
    try {
      const orderId = parseInt(req.params.id);
      const adminUserId = (req as { user?: { id: string } }).user?.id; // Get admin user ID from authenticated request
      
      // Get order details
      const order = await ordersStorage.getOrder(orderId);
      if (!order) {
        return res.status(404).json({ error: 'Order not found' });
      }

      // Verify this is a manual payment order that's pending
      const paymentMethodId = (order as { paymentMethodId?: number }).paymentMethodId;
      if (!paymentMethodId) {
        return res.status(400).json({ 
          error: 'Missing payment method',
          message: 'Order does not have a valid payment method ID'
        });
      }
      const paymentMethod = await paymentMethodsStorage.getPaymentMethod(paymentMethodId);
      if (!paymentMethod || paymentMethod.type !== 'manual') {
        return res.status(400).json({ 
          error: 'Invalid payment method',
          message: 'This endpoint is only for manual payment methods'
        });
      }

      if (order.status !== 'pending') {
        return res.status(400).json({ 
          error: 'Invalid order status',
          message: `Order status is '${order.status}'. Only pending orders can be rejected.`
        });
      }

      // Release reserved inventory for rejected payment order
      try {
        const orderItems = await ordersStorage.getOrderItems(orderId);
        const inventoryUpdates = [];
        for (const item of orderItems) {
          if (item.productId) {
            inventoryUpdates.push({
              productId: item.productId,
              quantity: item.quantity,
              orderId: orderId,
              adminUserId: adminUserId, // Track which admin rejected the payment
              notes: `Manual payment rejection for order ${order.orderNumber} by admin`
            });
          }
        }
        
        if (inventoryUpdates.length > 0) {
          await InventoryService.releaseReservedInventory(inventoryUpdates);
          console.log(`Released reserved inventory for ${inventoryUpdates.length} products in rejected payment order ${orderId} by admin ${adminUserId}`);
        }
      } catch (inventoryError) {
        console.warn("Could not release reserved inventory:", inventoryError);
      }

      // Update order status to payment_failed
      await ordersStorage.updateOrder(orderId, {
        status: 'payment_failed',
        paymentFailedAt: toISOString(new Date()),
      });

      console.log(`Manual payment rejected for order ${orderId} (${order.orderNumber}) by admin ${adminUserId}`);

      res.json({
        success: true,
        message: 'Payment rejection processed successfully',
        orderId,
        status: 'payment_failed'
      });

    } catch (error) {
      console.error('Error rejecting manual payment:', error);
      res.status(500).json({ 
        error: 'Failed to reject payment',
        message: error instanceof Error ? error.message : 'Unknown error'
      });
    }
  });

  // Delete order endpoint
  app.delete<OrderIdParams>("/api/orders/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const success = await ordersStorage.deleteOrder(id);
      if (!success) {
        return res.status(404).json({ message: "Order not found" });
      }
      res.status(204).end();
    } catch (error) {
      console.error("Error deleting order:", error);
      res.status(500).json({ message: "Failed to delete order" });
    }
  });
}