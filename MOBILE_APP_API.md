# Mobile App Order Management API Documentation

## Overview

This API provides comprehensive order lifecycle management for mobile applications with Stripe payment integration. The system handles order creation, payment processing, status updates, and automatic inventory management.

## Order Lifecycle Flow

```
1. Create Order (pending status) → 2. Process Payment → 3. Update Status → 4. Manage Inventory
```

### Order Statuses
- `pending` - Order created, awaiting payment
- `paid` - Payment successful, inventory reserved
- `processing` - Payment processing
- `payment_failed` - Payment failed
- `cancelled` - Order cancelled
- `shipped` - Order shipped (fulfillment status)
- `completed` - Order completed

## API Endpoints

### 1. Create Order
**POST** `/api/orders/create`

Creates a new order with `pending` status before payment processing.

**Request Body:**
```json
{
  "customerId": "customer-uuid",
  "orderNumber": "ORD-2025-001",
  "totalAmount": 2599,
  "currency": "HKD",
  "finalTotal": 2599,
  "shippingMethodId": 2,
  "paymentMethodId": 5,
  "shippingAddress": {
    "street": "123 Test Street",
    "city": "Hong Kong",
    "postalCode": "00000",
    "country": "Hong Kong"
  },
  "billingAddress": {
    "street": "123 Test Street", 
    "city": "Hong Kong",
    "postalCode": "00000",
    "country": "Hong Kong"
  }
}
```

**Response:**
```json
{
  "success": true,
  "order": {
    "id": 89,
    "customerId": "customer-uuid",
    "orderNumber": "ORD-2025-001",
    "status": "pending",
    "fulfillmentStatus": "unfulfilled",
    "totalAmount": 2599,
    "currency": "HKD",
    "finalTotal": 2599,
    "paymentIntentId": null,
    "paidAt": null,
    "createdAt": "2025-07-08T00:49:16.063Z"
  },
  "message": "Order created successfully with pending status"
}
```

### 2. Initiate Payment
**POST** `/api/payments/initiate`

Creates Stripe PaymentIntent for the order using database-driven configuration and reserves inventory during payment processing. PostgreSQL database functions automatically handle 15-minute timeout cleanup via scheduled jobs.

**Request Body:**
```json
{
  "orderId": 89,
  "paymentMethodId": "pm_card_visa"
}
```

**Response:**
```json
{
  "success": true,
  "client_secret": "pi_1234567890_secret_abcdef",
  "amount": 2599,
  "currency": "hkd",
  "order": {
    "id": 89,
    "orderNumber": "ORD-2025-001",
    "finalTotal": 2599,
    "currency": "HKD"
  }
}
```

### 3. Confirm Payment Status
**POST** `/api/payments/confirm`

Updates order status based on payment result and manages inventory automatically.

**Request Body:**
```json
{
  "orderId": 89,
  "paymentIntentId": "pi_1234567890",
  "status": "succeeded"
}
```

**Payment Status Values:**
- `succeeded` - Payment successful → Order status: `paid`, inventory reserved
- `requires_payment_method` - Payment failed → Order status: `payment_failed`
- `canceled` - Payment cancelled → Order status: `payment_failed`
- `processing` - Payment processing → Order status: `processing`

**Response (Success):**
```json
{
  "success": true,
  "message": "Order payment confirmed and inventory reserved",
  "orderId": 89,
  "status": "paid"
}
```

**Response (Failed):**
```json
{
  "success": true,
  "message": "Order marked as payment failed",
  "orderId": 89,
  "status": "payment_failed"
}
```

### 4. Cancel Order
**POST** `/api/orders/{orderId}/cancel`

Cancels order and restores inventory if payment was successful.

**Allowed Order Statuses for Cancellation:**
- `pending`
- `processing` 
- `payment_failed`

**Response:**
```json
{
  "success": true,
  "message": "Order cancelled successfully",
  "orderId": 89,
  "status": "cancelled"
}
```

## Mobile App Integration Example

### React Native Implementation

```javascript
// 1. Create Order
const createOrder = async (orderData) => {
  const response = await fetch('/api/orders/create', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(orderData)
  });
  return response.json();
};

// 2. Process Payment with Stripe
const processPayment = async (orderId) => {
  // Initialize payment
  const paymentResponse = await fetch('/api/payments/initiate', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ orderId, paymentMethodId: 'pm_card_visa' })
  });
  
  const { client_secret } = await paymentResponse.json();
  
  // Process with Stripe (using @stripe/stripe-react-native)
  const { paymentIntent, error } = await confirmPayment(client_secret, {
    paymentMethodType: 'Card',
  });
  
  // 3. Payment status handled automatically via webhooks
  // No manual confirmation needed - Stripe webhooks update order status
  if (error) {
    console.log('Payment failed:', error.message);
  } else if (paymentIntent.status === 'succeeded') {
    console.log('Payment succeeded! Order status will be updated via webhook.');
  }
  
  return { success: !error, paymentIntent };
};

// Complete workflow
const completeOrderWorkflow = async (orderData) => {
  try {
    // Step 1: Create order
    const orderResult = await createOrder(orderData);
    const orderId = orderResult.order.id;
    
    // Step 2: Process payment
    const paymentResult = await processPayment(orderId);
    
    if (paymentResult.success && paymentResult.paymentIntent.status === 'succeeded') {
      // Payment successful - webhooks will handle order status update
      navigation.navigate('OrderSuccess', { orderId });
    } else {
      // Payment failed - handle error
      Alert.alert('Payment Failed', 'Please try again or use a different payment method');
    }
  } catch (error) {
    console.error('Order workflow error:', error);
  }
};
```

## Inventory Management

The system automatically manages product inventory:

- **On Payment Success**: Inventory is reduced by order quantity
- **On Payment Failure**: No inventory changes
- **On Order Cancellation**: 
  - If order was paid: Inventory is restored
  - If order was pending/failed: No inventory changes

### Inventory Field
Products use `stock_quantity` field for inventory tracking:

```sql
SELECT name, stock_quantity FROM products WHERE id = 8;
-- Before order: stock_quantity = 92
-- After 3-unit order: stock_quantity = 89
```

## Error Handling

All endpoints return consistent error format:

```json
{
  "error": "Error type",
  "message": "Detailed error description"
}
```

### Common Error Scenarios

1. **Order Not Found** (404):
```json
{
  "error": "Order not found"
}
```

2. **Invalid Cancellation** (400):
```json
{
  "error": "Cannot cancel order",
  "message": "Orders with status 'paid' cannot be cancelled"
}
```

3. **Missing Payment Data** (400):
```json
{
  "error": "Missing required fields: orderId, paymentIntentId, status"
}
```

## Database Schema

### Orders Table
```sql
orders: {
  id: integer (primary key)
  customer_id: text (foreign key)
  order_number: text (unique)
  status: text (pending, paid, processing, cancelled, payment_failed)
  fulfillment_status: text (unfulfilled, fulfilled, etc.)
  total_amount: double precision
  currency: text (default: 'HKD')
  final_total: double precision
  payment_intent_id: text (Stripe PaymentIntent ID)
  paid_at: timestamp
  payment_failed_at: timestamp
  cancelled_at: timestamp
  created_at: timestamp
}
```

### Order Items Table
```sql
order_items: {
  id: integer (primary key)
  order_id: integer (foreign key)
  product_id: integer (foreign key)
  quantity: integer
  unit_price: double precision
  total_price: double precision
  fulfillment_status: text
}
```

## Configuration

The system uses database-driven Stripe configuration from `stripe_settings` table:
- No environment variables required for Stripe keys
- Test/live mode switching in admin panel
- Automatic API key management

## Security

- All endpoints include proper error handling
- Inventory updates prevent negative stock levels
- Order status validation prevents invalid state changes
- Payment confirmation requires valid PaymentIntent ID

This API provides a complete, production-ready order management system for mobile applications with automatic inventory management and comprehensive payment processing.