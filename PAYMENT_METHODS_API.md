# Payment Methods API Documentation

## Overview
This document describes the payment methods API endpoints available for client applications to retrieve and manage payment methods.

## Endpoints

### GET /api/payment-methods/active
**Purpose**: Get all active payment methods optimized for client apps (mobile apps, checkout forms)

**Authentication**: None required (public endpoint)

**Response Format**:
```json
{
  "success": true,
  "data": [
    {
      "id": 6,
      "name": "Cash",
      "description": "COD",
      "type": "manual",
      "provider": null,
      "iconType": null,
      "iconName": null,
      "instructions": null,
      "order": 0
    },
    {
      "id": 8,
      "name": "Pay At Local",
      "description": "Pay At Local",
      "type": "manual",
      "provider": null,
      "iconType": null,
      "iconName": null,
      "instructions": null,
      "order": 0
    },
    {
      "id": 11,
      "name": "Stripe",
      "description": "Accept credit cards, debit cards, and digital wallets",
      "type": "integration",
      "provider": "stripe",
      "iconType": "provider",
      "iconName": "bank-card-line",
      "instructions": null,
      "order": 1
    }
  ],
  "count": 3
}
```

**Features**:
- Returns only active payment methods (`isActive: true`)
- Sorted by order field (ascending)
- Optimized response with only client-relevant fields
- Includes success status and count for easy client handling
- No authentication required for public access

### GET /api/payment-methods
**Purpose**: Get all payment methods (admin only)

**Authentication**: Admin authentication required

**Response Format**:
```json
[
  {
    "id": 6,
    "name": "Cash",
    "description": "COD",
    "type": "manual",
    "provider": null,
    "config": null,
    "instructions": null,
    "iconType": null,
    "iconName": null,
    "isActive": true,
    "order": 0,
    "createdAt": "2025-07-23T05:44:04.184Z",
    "updatedAt": "2025-07-23T05:44:04.184Z"
  }
]
```

**Features**:
- Returns all payment methods (active and inactive)
- Includes all database fields (createdAt, updatedAt, config, etc.)
- Requires admin authentication
- Used for admin panel management

### GET /api/payment-methods/:id
**Purpose**: Get single payment method by ID

**Authentication**: None required

**Parameters**:
- `id` (integer): Payment method ID

**Response Format**:
```json
{
  "id": 11,
  "name": "Stripe",
  "description": "Accept credit cards, debit cards, and digital wallets",
  "type": "integration",
  "provider": "stripe",
  "config": null,
  "instructions": null,
  "iconType": "provider",
  "iconName": "bank-card-line",
  "isActive": true,
  "order": 1,
  "createdAt": "2025-07-23T06:55:56.936Z",
  "updatedAt": "2025-07-23T06:55:56.936Z"
}
```

## Client App Integration

### Mobile App Usage
For mobile applications, use the `/api/payment-methods/active` endpoint:

```javascript
// React Native / JavaScript example
const fetchPaymentMethods = async () => {
  try {
    const response = await fetch('/api/payment-methods/active');
    const result = await response.json();
    
    if (result.success) {
      const paymentMethods = result.data;
      // Use paymentMethods array for checkout UI
      console.log(`Found ${result.count} active payment methods`);
    }
  } catch (error) {
    console.error('Failed to fetch payment methods:', error);
  }
};
```

### Flutter/Dart Usage
```dart
Future<List<PaymentMethod>> fetchActivePaymentMethods() async {
  try {
    final response = await http.get(
      Uri.parse('/api/payment-methods/active'),
      headers: {'Content-Type': 'application/json'},
    );
    
    if (response.statusCode == 200) {
      final result = json.decode(response.body);
      if (result['success']) {
        return (result['data'] as List)
            .map((json) => PaymentMethod.fromJson(json))
            .toList();
      }
    }
    throw Exception('Failed to load payment methods');
  } catch (e) {
    print('Error fetching payment methods: $e');
    return [];
  }
}
```

## Payment Method Types

### Manual Payment Methods
- **Type**: `"manual"`
- **Provider**: `null`
- **Examples**: Cash, Bank Transfer, Pay at Local
- **Usage**: Display instructions to user, handle offline

### Integration Payment Methods
- **Type**: `"integration"`
- **Provider**: `"stripe"`, `"paypal"`, etc.
- **Examples**: Stripe, PayPal
- **Usage**: Initialize payment SDK, process online payments

## Error Handling

### Error Response Format
```json
{
  "success": false,
  "message": "Failed to get active payment methods",
  "data": [],
  "count": 0
}
```

### Common HTTP Status Codes
- `200 OK`: Success
- `404 Not Found`: Payment method not found (single method endpoint)
- `500 Internal Server Error`: Server error

## Testing

### cURL Examples
```bash
# Get active payment methods
curl -X GET http://localhost:5000/api/payment-methods/active

# Get single payment method
curl -X GET http://localhost:5000/api/payment-methods/11

# Get all payment methods (admin)
curl -X GET http://localhost:5000/api/payment-methods
```

### Live API Test Results

**GET /api/payment-methods/active** ✅
```json
{
  "success": true,
  "data": [
    {
      "id": 6,
      "name": "Cash",
      "description": "COD",
      "type": "manual",
      "provider": null,
      "iconType": null,
      "iconName": null,
      "instructions": null,
      "order": 0
    },
    {
      "id": 8,
      "name": "Pay At Local",
      "description": "Pay At Local",
      "type": "manual",
      "provider": null,
      "iconType": null,
      "iconName": null,
      "instructions": null,
      "order": 0
    },
    {
      "id": 11,
      "name": "Stripe",
      "description": "Accept credit cards, debit cards, and digital wallets",
      "type": "integration",
      "provider": "stripe",
      "iconType": "provider",
      "iconName": "bank-card-line",
      "instructions": null,
      "order": 1
    }
  ],
  "count": 3
}
```

**GET /api/payment-methods/11** ✅
```json
{
  "id": 11,
  "name": "Stripe",
  "description": "Accept credit cards, debit cards, and digital wallets",
  "type": "integration",
  "provider": "stripe",
  "config": null,
  "instructions": null,
  "iconType": "provider",
  "iconName": "bank-card-line",
  "isActive": true,
  "order": 1,
  "createdAt": "2025-07-23T06:55:56.936Z",
  "updatedAt": "2025-07-23T06:55:56.936Z"
}
```

## Current Available Payment Methods
Based on the current system configuration:

1. **Cash** (ID: 6) - Manual payment, COD
2. **Pay At Local** (ID: 8) - Manual payment, local payment
3. **Stripe** (ID: 11) - Integration payment, cards and digital wallets

All methods are currently active and available for client applications.