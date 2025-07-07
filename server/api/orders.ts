import { Express, Request, Response } from 'express';
import { IStorage } from '../storage';
import { adminAuth, customerAuth, AuthenticatedRequest } from '../middleware/auth';
import { insertOrderSchema, insertOrderItemSchema } from '@shared/schema';
import { ZodError } from 'zod';

export function registerOrderRoutes(app: Express, storage: IStorage) {
  // Error handler for validation errors
  const handleZodError = (err: ZodError, res: Response) => {
    return res.status(400).json({ 
      message: "Validation error", 
      errors: err.errors.map(e => ({ field: e.path.join('.'), message: e.message }))
    });
  };

  // Get all orders with customer and product details
  app.get("/api/orders", async (req: Request, res: Response) => {
    try {
      const orders = await storage.getOrders();
      // Enrich orders with customer data, order items, and product details
      const ordersWithCustomers = await Promise.all(
        orders.map(async (order) => {
          const customer = await storage.getCustomer(order.customerId);
          const orderItemsList = await storage.getOrderItems(order.id);
          const itemCount = orderItemsList.reduce((total, item) => total + item.quantity, 0);
          
          // Get product details for each order item
          const itemsWithProducts = await Promise.all(
            orderItemsList.map(async (item) => {
              const product = await storage.getProduct(item.productId);
              return {
                ...item,
                product,
                productName: product?.name || `Product ${item.productId}`,
                unitPrice: item.unitPrice || product?.price || 0,
                totalPrice: item.totalPrice || (product?.price || 0) * item.quantity
              };
            })
          );
          
          return { ...order, customer, itemCount, items: itemsWithProducts };
        })
      );
      res.json(ordersWithCustomers);
    } catch (error) {
      res.status(500).json({ message: "Failed to get orders" });
    }
  });

  // Get single order by ID with full details
  app.get("/api/orders/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const order = await storage.getOrder(id);
      if (!order) {
        return res.status(404).json({ message: "Order not found" });
      }
      
      // Get order items with product information
      const orderItemsList = await storage.getOrderItems(id);
      const orderItemsWithProducts = await Promise.all(
        orderItemsList.map(async (item) => {
          const product = await storage.getProduct(item.productId);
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
        paymentMethod = await storage.getPaymentMethod(order.paymentMethodId);
      }

      // Get shipping method information
      let shippingMethod = null;
      if (order.shippingMethodId) {
        shippingMethod = await storage.getShippingMethod(order.shippingMethodId);
      }

      // Get customer information
      const customer = await storage.getCustomer(order.customerId);
      
      res.json({
        ...order,
        items: orderItemsWithProducts,
        paymentMethod,
        shippingMethod,
        customer
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to get order" });
    }
  });

  // Create new order (admin)
  app.post("/api/orders", async (req: Request, res: Response) => {
    try {
      const orderData = insertOrderSchema.parse(req.body);
      
      // Import price calculation functions
      const { validatePriceCalculation, calculateOrderTotal } = await import('../priceCalculation');
      
      // Handle guest customers by creating a customer record if needed
      let customerId = orderData.customerId;
      if (customerId.startsWith('guest-')) {
        // Create a guest customer record with unique email to avoid conflicts
        const shippingAddress = orderData.shippingAddress as any;
        const userEmail = shippingAddress?.email;
        
        // Check if customer with this email already exists
        let existingCustomer = null;
        if (userEmail) {
          try {
            existingCustomer = await storage.getCustomerByEmail(userEmail);
          } catch (error) {
            console.log("No existing customer found for email:", userEmail);
          }
        }

        if (existingCustomer) {
          // Use existing customer for the order
          customerId = existingCustomer.id;
          orderData.customerId = customerId;
          console.log("Using existing customer ID:", customerId);
        } else {
          // Create new guest customer with unique email to avoid conflicts
          const timestamp = Date.now();
          const randomId = Math.random().toString(36).substr(2, 9);
          const uniqueGuestEmail = `guest-${timestamp}-${randomId}@guest.local`;
          
          const guestCustomerData = {
            email: uniqueGuestEmail,
            firstName: shippingAddress?.firstName || 'Guest',
            lastName: shippingAddress?.lastName || 'Customer',
            name: `${shippingAddress?.firstName || 'Guest'} ${shippingAddress?.lastName || 'Customer'}`,
            password: 'guest',
            phone: shippingAddress?.phone || '',
            address: shippingAddress?.address || '',
            city: shippingAddress?.city || '',
            state: shippingAddress?.state || '',
            country: shippingAddress?.country || '',
            zipCode: shippingAddress?.zipCode || '',
            marketingConsent: false,
            termsAccepted: true,
            privacyPolicyAccepted: true,
            dataCollectionConsent: true,
            emailNotifications: false,
            smsNotifications: false
          };

          try {
            const newCustomer = await storage.createCustomer(guestCustomerData);
            customerId = newCustomer.id;
            orderData.customerId = customerId;
            console.log("Created new guest customer ID:", customerId);
          } catch (error) {
            console.error("Failed to create guest customer:", error);
            return res.status(500).json({ message: "Failed to create customer for order" });
          }
        }
      }

      const newOrder = await storage.createOrder({
        ...orderData,
        customerId,
        orderNumber: `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 6).toUpperCase()}`
      });
      
      res.status(201).json(newOrder);
    } catch (error) {
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      res.status(500).json({ message: "Failed to create order" });
    }
  });

  // Update order
  app.patch("/api/orders/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const orderData = insertOrderSchema.partial().parse(req.body);
      const updatedOrder = await storage.updateOrder(id, orderData);
      res.json(updatedOrder);
    } catch (error) {
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      res.status(500).json({ message: "Failed to update order" });
    }
  });

  // Delete order
  app.delete("/api/orders/:id", async (req: Request, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      await storage.deleteOrder(id);
      res.status(204).send();
    } catch (error) {
      res.status(500).json({ message: "Failed to delete order" });
    }
  });

  // Get order items for a specific order
  app.get("/api/orders/:orderId/items", async (req: Request, res: Response) => {
    try {
      const orderId = parseInt(req.params.orderId);
      const orderItems = await storage.getOrderItems(orderId);
      
      // Enrich with product information
      const enrichedItems = await Promise.all(
        orderItems.map(async (item) => {
          const product = await storage.getProduct(item.productId);
          return {
            ...item,
            product,
            productName: product?.name || `Product ${item.productId}`
          };
        })
      );
      
      res.json(enrichedItems);
    } catch (error) {
      res.status(500).json({ message: "Failed to get order items" });
    }
  });

  // Add item to order
  app.post("/api/orders/:orderId/items", async (req: Request, res: Response) => {
    try {
      const orderId = parseInt(req.params.orderId);
      const itemData = insertOrderItemSchema.parse({
        ...req.body,
        orderId
      });
      const newItem = await storage.createOrderItem(itemData);
      res.status(201).json(newItem);
    } catch (error) {
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      res.status(500).json({ message: "Failed to create order item" });
    }
  });

  // Order fulfillment route with batch tracking
  app.post("/api/orders/:orderId/fulfill", adminAuth, async (req: Request, res: Response) => {
    try {
      const orderId = parseInt(req.params.orderId);
      const { itemIds, trackingNumber, shippingCarrier, notifyCustomer, fulfillQuantities } = req.body;

      if (!itemIds || !Array.isArray(itemIds) || itemIds.length === 0) {
        return res.status(400).json({ message: "Item IDs are required" });
      }

      // Validate that the order exists
      const order = await storage.getOrder(orderId);
      if (!order) {
        return res.status(404).json({ message: "Order not found" });
      }

      // Get next batch identifier (F1, F2, F3, etc.)
      const batchIdentifier = await storage.getNextBatchIdentifier(orderId);

      // Calculate total items and quantities for this batch
      const originalOrderItems = await storage.getOrderItems(orderId);
      let totalItemsCount = 0;
      let totalQuantity = 0;
      const batchItems = [];

      for (const itemId of itemIds) {
        const originalItem = originalOrderItems.find(item => item.id === itemId);
        const quantityToFulfill = fulfillQuantities ? fulfillQuantities[itemId] : originalItem?.quantity || 0;
        
        if (quantityToFulfill > 0 && originalItem) {
          totalItemsCount++;
          totalQuantity += quantityToFulfill;
          batchItems.push({
            orderItemId: itemId,
            quantityFulfilled: quantityToFulfill,
            originalItem
          });
        }
      }

      if (batchItems.length === 0) {
        return res.status(400).json({ message: "No items with quantity > 0 to fulfill" });
      }

      // Create fulfillment batch
      const fulfillmentBatch = await storage.createFulfillmentBatch({
        orderId,
        batchIdentifier,
        itemsCount: totalItemsCount,
        totalQuantity,
        trackingNumber: trackingNumber || null,
        shippingCarrier: shippingCarrier || null,
        fulfillmentDate: new Date(),
        status: 'fulfilled'
      });

      // Create batch items and update order item fulfillment
      for (const batchItem of batchItems) {
        // Create fulfillment batch item record
        await storage.createFulfillmentBatchItem({
          batchId: fulfillmentBatch.id,
          orderItemId: batchItem.orderItemId,
          quantityFulfilled: batchItem.quantityFulfilled,
          productId: batchItem.originalItem.productId
        });

        // Update order item with fulfilled quantity
        const currentFulfilled = batchItem.originalItem.fulfilledQuantity || 0;
        const newFulfilledQuantity = currentFulfilled + batchItem.quantityFulfilled;
        
        await storage.updateOrderItem(batchItem.orderItemId, {
          fulfilledQuantity: newFulfilledQuantity,
          fulfillmentStatus: newFulfilledQuantity >= batchItem.originalItem.quantity ? 'fulfilled' : 'partially_fulfilled'
        });
      }

      // Update overall order fulfillment status
      const allOrderItems = await storage.getOrderItems(orderId);
      const allFulfilled = allOrderItems.every(item => 
        (item.fulfilledQuantity || 0) >= item.quantity
      );
      const someFulfilled = allOrderItems.some(item => 
        (item.fulfilledQuantity || 0) > 0
      );

      let orderStatus = 'pending';
      if (allFulfilled) {
        orderStatus = 'fulfilled';
      } else if (someFulfilled) {
        orderStatus = 'partially_fulfilled';
      }

      await storage.updateOrder(orderId, {
        fulfillmentStatus: orderStatus as any
      });

      res.json({
        message: "Fulfillment completed successfully",
        batchId: fulfillmentBatch.id,
        batchIdentifier: fulfillmentBatch.batchIdentifier,
        itemsCount: totalItemsCount,
        totalQuantity,
        orderStatus
      });

    } catch (error) {
      console.error("Fulfillment error:", error);
      res.status(500).json({ message: "Failed to fulfill order items" });
    }
  });

  // Get fulfillment batches for an order
  app.get("/api/orders/:orderId/fulfillment-batches", adminAuth, async (req: Request, res: Response) => {
    try {
      const orderId = parseInt(req.params.orderId);
      
      const batches = await storage.getFulfillmentBatches(orderId);
      
      // Enrich each batch with its items
      const enrichedBatches = await Promise.all(
        batches.map(async (batch) => {
          const batchItems = await storage.getFulfillmentBatchItems(batch.id);
          return {
            ...batch,
            items: batchItems
          };
        })
      );
      
      res.json(enrichedBatches);
    } catch (error) {
      console.error("Error fetching fulfillment batches:", error);
      res.status(500).json({ message: "Failed to get fulfillment batches" });
    }
  });

  // Update fulfillment batch (tracking info)
  app.patch("/api/orders/:orderId/fulfillment-batches/:batchId", adminAuth, async (req: Request, res: Response) => {
    try {
      const batchId = parseInt(req.params.batchId);
      const { trackingNumber, shippingCarrier } = req.body;
      
      const updatedBatch = await storage.updateFulfillmentBatch(batchId, {
        trackingNumber,
        shippingCarrier,
        updatedAt: new Date()
      });
      
      res.json(updatedBatch);
    } catch (error) {
      console.error("Error updating fulfillment batch:", error);
      res.status(500).json({ message: "Failed to update fulfillment batch" });
    }
  });

  // Guest order creation API - accepts cart items in request body
  app.post("/api/shop/orders/guest", async (req: Request, res: Response) => {
    try {
      const { cartItems, shippingAddress, billingAddress, shippingMethodId, paymentMethodId, promoCode, marketId } = req.body;
      
      if (!cartItems || !Array.isArray(cartItems) || cartItems.length === 0) {
        return res.status(400).json({ error: 'Cart items are required' });
      }
      
      if (!shippingAddress) {
        return res.status(400).json({ error: 'Shipping address is required' });
      }
      
      // Import price calculation functions
      const { calculateOrderTotal } = await import('../priceCalculation');
      
      // Calculate order total server-side
      const calculationResult = await calculateOrderTotal(
        cartItems,
        promoCode,
        shippingMethodId,
        undefined, // regionCode - not needed for guest orders
        marketId
      );
      
      if (!calculationResult.success) {
        return res.status(400).json({ error: calculationResult.error });
      }
      
      // Generate unique guest customer ID
      const timestamp = Date.now();
      const randomId = Math.random().toString(36).substr(2, 9);
      const guestCustomerId = `guest-${timestamp}-${randomId}`;
      const uniqueGuestEmail = `${guestCustomerId}@guest.local`;
      
      // Check if customer with shipping email already exists to avoid duplicates
      let existingCustomer = null;
      if (shippingAddress.email) {
        try {
          existingCustomer = await storage.getCustomerByEmail(shippingAddress.email);
        } catch (error) {
          // Customer doesn't exist, which is fine for guest orders
        }
      }
      
      let customerId;
      if (existingCustomer) {
        customerId = existingCustomer.id;
        console.log("Using existing customer for guest order:", customerId);
      } else {
        // Create guest customer record
        const guestCustomerData = {
          email: uniqueGuestEmail, // Use unique email to prevent conflicts
          firstName: shippingAddress.firstName || 'Guest',
          lastName: shippingAddress.lastName || 'Customer',
          name: `${shippingAddress.firstName || 'Guest'} ${shippingAddress.lastName || 'Customer'}`,
          password: 'guest',
          phone: shippingAddress.phone || '',
          address: shippingAddress.address || '',
          city: shippingAddress.city || '',
          state: shippingAddress.state || '',
          country: shippingAddress.country || '',
          zipCode: shippingAddress.zipCode || '',
          marketingConsent: false,
          termsAccepted: true,
          privacyPolicyAccepted: true,
          dataCollectionConsent: true,
          emailNotifications: false,
          smsNotifications: false
        };

        const newCustomer = await storage.createCustomer(guestCustomerData);
        customerId = newCustomer.id;
        console.log("Created guest customer for order:", customerId);
      }
      
      // Resolve payment method
      let resolvedPaymentMethodId = paymentMethodId;
      if (!resolvedPaymentMethodId) {
        const paymentMethods = await storage.getPaymentMethods();
        const defaultMethod = paymentMethods.find(pm => pm.name === 'Credit Card' || pm.type === 'credit_card');
        resolvedPaymentMethodId = defaultMethod?.id || paymentMethods[0]?.id;
      }
      
      // Get shipping method for final total calculation
      let shippingMethod = null;
      if (shippingMethodId) {
        try {
          // Try market shipping methods first
          const marketShippingMethods = await storage.getMarketShippingMethods();
          shippingMethod = marketShippingMethods.find(sm => sm.id === shippingMethodId);
          
          // Fallback to regular shipping methods if not found
          if (!shippingMethod) {
            shippingMethod = await storage.getShippingMethod(shippingMethodId);
          }
        } catch (error) {
          console.warn("Could not resolve shipping method:", error);
        }
      }
      
      // Get currency symbol based on shipping address country
      const getCountryCurrency = (countryCode: string) => {
        const currencyMap: { [key: string]: string } = {
          'HK': 'HK$',
          'MO': 'HK$',
          'US': '$',
          'GB': '£',
          'AU': 'A$',
          'CA': 'C$',
          'EU': '€',
          'JP': '¥'
        };
        return currencyMap[countryCode?.toUpperCase()] || 'HK$';
      };
      
      const currencySymbol = getCountryCurrency(shippingAddress.country);
      
      // Create order
      const orderData = {
        customerId,
        orderNumber: `ORD-${timestamp}-${randomId.toUpperCase()}`,
        status: 'pending',
        fulfillmentStatus: 'unfulfilled',
        paymentStatus: 'pending',
        shippingAddress: JSON.stringify(shippingAddress),
        billingAddress: JSON.stringify(billingAddress || shippingAddress),
        shippingMethodId: shippingMethodId || null,
        paymentMethodId: resolvedPaymentMethodId,
        currency: currencySymbol,
        subtotal: calculationResult.subtotal,
        discountAmount: calculationResult.totalDiscount || 0,
        shippingCost: calculationResult.shipping || 0,
        taxAmount: calculationResult.tax || 0,
        total: calculationResult.finalTotal,
        notes: `Guest order - ${shippingAddress.email || 'No email provided'}`
      };
      
      const newOrder = await storage.createOrder(orderData);
      
      // Create order items
      const orderItems = [];
      for (const item of cartItems) {
        const product = await storage.getProduct(item.productId);
        const orderItemData = {
          orderId: newOrder.id,
          productId: item.productId,
          quantity: item.quantity,
          unitPrice: product?.price || 0,
          totalPrice: (product?.price || 0) * item.quantity,
          fulfillmentStatus: 'unfulfilled' as const
        };
        
        const orderItem = await storage.createOrderItem(orderItemData);
        orderItems.push({
          ...orderItem,
          product: {
            name: product?.name,
            imageUrl: product?.imageUrl
          }
        });
      }
      
      // Return comprehensive order data matching authenticated API format
      res.status(201).json({
        id: newOrder.id,
        orderNumber: newOrder.orderNumber,
        status: newOrder.status,
        total: newOrder.total,
        currency: currencySymbol,
        items: orderItems,
        shippingAddress: JSON.parse(newOrder.shippingAddress),
        calculation: {
          totalItemsValue: calculationResult.subtotal,
          couponDiscount: calculationResult.couponDiscount || 0,
          salesDiscount: calculationResult.salesDiscount || 0,
          subtotal: calculationResult.subtotal,
          shipping: calculationResult.shipping || 0,
          tax: calculationResult.tax || 0,
          finalTotal: calculationResult.finalTotal
        },
        createdAt: newOrder.createdAt
      });
      
    } catch (error) {
      console.error('Guest order creation error:', error);
      res.status(500).json({ error: 'Failed to create guest order' });
    }
  });

  // Get all orders for authenticated user with comprehensive details
  app.get("/api/shop/orders", customerAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const customerId = req.user!.id;
      
      // Get all orders for the customer
      const orders = await storage.getOrdersByCustomerId(customerId);
      
      if (!orders || orders.length === 0) {
        return res.json([]);
      }
      
      // Transform each order to match guest API format
      const transformedOrders = [];
      
      for (const order of orders) {
        // Get order items with product details
        const orderItemsList = await storage.getOrderItems(order.id);
        const enrichedItems = [];
        
        for (const item of orderItemsList) {
          const product = await storage.getProduct(item.productId);
          
          // Use stored prices if available, otherwise calculate from current product price
          const unitPrice = item.unitPrice > 0 ? item.unitPrice : (product?.price || 0);
          const storedTotalPrice = item.totalPrice > 0 ? item.totalPrice : 0;
          const calculatedTotalPrice = unitPrice * item.quantity;
          const totalPrice = storedTotalPrice > 0 ? storedTotalPrice : calculatedTotalPrice;
          
          // Calculate compare at price totals if available
          const compareAtPrice = product?.comparePrice || 0;
          const totalComparePrice = compareAtPrice * item.quantity;
          
          enrichedItems.push({
            id: item.id,
            productId: item.productId,
            quantity: item.quantity,
            unitPrice: unitPrice,
            totalPrice: totalPrice,
            totalComparePrice: totalComparePrice,
            product: {
              name: product?.name || `Product ${item.productId}`,
              imageUrl: product?.imageUrl,
              description: product?.description,
              sku: product?.sku
            }
          });
        }
        
        // Parse addresses
        let shippingAddress = {};
        let billingAddress = {};
        try {
          if (order.shippingAddress) {
            shippingAddress = JSON.parse(order.shippingAddress);
          }
          if (order.billingAddress) {
            billingAddress = JSON.parse(order.billingAddress);
          }
        } catch (e) {
          console.warn("Failed to parse order addresses:", e);
        }
        
        transformedOrders.push({
          id: order.id,
          orderNumber: order.orderNumber,
          status: order.status,
          total: order.total || 0,
          currency: order.currency || 'HK$',
          items: enrichedItems,
          shippingAddress,
          billingAddress,
          calculation: {
            totalItemsValue: order.subtotal || 0,
            couponDiscount: 0, // Could be enhanced with stored discount data
            salesDiscount: 0,
            subtotal: order.subtotal || 0,
            shipping: order.shippingCost || 0,
            tax: order.taxAmount || 0,
            finalTotal: order.total || 0
          },
          createdAt: order.createdAt,
          updatedAt: order.updatedAt
        });
      }
      
      // Sort by creation date (newest first)
      transformedOrders.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      
      res.json(transformedOrders);
      
    } catch (error) {
      console.error('Error fetching user orders:', error);
      res.status(500).json({ error: 'Failed to fetch orders' });
    }
  });
}