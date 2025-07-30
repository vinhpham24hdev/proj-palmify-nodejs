import type { Express, Request, Response } from "express";
import { shopStorage } from '../../storage/shop';
import { customersStorage } from '../../storage/customers';
import { 
  customerAuth,
  AuthenticatedRequest 
} from '../../middleware/auth';
import { calculateOrderTotal } from '../../services/priceCalculation';
import { ordersStorage } from '../../storage/orders';
import { productsStorage } from '../../storage/products';
import { marketsStorage } from '../../storage/markets';
import { activitiesStorage } from '../../storage/activities';
import { paymentMethodsStorage } from '../../storage/payments';
import InventoryService from '../../services/inventoryService';
import { db } from '../../db';
import { orders, orderItems, activities } from '../../../shared/schema';
import type {
  // Request Bodies
  CalculatePriceRequestBody,
  OrderSummaryRequestBody,
  ValidateDiscountRequestBody,
  CreateOrderRequestBody,
  CreateGuestOrderRequestBody,
  
  // Response Types
  CalculatePriceResponse,
  OrderSummaryResponse,
  ValidateDiscountResponse,
  CreateOrderResponse,
  CreateGuestOrderResponse,
  GetOrdersResponse,
  
  // Parameter Types
  CalculatePriceParams,
  OrderSummaryParams,
  ValidateDiscountParams,
  CreateOrderParams,
  CreateGuestOrderParams,
  GetOrdersParams,
  
  // Query Types
  CalculatePriceQuery,
  OrderSummaryQuery,
  ValidateDiscountQuery,
  CreateOrderQuery,
  CreateGuestOrderQuery,
  GetOrdersQuery
} from '../../../types/shopOrders';

export function registerOrderRoutes(app: Express): void {
  
  // Price Calculation
  app.post<CalculatePriceParams, CalculatePriceResponse, CalculatePriceRequestBody, CalculatePriceQuery>("/api/shop/calculate-price", async (req, res) => {
    try {
      const { 
        cartItems: frontendCartItems = [], 
        promoCodes = [], 
        shippingMethodId, 
        marketId, 
        country = 'HK',
        email // Added email field for discount usage tracking
      } = req.body;
      
      // Validate required parameters
      if (!Array.isArray(frontendCartItems)) {
        return res.status(400).json({ 
          message: "Cart items array is required",
          appliedDiscounts: [],
          ignoredDiscounts: []
        });
      }

      if (frontendCartItems.length === 0) {
        return res.json({
          isEmpty: true,
          message: "Cart is empty",
          itemCount: 0,
          currency: country === 'HK' ? 'HK$' : '$',
          items: [],
          appliedDiscounts: [],
          ignoredDiscounts: [],
          breakdown: {
            totalItemsValue: 0,
            productDiscount: 0,
            salesDiscount: 0,
            promoDiscount: 0,
            buyXGetYDiscount: 0,
            totalDiscount: 0,
            subtotal: 0,
            shippingCost: 0,
            taxAmount: 0,
            finalTotal: 0,
            salesDiscountDetails: {
              itemsOnSale: 0,
              totalSavings: 0,
              averageDiscountPercentage: 0
            }
          }
        });
      }

      // Enrich cart items with full product data
      const enrichedCartItems = await Promise.all(
        frontendCartItems.map(async (item) => {
          const product = await productsStorage.getProduct(item.productId);
          if (!product) {
            throw new Error(`Product with ID ${item.productId} not found`);
          }
          return {
            ...item,
            product,
            unitPrice: product.price || 0,
            totalPrice: (product.price || 0) * item.quantity,
            totalComparePrice: (product.comparePrice || 0) * item.quantity
          };
        })
      );

      // Calculate order total using simplified parameter approach
      // Pass customerEmail directly - calculateOrderTotal will build validation context internally
      const calculation = await calculateOrderTotal(
        enrichedCartItems,
        promoCodes, // promoCodes are already strings
        shippingMethodId,
        marketId,
        email || '' // Pass customer email directly
      );

      // Extract discount results from calculation
      const appliedDiscounts = calculation.validatedDiscounts?.appliedDiscounts || [];
      const ignoredDiscounts = calculation.validatedDiscounts?.ignoredDiscounts || [];

      // Create final response with proper format
      const response = {
        items: enrichedCartItems,
        itemCount: enrichedCartItems.reduce((total, item) => total + item.quantity, 0),
        currency: country === 'HK' ? 'HK$' : '$',
        appliedDiscounts,
        ignoredDiscounts,
        breakdown: {
          totalItemsValue: calculation.totalItemsValue,
          productDiscount: calculation.productDiscount,
          salesDiscount: calculation.salesDiscount,
          promoDiscount: calculation.promoDiscount,
          buyXGetYDiscount: 0, // Not calculated in current system
          totalDiscount: calculation.totalDiscount,
          subtotal: calculation.subtotal,
          shippingCost: calculation.shippingCost,
          taxAmount: calculation.taxAmount,
          finalTotal: calculation.finalTotal,
          salesDiscountDetails: calculation.salesDiscountDetails
        }
      };
      
      res.json(response);
    } catch (error) {
      console.error("Price calculation error:", error);
      res.status(500).json({ 
        message: "Failed to calculate price",
        error: process.env.NODE_ENV === 'development' ? (error as Error).message : 'Internal server error',
        appliedDiscounts: [],
        ignoredDiscounts: []
      });
    }
  });

  // Order Summary for authenticated users
  app.post<OrderSummaryParams, OrderSummaryResponse, OrderSummaryRequestBody, OrderSummaryQuery>("/api/shop/order-summary", customerAuth, async (req: AuthenticatedRequest<OrderSummaryParams, OrderSummaryResponse, OrderSummaryRequestBody, OrderSummaryQuery>, res: Response) => {
    try {
      const customerId = req.user!.id;
      const { 
        promoCodes = [], 
        shippingMethodId, 
        marketId, 
        country = 'HK' 
      } = req.body;
      
      // Get cart items for authenticated user
      const cartItems = await shopStorage.getCartItems(customerId);
      
      if (cartItems.length === 0) {
        const currencySymbol = country === 'HK' ? 'HK$' : '$';
        return res.json({
          isEmpty: true,
          currency: currencySymbol,
          itemCount: 0,
          items: [],
          breakdown: {
            totalItemsValue: 0,
            productDiscount: 0,
            salesDiscount: 0,
            promoDiscount: 0,
            buyXGetYDiscount: 0,
            totalDiscount: 0,
            subtotal: 0,
            shippingCost: 0,
            taxAmount: 0,
            finalTotal: 0,
            salesDiscountDetails: {
              itemsOnSale: 0,
              totalSavings: 0,
              averageDiscountPercentage: 0
            }
          },
          display: {
            totalItemsValue: `${currencySymbol}0.00`,
            productDiscount: null,
            promoDiscount: null,
            totalDiscount: null,
            subtotal: `${currencySymbol}0.00`,
            shippingCost: 'Free',
            taxAmount: null,
            finalTotal: `${currencySymbol}0.00`
          },
          shipping: {
            selectedMethod: null,
            availableMethods: [],
            freeShippingThreshold: 0,
            freeShippingProgress: 0,
            amountForFreeShipping: null,
            qualifiesForFreeShipping: false,
            freeShippingSupported: false
          },
          checkout: {
            canProceed: false,
            requiresShipping: true,
            requiresPayment: true,
            orderTotal: 0,
            itemCount: 0
          },
          validatedDiscounts: {
            appliedDiscounts: [],
            ignoredDiscounts: []
          }
        });
      }
      
      // Enrich cart items with product details for accurate calculations
      const enrichedCartItems = [];
      for (const cartItem of cartItems) {
        const product = await productsStorage.getProduct(cartItem.productId);
        if (product) {
          enrichedCartItems.push({
            id: cartItem.id,
            cartId: cartItem.id, // Add explicit cartId field for frontend identification
            productId: cartItem.productId,
            quantity: cartItem.quantity,
            product: {
              id: product.id,
              name: product.name,
              price: product.price,
              comparePrice: product.comparePrice || product.price,
              imageUrl: product.imageUrl,
              description: product.description,
              sku: product.sku
            },
            unitPrice: product.price,
            totalPrice: product.price * cartItem.quantity,
            totalComparePrice: (product.comparePrice || product.price) * cartItem.quantity,
            savings: product.comparePrice ? (product.comparePrice - product.price) * cartItem.quantity : 0
          });
        }
      }
      
      // Prepare cart items for price calculation (need simpler structure for calculation)
      const calculationCartItems = enrichedCartItems.map(item => ({
        id: item.id,
        productId: item.productId,
        quantity: item.quantity,
        customerId: customerId, // Add customerId for discount validation
        product: item.product
      }));
      
      // Calculate total using enriched cart items with product details
      // Get customer email for discount validation
      const customer = await customersStorage.getCustomer(customerId);
      const customerEmail = customer?.email || '';
      
      const calculation = await calculateOrderTotal(
        calculationCartItems,
        promoCodes,
        shippingMethodId,
        marketId,
        customerEmail
      );
      
      // Format currency based on country
      const currencySymbol = country === 'HK' ? 'HK$' : 
                           country === 'MO' ? 'HK$' : 
                           country === 'US' ? '$' : 
                           country === 'GB' ? '£' : 
                           country === 'AU' ? 'A$' : '$';
      
      // Calculate item count
      const totalItems = enrichedCartItems.reduce((sum, item) => sum + item.quantity, 0);
      
      // Build comprehensive response matching guest API format
      const response = {
        isEmpty: false,
        currency: currencySymbol,
        itemCount: totalItems,
        
        // Individual cart items with calculations (including cartId for frontend)
        items: enrichedCartItems,
        
        // Price breakdown for order summary display
        breakdown: {
          totalItemsValue: calculation.totalItemsValue,
          productDiscount: calculation.productDiscount,
          promoDiscount: calculation.promoDiscount,
          totalDiscount: calculation.totalDiscount,
          subtotal: calculation.subtotal,
          shippingCost: calculation.shippingCost,
          taxAmount: calculation.taxAmount,
          finalTotal: calculation.finalTotal
        },
        
        // Formatted display values
        display: {
          totalItemsValue: `${currencySymbol}${calculation.totalItemsValue.toFixed(2)}`,
          productDiscount: calculation.productDiscount > 0 ? `-${currencySymbol}${calculation.productDiscount.toFixed(2)}` : null,
          promoDiscount: calculation.promoDiscount > 0 ? `-${currencySymbol}${calculation.promoDiscount.toFixed(2)}` : null,
          totalDiscount: calculation.totalDiscount > 0 ? `-${currencySymbol}${calculation.totalDiscount.toFixed(2)}` : null,
          subtotal: `${currencySymbol}${calculation.subtotal.toFixed(2)}`,
          shippingCost: calculation.shippingCost === 0 ? 'Free' : `${currencySymbol}${calculation.shippingCost.toFixed(2)}`,
          taxAmount: calculation.taxAmount > 0 ? `${currencySymbol}${calculation.taxAmount.toFixed(2)}` : null,
          finalTotal: `${currencySymbol}${calculation.finalTotal.toFixed(2)}`
        },
        
        // All discount information now in validatedDiscounts
        validatedDiscounts: calculation.validatedDiscounts,
        
        // Shipping information (enhanced with market-based data)
        shipping: 'shipping' in calculation ? (calculation as any).shipping : {
          selectedMethod: null,
          availableMethods: [],
          freeShippingThreshold: 0,
          freeShippingProgress: 0,
          amountForFreeShipping: null,
          qualifiesForFreeShipping: false,
          freeShippingSupported: false
        },
        
        // Summary for checkout
        checkout: {
          canProceed: totalItems > 0,
          requiresShipping: true,
          requiresPayment: true,
          orderTotal: calculation.finalTotal,
          itemCount: totalItems
        }
      };
      
      res.json(response);
    } catch (error) {
      console.error("Error calculating order summary:", error);
      res.status(500).json({ message: "Failed to calculate order summary" });
    }
  });

  // Validate Discount Code
  app.post<ValidateDiscountParams, ValidateDiscountResponse, ValidateDiscountRequestBody, ValidateDiscountQuery>("/api/shop/validate-discount", async (req, res: Response) => {
    try {
      const { 
        codes = [], 
        discountCode,
        code,
        cartItems = [], 
        cartTotal = 0, 
        customerId, 
        shippingCountry 
      } = req.body;
      
      // Handle backward compatibility for both 'code' and 'discountCode' parameters
      let discountCodes: string[] = [];
      if (codes && Array.isArray(codes)) {
        discountCodes = codes;
      } else if (discountCode) {
        discountCodes = [discountCode];
      } else if (code) {
        discountCodes = [code];
      }
      
      // If no codes provided, return empty arrays
      if (discountCodes.length === 0) {
        return res.json({
          appliedDiscounts: [],
          ignoredDiscounts: []
        });
      }
      
      // Prepare validation context
      const validationContext = {
        customerEmail: customerId, // For backwards compatibility, treat customerId as email
        cartItems: cartItems.map((item: any) => ({
          productId: item.productId || item.id,
          quantity: item.quantity || 1,
          price: item.price
        })),
        cartTotal,
        shippingCountry
      };

      // Use consolidated priceCalculation discount validation
      const { processDiscountValidation } = await import('../../services/discountValidation');
      const result = await processDiscountValidation(
        validationContext.cartItems.map(item => ({
          id: item.productId,
          customerId: customerId || 'guest',
          productId: item.productId,
          quantity: item.quantity,
          product: {
            id: item.productId,
            name: '',
            price: item.price
          }
        })),
        discountCodes,
        validationContext
      );

      // Return the new clean response format
      res.json({
        appliedDiscounts: result.appliedDiscounts,
        ignoredDiscounts: result.ignoredDiscounts
      });

    } catch (error) {
      console.error("Error validating discount:", error);
      res.status(500).json({ 
        error: 'Internal server error',
        appliedDiscounts: [],
        ignoredDiscounts: []
      });
    }
  });

  // Create Order (Authenticated) - With Database Transaction
  app.post<CreateOrderParams, CreateOrderResponse, CreateOrderRequestBody, CreateOrderQuery>("/api/shop/orders", customerAuth, async (req: AuthenticatedRequest<CreateOrderParams, CreateOrderResponse, CreateOrderRequestBody, CreateOrderQuery>, res: Response) => {
    try {
      const result = await db.transaction(async (tx) => {
        const customerId = req.user!.id;
        const { 
          shippingAddress, 
          billingAddress, 
          promoCodes = [], 
          shippingMethodId,
          marketId,
          paymentMethodId
        } = req.body;
      
      // Validation
      if (!shippingAddress) {
        return res.status(400).json({ 
          message: "Shipping address is required" 
        });
      }

      if (!shippingMethodId) {
        return res.status(400).json({ 
          message: "Shipping method ID is required" 
        });
      }

      if (!paymentMethodId) {
        return res.status(400).json({ 
          message: "Payment method ID is required" 
        });
      }

      // Validate shipping address fields
      if (!shippingAddress.firstName || !shippingAddress.lastName) {
        return res.status(400).json({ 
          message: "First name and last name are required in shipping address" 
        });
      }

      if (!shippingAddress.address || !shippingAddress.city || !shippingAddress.country) {
        return res.status(400).json({ 
          message: "Address, city, and country are required in shipping address" 
        });
      }

      if (!shippingAddress.email && !shippingAddress.phone) {
        return res.status(400).json({ 
          message: "Either email or phone number is required in shipping address" 
        });
      }

      // Validate billing address if provided
      if (billingAddress) {
        if (!billingAddress.firstName || !billingAddress.lastName) {
          return res.status(400).json({ 
            message: "First name and last name are required in billing address" 
          });
        }

        if (!billingAddress.address || !billingAddress.city || !billingAddress.country) {
          return res.status(400).json({ 
            message: "Address, city, and country are required in billing address" 
          });
        }
      }

      // Validate promo codes array (can be null, undefined, or array)
      if (promoCodes !== null && promoCodes !== undefined && !Array.isArray(promoCodes)) {
        return res.status(400).json({ 
          message: "Promo codes must be an array or null" 
        });
      }

      // Validate marketId and shippingMethodId are numeric if provided
      if (marketId && (isNaN(Number(marketId)) || Number(marketId) <= 0)) {
        return res.status(400).json({ 
          message: "Market ID must be a positive number" 
        });
      }

      if (isNaN(Number(shippingMethodId)) || Number(shippingMethodId) <= 0) {
        return res.status(400).json({ 
          message: "Shipping method ID must be a positive number" 
        });
      }

      if (isNaN(Number(paymentMethodId)) || Number(paymentMethodId) <= 0) {
        return res.status(400).json({ 
          message: "Payment method ID must be a positive number" 
        });
      }
      
      // Get cart items from user's cart
      const cartItems = await shopStorage.getCartItems(customerId);
      if (!cartItems || cartItems.length === 0) {
        return res.status(400).json({ 
          message: "Cart is empty. Please add items to cart before placing order." 
        });
      }
      
      // Enrich cart items with full product data for calculation
      const enrichedCartItems = await Promise.all(
        cartItems.map(async (item: any) => {
          const product = await productsStorage.getProduct(item.productId);
          if (!product) {
            throw new Error(`Product with ID ${item.productId} not found`);
          }
          return {
            id: item.id,
            customerId,
            productId: item.productId,
            quantity: item.quantity,
            product,
          };
        })
      );
      
      // Get customer data for discount validation
      const customer = await customersStorage.getCustomer(customerId);
      const customerEmail = customer?.email || '';

      // Calculate comprehensive pricing with discount validation
      const calculation = await calculateOrderTotal(
        enrichedCartItems,
        promoCodes,
        shippingMethodId,
        marketId,
        customerEmail
      );
      
      // Generate order number
      const orderNumber = `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;
      
      // Get payment method details to determine inventory flow
      const selectedPaymentMethod = await paymentMethodsStorage.getPaymentMethod(paymentMethodId);
      if (!selectedPaymentMethod) {
        return res.status(400).json({ 
          message: "Invalid payment method ID" 
        });
      }

      // Prepare order data with full discount details
      const orderData = {
        orderNumber,
        customerId,
        status: "pending",
        finalTotal: calculation.finalTotal,
        subtotalAmount: calculation.subtotal,
        shippingAmount: calculation.shippingCost,
        taxAmount: calculation.taxAmount,
        shippingMethodId: shippingMethodId,
        paymentMethod: selectedPaymentMethod.name,
        paymentMethodId: paymentMethodId,
        shippingAddress: shippingAddress,
        billingAddress: billingAddress || shippingAddress,
        currency: "HKD",
        appliedDiscounts: calculation.validatedDiscounts?.appliedDiscounts || [],
        ignoredDiscounts: calculation.validatedDiscounts?.ignoredDiscounts || [],
        email: customerEmail
      };
      
      console.log("Creating authenticated order with data:", orderData);
      
      // Create the order using transaction
      const [order] = await tx.insert(orders).values({
        orderNumber,
        customerId,
        status: "pending",
        finalTotal: calculation.finalTotal,
        subtotalAmount: calculation.subtotal,
        shippingAmount: calculation.shippingCost,
        taxAmount: calculation.taxAmount,
        shippingMethodId: shippingMethodId,
        paymentMethodId: paymentMethodId,
        shippingAddress: shippingAddress,
        billingAddress: billingAddress || shippingAddress,
        currency: "HKD",
        appliedDiscounts: calculation.validatedDiscounts?.appliedDiscounts || [],
        ignoredDiscounts: calculation.validatedDiscounts?.ignoredDiscounts || []
      }).returning();
      console.log("Authenticated order created successfully:", order.id);
      
      // Create order items from enriched cart items using transaction
      for (const cartItem of enrichedCartItems) {
        await tx.insert(orderItems).values({
          orderId: order.id,
          productId: cartItem.productId,
          quantity: cartItem.quantity,
          unitPrice: cartItem.product.price,
          totalPrice: cartItem.product.price * cartItem.quantity
        });
      }

      // Handle inventory based on payment method type
      try {
        const inventoryUpdates = [];
        for (const cartItem of enrichedCartItems) {
          if (cartItem.productId) {
            inventoryUpdates.push({
              productId: cartItem.productId,
              quantity: cartItem.quantity,
              orderId: order.id,
              notes: selectedPaymentMethod?.type === 'integration' ? 
                `Authenticated order initial payment processing: ${order.orderNumber}` :
                `Authenticated order manual payment: ${order.orderNumber}`
            });
          }
        }
        
        if (inventoryUpdates.length > 0) {
          if (selectedPaymentMethod?.type === 'integration') {
            // For integration payments (Stripe): decrease available, increase reserved
            await InventoryService.decreaseAvailableIncreaseReserved(inventoryUpdates, tx);
            console.log(`Moved available to reserved for ${inventoryUpdates.length} products in authenticated integration order ${order.id}`);
          } else {
            // For manual payments: use full reservation (as before)
            await InventoryService.reserveInventory(inventoryUpdates, tx);
            console.log(`Reserved inventory for ${inventoryUpdates.length} products in authenticated manual payment order ${order.id}`);
          }
        }
      } catch (inventoryError) {
        console.warn("Could not handle inventory for authenticated order:", inventoryError);
      }
      
      // Log activity using transaction
      await tx.insert(activities).values({
        type: "order_created",
        description: `Order ${order.orderNumber} created by ${customer?.firstName} ${customer?.lastName}`,
        entityId: String(order.id),
        entityType: "order",
        metadata: {
          orderNumber: order.orderNumber,
          finalTotal: order.finalTotal,
          customerId: customerId,
          itemCount: enrichedCartItems.length
        }
      });
      
      // Clear the user's cart after successful order creation (non-transactional since it's cache-based)
      await shopStorage.clearCart(customerId);
      
      // Format currency based on shipping address country
      const currency = shippingAddress.country === 'HK' ? 'HK$' : 
                      shippingAddress.country === 'US' ? '$' : 
                      shippingAddress.country === 'GB' ? '£' : 
                      shippingAddress.country === 'AU' ? 'A$' : 
                      shippingAddress.country === 'MO' ? 'HK$' : '$';

      // Get payment method information
      let paymentMethod = null;
      if (selectedPaymentMethod) {
        paymentMethod = {
          id: selectedPaymentMethod.id,
          name: selectedPaymentMethod.name,
          description: selectedPaymentMethod.description,
          type: selectedPaymentMethod.type,
          provider: selectedPaymentMethod.provider,
          iconType: selectedPaymentMethod.iconType,
          iconName: selectedPaymentMethod.iconName,
          isActive: selectedPaymentMethod.isActive
        };
      }

      // Return comprehensive order response matching backup format
      const response = {
        success: true,
        order: {
          id: order.id,
          orderNumber: order.orderNumber,
          status: order.status,
          finalTotal: order.finalTotal,
          customerId: customer!.id,
          paymentMethodId: order.paymentMethodId,
          createdAt: order.createdAt
        },
        calculation: {
          totalItemsValue: calculation.totalItemsValue,
          productDiscount: calculation.productDiscount,
          salesDiscount: calculation.salesDiscount,
          promoDiscount: calculation.promoDiscount,
          totalDiscount: calculation.totalDiscount,
          subtotal: calculation.subtotal,
          shippingCost: calculation.shippingCost,
          taxAmount: calculation.taxAmount,
          finalTotal: calculation.finalTotal
        },
        // Include validated discounts information
        validatedDiscounts: calculation.validatedDiscounts,
        items: enrichedCartItems.map(item => ({
          productId: item.productId,
          productName: item.product?.name,
          quantity: item.quantity,
          unitPrice: item.product.price,
          totalPrice: item.product.price * item.quantity,
          totalComparePrice: (item.product.comparePrice || item.product.price) * item.quantity,
          imageUrl: item.product?.imageUrl
        })),
        currency,
        shippingAddress,
        billingAddress: billingAddress || shippingAddress,
        paymentMethod
      };
      
        return response;
      }); // End transaction

      res.json(result);

    } catch (error) {
      console.error("Order creation error:", error);
      res.status(500).json({ 
        message: "Failed to create order",
        error: process.env.NODE_ENV === 'development' ? (error as Error).message : 'Internal server error'
      });
    }
  });

  // Guest Order Creation - With Database Transaction
  app.post<CreateGuestOrderParams, CreateGuestOrderResponse, CreateGuestOrderRequestBody, CreateGuestOrderQuery>("/api/shop/orders/guest", async (req, res: Response) => {
    try {
      const result = await db.transaction(async (tx) => {
        const { 
          cartItems = [], 
          shippingAddress, 
          billingAddress, 
          promoCodes = [], 
          shippingMethodId,
          customerInfo = {},
          marketId,
          paymentMethodId
        } = req.body;
      
      // Validation
      if (!Array.isArray(cartItems) || cartItems.length === 0) {
        return res.status(400).json({ 
          message: "Cart items array is required and cannot be empty" 
        });
      }
      
      if (!shippingAddress) {
        return res.status(400).json({ 
          message: "Shipping address is required" 
        });
      }

      if (!shippingMethodId) {
        return res.status(400).json({ 
          message: "Shipping method ID is required" 
        });
      }

      if (!paymentMethodId) {
        return res.status(400).json({ 
          message: "Payment method ID is required" 
        });
      }
      
      // Generate unique guest customer ID
      const guestCustomerId = `guest-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      
      // Enrich cart items with full product data for calculation
      const enrichedCartItems = await Promise.all(
        cartItems.map(async (item) => {
          const product = await productsStorage.getProduct(item.productId);
          if (!product) {
            throw new Error(`Product with ID ${item.productId} not found`);
          }
          return {
            id: item.id || Math.floor(Math.random() * 1000000),
            customerId: guestCustomerId,
            productId: item.productId,
            quantity: item.quantity,
            product,
          };
        })
      );
      
      // Calculate comprehensive pricing with discount validation
      const { calculateOrderTotal } = await import('../../services/priceCalculation');
      
      // Get customer email for discount validation
      const customerEmail = customerInfo.email || shippingAddress.email || '';
      
      const calculation = await calculateOrderTotal(
        enrichedCartItems,
        promoCodes,
        shippingMethodId,
        marketId,
        customerEmail
      );
      
      // Check if customer with this email already exists
      let existingCustomer = null;
      const userEmail = customerInfo.email || shippingAddress.email;
      
      if (userEmail) {
        try {
          existingCustomer = await customersStorage.getCustomerByEmail(userEmail);
        } catch (error) {
          console.log("No existing customer found for email:", userEmail);
        }
      }

      let finalCustomerId = guestCustomerId;
      
      if (existingCustomer) {
        finalCustomerId = existingCustomer.id;
        console.log("Using existing customer ID:", existingCustomer.id);
      } else {
        // Create new guest customer using provided email
        const firstName = shippingAddress.firstName || customerInfo.firstName || 'Guest';
        const lastName = shippingAddress.lastName || customerInfo.lastName || 'Customer';
        const customerEmail = customerInfo.email || shippingAddress.email;
        
        const guestCustomerData = {
          email: customerEmail || 'guest@example.com',
          firstName,
          lastName,
          name: `${firstName} ${lastName}`,
          phone: shippingAddress.phone || customerInfo.phone || null,
          isGuest: true
        };
        
        try {
          const newCustomer = await customersStorage.createCustomer(guestCustomerData);
          finalCustomerId = newCustomer.id;
          console.log("Created new guest customer:", newCustomer.id);
        } catch (error) {
          console.error("Error creating guest customer:", error);
          // If customer creation fails, return error instead of continuing with invalid ID
          return res.status(500).json({ 
            message: "Failed to create guest customer",
            error: error instanceof Error ? error.message : "Unknown error"
          });
        }
      }

      // Generate unique order number
      const orderNumber = `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 6).toUpperCase()}`;

      // Get payment method details to determine inventory flow
      const selectedPaymentMethod = paymentMethodId ? 
        await paymentMethodsStorage.getPaymentMethod(paymentMethodId) : null;

      // Prepare order data with full discount details
      const orderData = {
        orderNumber,
        customerId: finalCustomerId,
        status: "pending",
        finalTotal: calculation.finalTotal, // Add finalTotal field for payment processing
        subtotalAmount: calculation.subtotal,
        shippingAmount: calculation.shippingCost,
        taxAmount: calculation.taxAmount,
        shippingMethodId,
        paymentMethod: selectedPaymentMethod?.name,
        paymentMethodId: paymentMethodId,
        shippingAddress: shippingAddress,
        billingAddress: billingAddress || shippingAddress,
        currency: "HKD", // Set currency based on market/region
        // Enhanced discount tracking with complete details
        appliedDiscounts: calculation.validatedDiscounts?.appliedDiscounts || [],
        ignoredDiscounts: calculation.validatedDiscounts?.ignoredDiscounts || [],
        email: customerInfo.email || shippingAddress.email
      };
      
      console.log("Creating guest order with data:", orderData);
      
      // Create the order using transaction
      const [order] = await tx.insert(orders).values({
        orderNumber,
        customerId: finalCustomerId,
        status: "pending",
        finalTotal: calculation.finalTotal,
        subtotalAmount: calculation.subtotal,
        shippingAmount: calculation.shippingCost,
        taxAmount: calculation.taxAmount,
        shippingMethodId: shippingMethodId,
        paymentMethodId: paymentMethodId,
        shippingAddress: shippingAddress,
        billingAddress: billingAddress || shippingAddress,
        currency: "HKD",
        appliedDiscounts: calculation.validatedDiscounts?.appliedDiscounts || [],
        ignoredDiscounts: calculation.validatedDiscounts?.ignoredDiscounts || []
      }).returning();
      console.log("Guest order created successfully:", order.id);
      
      // Create order items from enriched cart items using transaction
      for (const cartItem of enrichedCartItems) {
        await tx.insert(orderItems).values({
          orderId: order.id,
          productId: cartItem.productId,
          quantity: cartItem.quantity,
          unitPrice: cartItem.product.price,
          totalPrice: cartItem.product.price * cartItem.quantity
        });
      }

      // Handle inventory based on payment method type for guest orders
      try {
        const inventoryUpdates = [];
        for (const cartItem of enrichedCartItems) {
          if (cartItem.productId) {
            inventoryUpdates.push({
              productId: cartItem.productId,
              quantity: cartItem.quantity,
              orderId: order.id,
              notes: selectedPaymentMethod?.type === 'integration' ? 
                `Guest order initial payment processing: ${order.orderNumber}` :
                `Guest order manual payment: ${order.orderNumber}`
            });
          }
        }
        
        if (inventoryUpdates.length > 0) {
          if (selectedPaymentMethod?.type === 'integration') {
            // For integration payments (Stripe): decrease available, increase reserved
            await InventoryService.decreaseAvailableIncreaseReserved(inventoryUpdates, tx);
            console.log(`Moved available to reserved for ${inventoryUpdates.length} products in guest integration order ${order.id}`);
          } else {
            // For manual payments: use full reservation (as before)
            await InventoryService.reserveInventory(inventoryUpdates, tx);
            console.log(`Reserved inventory for ${inventoryUpdates.length} products in guest manual payment order ${order.id}`);
          }
        }
      } catch (inventoryError) {
        console.warn("Could not handle inventory for guest order:", inventoryError);
        // Note: Order creation continues even if inventory handling fails
        // In production, you might want to handle this differently based on business rules
      }
      
      // Log activity using transaction
      await tx.insert(activities).values({
        type: "order_created",
        description: `Guest order ${order.orderNumber} created with ${enrichedCartItems.length} items`,
        entityId: String(order.id),
        entityType: "order",
        metadata: {
          orderNumber: order.orderNumber,
          finalTotal: order.finalTotal,
          customerId: finalCustomerId,
          itemCount: enrichedCartItems.length,
          isGuestOrder: true
        }
      });
      
      // Format currency based on shipping address country
      const currency = shippingAddress.country === 'HK' ? 'HK$' : 
                      shippingAddress.country === 'US' ? '$' : 
                      shippingAddress.country === 'GB' ? '£' : 
                      shippingAddress.country === 'AU' ? 'A$' : 
                      shippingAddress.country === 'MO' ? 'HK$' : '$';

      // Get payment method information
      let paymentMethod = null;
      if (selectedPaymentMethod) {
        paymentMethod = {
          id: selectedPaymentMethod.id,
          name: selectedPaymentMethod.name,
          description: selectedPaymentMethod.description,
          type: selectedPaymentMethod.type,
          provider: selectedPaymentMethod.provider,
          iconType: selectedPaymentMethod.iconType,
          iconName: selectedPaymentMethod.iconName,
          isActive: selectedPaymentMethod.isActive
        };
      }

      // Return comprehensive order response matching backup format
      const response = {
        success: true,
        order: {
          id: order.id,
          orderNumber: order.orderNumber,
          status: order.status,
          finalTotal: order.finalTotal,
          customerId: guestCustomerId,
          paymentMethodId: order.paymentMethodId,
          createdAt: order.createdAt
        },
        calculation: {
          totalItemsValue: calculation.totalItemsValue,
          productDiscount: calculation.productDiscount,
          salesDiscount: calculation.salesDiscount,
          promoDiscount: calculation.promoDiscount,
          totalDiscount: calculation.totalDiscount,
          subtotal: calculation.subtotal,
          shippingCost: calculation.shippingCost,
          taxAmount: calculation.taxAmount,
          finalTotal: calculation.finalTotal
        },
        // Include validated discounts information
        validatedDiscounts: calculation.validatedDiscounts,
        items: enrichedCartItems.map(item => ({
          productId: item.productId,
          productName: item.product?.name,
          quantity: item.quantity,
          unitPrice: item.product.price,
          totalPrice: item.product.price * item.quantity,
          totalComparePrice: (item.product.comparePrice || item.product.price) * item.quantity,
          imageUrl: item.product?.imageUrl
        })),
        currency,
        shippingAddress,
        billingAddress: billingAddress || shippingAddress,
        paymentMethod
      };
      
        return response;
      }); // End transaction

      res.json(result);
      
    } catch (error) {
      console.error("Error creating guest order:", error);
      res.status(500).json({ 
        message: "Failed to create order",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });

  // Get all orders for authenticated user
  app.get("/api/shop/orders", customerAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      const customerId = req.user!.id;
      console.log("Getting orders for customer:", customerId);
      
      // Get all orders for the customer
      const orders = await shopStorage.getOrdersByCustomerId(customerId);
      console.log("Found orders:", orders?.length || 0);
      
      if (!orders || orders.length === 0) {
        console.log("No orders found, returning empty array");
        return res.json([]);
      }
      
      // Transform each order to match guest API format
      const transformedOrders = [];
      
      for (const order of orders) {
        // Get order items with product details
        const orderItems = await shopStorage.getOrderItems(order.id);
        const enrichedItems = [];
        
        for (const item of orderItems) {
          const product = await shopStorage.getProduct(item.productId);
          
          // Use stored prices if available, otherwise calculate from current product price
          const unitPrice = item.unitPrice > 0 ? item.unitPrice : (product?.price || 0);
          const storedTotalPrice = item.totalPrice > 0 ? item.totalPrice : 0;
          const calculatedTotalPrice = unitPrice * item.quantity;
          const totalPrice = storedTotalPrice > 0 ? storedTotalPrice : calculatedTotalPrice;
          
          // Calculate compare at price totals if available
          const compareAtPrice = product?.comparePrice || 0;
          const totalComparePrice = compareAtPrice * item.quantity;
          
          enrichedItems.push({
            productId: item.productId,
            productName: product?.name || '',
            quantity: item.quantity,
            unitPrice: unitPrice,
            totalPrice: totalPrice,
            totalComparePrice: totalComparePrice,
            imageUrl: product?.imageUrl || ''
          });
        }
        
        // Parse addresses from JSON strings
        const shippingAddress = typeof order.shippingAddress === 'string' 
          ? JSON.parse(order.shippingAddress) 
          : order.shippingAddress;
        const billingAddress = typeof order.billingAddress === 'string' 
          ? JSON.parse(order.billingAddress) 
          : order.billingAddress;
        
        // Determine currency based on shipping country
        const currency = shippingAddress?.country === 'HK' ? 'HK$' : 
                        shippingAddress?.country === 'US' ? '$' : 
                        shippingAddress?.country === 'GB' ? '£' : 
                        shippingAddress?.country === 'AU' ? 'A$' : 
                        shippingAddress?.country === 'MO' ? 'HK$' : '$';
        
        // Get payment method information if available
        let paymentMethod = null;
        if (order.paymentMethodId) {
          try {
            const pm = await paymentMethodsStorage.getPaymentMethod(order.paymentMethodId);
            if (pm) {
              paymentMethod = {
                id: pm.id,
                name: pm.name,
                description: pm.description,
                type: pm.type,
                provider: pm.provider,
                iconType: pm.iconType,
                iconName: pm.iconName,
                isActive: pm.isActive
              };
            }
          } catch (error) {
            console.warn("Could not fetch payment method for order:", order.id, error);
          }
        }

        // Build comprehensive order response
        const transformedOrder = {
          success: true,
          order: {
            id: order.id,
            orderNumber: order.orderNumber,
            status: order.status,
            finalTotal: order.finalTotal,
            customerId: order.customerId,
            paymentMethodId: order.paymentMethodId,
            createdAt: order.createdAt
          },
          calculation: {
            totalItemsValue: ('subtotalAmount' in order ? (order as any).subtotalAmount : 0) + (('discountAmount' in order ? (order as any).discountAmount : 0) || 0),
            productDiscount: 0, // Would need to calculate from item details
            salesDiscount: ('discountAmount' in order ? (order as any).discountAmount : 0) || 0,
            promoDiscount: 0, // Would need to parse from appliedDiscounts
            totalDiscount: ('discountAmount' in order ? (order as any).discountAmount : 0) || 0,
            subtotal: 'subtotalAmount' in order ? (order as any).subtotalAmount : 0,
            shippingCost: 'shippingAmount' in order ? (order as any).shippingAmount : 0,
            taxAmount: 'taxAmount' in order ? (order as any).taxAmount : 0,
            finalTotal: order.finalTotal
          },
          validatedDiscounts: {
            appliedDiscounts: ('appliedDiscounts' in order ? (order as any).appliedDiscounts : []) || [],
            ignoredDiscounts: ('ignoredDiscounts' in order ? (order as any).ignoredDiscounts : []) || []
          },
          items: enrichedItems,
          currency,
          shippingAddress,
          billingAddress,
          paymentMethod
        };
        
        transformedOrders.push(transformedOrder);
      }
      
      res.json(transformedOrders);
      
    } catch (error) {
      console.error("Error fetching user orders:", error);
      res.status(500).json({ 
        message: "Failed to fetch orders",
        error: error instanceof Error ? error.message : "Unknown error"
      });
    }
  });
}