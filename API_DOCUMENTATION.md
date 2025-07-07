# E-commerce Platform API Documentation

## Overview

The e-commerce platform provides comprehensive APIs including order management, price calculation, order creation, order retrieval, and push notification management. All pricing calculations are performed server-side to prevent client-side price manipulation and return detailed breakdowns including discounts, shipping costs, and final totals.

## Authentication Modes

### 1. Authenticated Mode (Logged-in Users)
- Uses database-stored cart items
- Requires valid JWT token in Authorization header
- Supports persistent cart across sessions

### 2. Guest Mode (Anonymous Users) 
- Accepts cart items directly in request body
- No authentication required
- Stateless calculation based on provided data

---

## API Endpoints

### Stripe Configuration APIs

#### Get Stripe Publishable Key (Public)
**Endpoint:** `GET /api/stripe/publishable-key`

**Authentication:** None (Public endpoint)

**Description:** Get Stripe publishable key for frontend payment processing. This endpoint is accessible to all users and returns only the publishable key and test mode status.

**Example cURL:**
```bash
curl -X GET "https://your-domain.replit.dev/api/stripe/publishable-key"
```

**Response:**
```json
{
  "publishableKey": "pk_test_51234567890abcdef...",
  "testMode": true
}
```

#### Get Stripe Settings (Admin)
**Endpoint:** `GET /api/stripe-settings`

**Authentication:** Admin required

**Description:** Retrieve all Stripe configuration settings (admin only)

#### Update Stripe Settings (Admin)  
**Endpoint:** `PATCH /api/stripe-settings`

**Authentication:** Admin required

**Description:** Update Stripe configuration settings

---

### 1. Get User Orders API (Authenticated Users)

**Endpoint:** `GET /api/shop/orders`

**Authentication:** Required (JWT token)

**Description:** Retrieves all orders for the authenticated user with comprehensive details matching the guest order format.

#### Request Headers
```
Authorization: Bearer <jwt_token>
```

#### Response Format
Returns an array of order objects, each with the same structure as the guest order API:

```json
[
  {
    "success": true,
    "order": {
      "id": 47,
      "orderNumber": "ORD-1751121723736-S408AV",
      "status": "paid",
      "totalAmount": 189,
      "customerId": "957e6b9f-1ebb-4223-ab3b-0f200c6badb5",
      "createdAt": "2025-06-28T14:42:03.848Z"
    },
    "calculation": {
      "totalItemsValue": 110,
      "productDiscount": 0,
      "salesDiscount": 21,
      "promoDiscount": 0,
      "totalDiscount": 21,
      "subtotal": 89,
      "shippingCost": 100,
      "taxAmount": 0,
      "finalTotal": 189
    },
    "items": [
      {
        "productId": 21,
        "productName": "Product Name",
        "quantity": 1,
        "unitPrice": 89,
        "totalPrice": 89,
        "totalComparePrice": 120,
        "imageUrl": "https://example.com/image.jpg"
      }
    ],
    "currency": "HK$",
    "shippingAddress": {
      "firstName": "John",
      "lastName": "Doe",
      "address": "123 Main St",
      "city": "Hong Kong",
      "country": "HK",
      "zipCode": "12345",
      "phone": "1234567890",
      "email": "john@example.com"
    },
    "billingAddress": {
      "firstName": "John",
      "lastName": "Doe",
      "address": "123 Main St",
      "city": "Hong Kong",
      "country": "HK",
      "zipCode": "12345",
      "phone": "1234567890",
      "email": "john@example.com"
    }
  }
]
```

**Features:**
- Returns orders sorted by creation date (newest first)
- Each order includes complete calculation breakdown
- Product details included for each order item
- Currency formatting based on shipping country
- Identical format to guest order API for consistency
- Empty array returned if no orders found

**Item Fields:**
- `totalPrice`: Total price for this item (unitPrice × quantity)
- `totalComparePrice`: Total compare-at price for this item (compareAtPrice × quantity), useful for showing savings
- If product has no compare-at price, totalComparePrice will be 0

---

### 2. Order Summary API (Authenticated Users)

**Endpoint:** `POST /api/shop/order-summary`

**Authentication:** Required (JWT token)

**Description:** Calculates complete order pricing for authenticated users using their stored cart items.

#### Request Headers
```
Authorization: Bearer <jwt_token>
Content-Type: application/json
```

#### Request Body
```json
{
  "country": "HK",
  "region": "hong kong", // optional - region name for fallback matching
  "regionCode": "hong kong", // optional - alternative region identifier  
  "marketId": "1", // optional - shipping region ID (highest priority)
  "shippingMethod": "standard",
  "promoCodes": [
    {
      "code": "SAVE10",
      "type": "percentage", 
      "discount": 10
    }
  ]
}
```

#### Response Format
```json
{
  "isEmpty": false,
  "currency": "HK$",
  "itemCount": 2,
  "items": [
    {
      "id": 123,
      "cartId": 123,
      "productId": 8,
      "quantity": 2,
      "product": {
        "id": 8,
        "name": "Berry Blush Compact",
        "price": 26,
        "comparePrice": 32,
        "imageUrl": "https://example.com/image.png"
      },
      "originalPrice": 32,
      "currentPrice": 26,
      "discount": 6,
      "subtotal": 52,
      "originalSubtotal": 64
    }
  ],
  "breakdown": {
    "totalItemsValue": 64,
    "productDiscount": 12,
    "promoDiscount": 0,
    "totalDiscount": 12,
    "subtotal": 52,
    "shippingCost": 10,
    "taxAmount": 0,
    "finalTotal": 62
  },
  "display": {
    "totalItemsValue": "HK$64.00",
    "productDiscount": "-HK$12.00",
    "promoDiscount": null,
    "totalDiscount": "-HK$12.00",
    "subtotal": "HK$52.00",
    "shippingCost": "HK$10.00",
    "taxAmount": null,
    "finalTotal": "HK$62.00"
  },
  "shipping": {
    "selectedMethod": "standard",
    "availableMethods": [
      {
        "id": "free",
        "name": "Free Shipping",
        "price": 0,
        "estimatedDays": "5-7 business days"
      },
      {
        "id": "standard", 
        "name": "Standard Shipping",
        "price": 10,
        "estimatedDays": "3-5 business days"
      }
    ],
    "freeShippingThreshold": 300,
    "freeShippingProgress": 17,
    "amountForFreeShipping": "HK$248.00",
    "qualifiesForFreeShipping": false
  },
  "promotions": [],
  "checkout": {
    "canProceed": true,
    "requiresShipping": true,
    "requiresPayment": true,
    "orderTotal": 62,
    "itemCount": 2
  }
}
```

---

### 2. Price Calculation API (Guest Users)

**Endpoint:** `POST /api/shop/calculate-price`

**Authentication:** Not required

**Description:** Calculates order pricing for guest users using cart items provided in request body.

#### Request Headers
```
Content-Type: application/json
```

#### Request Body
```json
{
  "cartItems": [
    {
      "productId": 8,
      "quantity": 2
    },
    {
      "productId": 15,
      "quantity": 1
    }
  ],
  "country": "HK",
  "region": "hong kong", // optional - region name for fallback matching
  "regionCode": "hong kong", // optional - alternative region identifier
  "marketId": "1", // optional - shipping region ID (highest priority)
  "shippingMethod": "standard",
  "promoCodes": [
    {
      "code": "SAVE10",
      "type": "percentage",
      "discount": 10
    }
  ]
}
```

#### Response Format
Same as Order Summary API response format above.

---

## Request Parameters

### Required Parameters

| Parameter | Type | Description | Example |
|-----------|------|-------------|---------|
| `country` | string | ISO country code for shipping calculation | `"HK"`, `"US"`, `"GB"` |
| `shippingMethod` | string | Selected shipping method ID | `"standard"`, `"express"`, `"free"` |

### Optional Parameters

| Parameter | Type | Description | Example |
|-----------|------|-------------|---------|
| `region` | string | Region name for shipping calculation fallback matching | `"hong kong"`, `"macau"` |
| `regionCode` | string | Alternative region identifier for consistent naming | `"hong-kong"`, `"united-kingdom"` |
| `regionId` | string | Shipping region ID for priority-based lookup (highest priority) | `"1"`, `"2"` |
| `promoCodes` | array | Array of promotional codes with type and discount | `[{"code": "SAVE10", "type": "percentage", "discount": 10}]` |

### Guest Mode Additional Required Parameters

| Parameter | Type | Description | Example |
|-----------|------|-------------|---------|
| `cartItems` | array | Array of cart items with productId and quantity | `[{"productId": 8, "quantity": 2}]` |

---

## Region Search Strategy

Both the calculate-price API (guest users) and order-summary API (authenticated users) implement the same priority-based search strategy to find the most accurate shipping configuration:

### Search Priority Order:
1. **Region ID Search** (highest priority) - If `regionId` is provided, the system looks up the corresponding shipping region and matches it to available markets
2. **Region Name Search** - If `region` is provided, matches markets by region name or included countries
3. **Country Code Fallback** (lowest priority) - Uses the `country` parameter to find markets that include that country

### How It Works:
```javascript
// Example 1: Using regionId (most precise)
{
  "cartItems": [...],
  "country": "HK",
  "regionId": "1"  // System finds shipping region #1 and matches to appropriate market
}

// Example 2: Using region name
{
  "cartItems": [...], 
  "country": "HK",
  "region": "hong kong"  // Matches market named "hong kong" or containing HK country code
}

// Example 3: Country fallback only
{
  "cartItems": [...],
  "country": "HK"  // Falls back to any market containing "HK" country code
}
```

### Benefits:
- **Accuracy**: regionId provides the most precise shipping configuration
- **Flexibility**: Multiple fallback methods ensure successful matching
- **Performance**: Optimal search order reduces lookup time

---

## Response Data Structure

### Core Response Fields

| Field | Type | Description |
|-------|------|-------------|
| `isEmpty` | boolean | Whether cart is empty |
| `currency` | string | Currency symbol |
| `itemCount` | number | Total number of items |
| `items` | array | Detailed cart items with product info |

### Breakdown Object

| Field | Type | Description |
|-------|------|-------------|
| `totalItemsValue` | number | Total value using original prices |
| `productDiscount` | number | Discount from sale prices |
| `promoDiscount` | number | Discount from promotional codes |
| `totalDiscount` | number | Combined discount amount |
| `subtotal` | number | After-discount subtotal |
| `shippingCost` | number | Calculated shipping cost |
| `taxAmount` | number | Tax amount (if applicable) |
| `finalTotal` | number | Final order total |

### Display Object

Contains formatted currency strings for all numerical values, ready for UI display.

### Shipping Object

| Field | Type | Description |
|-------|------|-------------|
| `selectedMethod` | string | Currently selected shipping method |
| `availableMethods` | array | All available shipping options |
| `freeShippingThreshold` | number | Minimum amount for free shipping |
| `freeShippingProgress` | number | Percentage toward free shipping |
| `qualifiesForFreeShipping` | boolean | Whether order qualifies for free shipping |

---

## Error Handling

### Common Error Responses

#### 400 Bad Request
```json
{
  "error": "Invalid request parameters",
  "details": "Country code is required"
}
```

#### 401 Unauthorized (Authenticated endpoints only)
```json
{
  "error": "Authentication required",
  "details": "Valid JWT token required"
}
```

#### 404 Not Found
```json
{
  "error": "Product not found", 
  "details": "Product ID 999 does not exist"
}
```

#### 500 Internal Server Error
```json
{
  "error": "Calculation failed",
  "details": "Unable to calculate shipping cost"
}
```

---

## Usage Examples

### Example 1: Authenticated User Order Summary

```javascript
// Frontend JavaScript example
const response = await fetch('/api/shop/order-summary', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${userToken}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    country: 'HK',
    shippingMethod: 'standard',
    promoCode: 'SAVE10'
  })
});

const orderSummary = await response.json();
console.log('Final Total:', orderSummary.display.finalTotal);
```

### Example 2: Guest User Price Calculation

```javascript
// Frontend JavaScript example for guest checkout
const response = await fetch('/api/shop/calculate-price', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    cartItems: [
      { productId: 8, quantity: 2 },
      { productId: 15, quantity: 1 }
    ],
    country: 'US',
    shippingMethod: 'express'
  })
});

const priceCalculation = await response.json();
console.log('Guest Total:', priceCalculation.display.finalTotal);
```

### Example 3: cURL Command

```bash
# Authenticated user
curl -X POST http://localhost:5000/api/shop/order-summary \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "country": "HK",
    "shippingMethod": "standard"
  }'

# Guest user
curl -X POST http://localhost:5000/api/shop/calculate-price \
  -H "Content-Type: application/json" \
  -d '{
    "cartItems": [{"productId": 8, "quantity": 2}],
    "country": "HK", 
    "shippingMethod": "standard"
  }'
```

---

## Security Features

### Price Manipulation Prevention
- All calculations performed server-side
- Product prices fetched from secure database
- Shipping costs calculated using admin-configured rules
- Discount validation against active promotions

### Data Validation
- Product ID existence verification
- Quantity limits enforcement
- Country code validation
- Shipping method availability verification

### Authentication Security
- JWT token validation for authenticated endpoints
- User session management
- Role-based access control

---

## Integration Notes

### Frontend Integration
1. Use Order Summary API for logged-in users
2. Use Price Calculation API for guest users
3. Display formatted currency strings from `display` object
4. Handle loading states during API calls
5. Implement error handling for all scenarios

### Mobile App Integration
- Both APIs support mobile app integration
- Use same authentication tokens as web application
- Implement offline cart storage for guest mode
- Sync cart data when user logs in

### Testing
- Test both authenticated and guest modes
- Verify shipping calculations for different countries
- Test promotional code validation
- Confirm proper error handling
- Validate currency formatting for different locales

---

## Rate Limiting

- Standard rate limiting applies: 100 requests per minute per IP
- Authenticated users: 200 requests per minute per user
- Contact support for higher limits if needed

---

## Countries API Endpoints

### 1. Get All Countries

**Endpoint:** `GET /api/countries`

**Authentication:** Not required

**Description:** Returns a complete list of all countries with ISO codes and flag emojis for use in shipping and billing forms.

#### Response Format
```json
[
  {
    "code": "HK",
    "name": "Hong Kong", 
    "flag": "🇭🇰"
  },
  {
    "code": "US",
    "name": "United States",
    "flag": "🇺🇸"
  }
]
```

### 2. Get Shipping-Supported Countries

**Endpoint:** `GET /api/shipping/countries`

**Authentication:** Not required

**Description:** Returns only countries that have configured shipping zones and methods in the admin panel.

#### Response Format
```json
[
  {
    "code": "HK",
    "name": "Hong Kong",
    "flag": "🇭🇰",
    "zoneId": 8,
    "zoneName": "Hong Kong Shipping",
    "regionId": 10
  },
  {
    "code": "GB", 
    "name": "United Kingdom",
    "flag": "🇬🇧",
    "zoneId": 9,
    "zoneName": "UK Shipping",
    "regionId": 11
  }
]
```

### Usage Examples

#### Get All Countries
```javascript
const response = await fetch('/api/countries');
const countries = await response.json();
console.log('Total countries:', countries.length);
```

#### Get Shipping Countries Only
```javascript
const response = await fetch('/api/shipping/countries');
const shippingCountries = await response.json();
console.log('Countries with shipping:', shippingCountries.length);
```

---

## Shopping Cart API

### Overview

The shopping cart API uses token-based authentication to securely manage cart operations. Customer IDs are automatically extracted from JWT tokens, preventing customer ID spoofing and ensuring users can only access their own cart data.

### Authentication

All cart endpoints require authentication via JWT token in the Authorization header:

```
Authorization: Bearer <jwt_token>
```

### Endpoints

#### 1. Get Cart Items

**Endpoint:** `GET /api/shop/cart`

**Authentication:** Required (JWT token)

**Description:** Retrieves all cart items for the authenticated customer with complete product details.

**Request Headers:**
```
Authorization: Bearer <jwt_token>
```

**Response:**
```json
[
  {
    "id": 1,
    "customerId": "user-uuid",
    "productId": 15,
    "quantity": 2,
    "createdAt": "2025-06-28T12:00:00Z",
    "product": {
      "id": 15,
      "name": "Berry Blush Compact",
      "price": 26.00,
      "imageUrl": "https://example.com/image.jpg"
    }
  }
]
```

#### 2. Add Item to Cart

**Endpoint:** `POST /api/shop/cart`

**Authentication:** Required (JWT token)

**Description:** Adds a new item to the customer's cart. Customer ID is automatically extracted from the JWT token.

**Request Headers:**
```
Authorization: Bearer <jwt_token>
Content-Type: application/json
```

**Request Body:**
```json
{
  "productId": 15,
  "quantity": 2
}
```

**Response:**
```json
{
  "id": 1,
  "customerId": "user-uuid",
  "productId": 15,
  "quantity": 2,
  "createdAt": "2025-06-28T12:00:00Z"
}
```

#### 3. Clear Cart

**Endpoint:** `DELETE /api/shop/cart/clear`

**Authentication:** Required (JWT token)

**Description:** Removes all items from the customer's cart. Customer ID is automatically extracted from the JWT token.

**Request Headers:**
```
Authorization: Bearer <jwt_token>
```

**Response:**
```json
{
  "message": "Cart cleared"
}
```

### Security Features

- **Token-based Authentication:** Customer ID extracted from validated JWT tokens
- **Customer ID Security:** Prevents customer ID spoofing in request bodies
- **Automatic Association:** Cart items automatically linked to authenticated customer
- **Access Control:** Users can only access their own cart data

### Error Responses

**401 Unauthorized:**
```json
{
  "error": "Authentication required",
  "message": "Missing or invalid authorization header"
}
```

**500 Internal Server Error:**
```json
{
  "message": "Failed to add item to cart"
}
```

---

## FCM Token Management API

### Overview

The FCM (Firebase Cloud Messaging) Token Management API provides a simple single endpoint for mobile and web applications to register and update push notification tokens. The API automatically handles device identification and token updates for seamless multi-device support.

### Authentication

The FCM token endpoint requires authentication via JWT token in the Authorization header:

```
Authorization: Bearer <jwt_token>
```

The user ID is automatically extracted from the JWT token to ensure secure token management.

### Endpoint

#### Register/Update FCM Token

**Endpoint:** `POST /api/fcm-token/register`

**Authentication:** Required (JWT token)

**Description:** Registers a new FCM token or updates an existing token for a device. The API uses device ID to identify if a token already exists for this device and user combination, automatically updating or creating as needed.

**Request Headers:**
```
Authorization: Bearer <jwt_token>
Content-Type: application/json
```

**Request Body:**
```json
{
  "fcmToken": "fcm_token_string_from_firebase",
  "deviceId": "unique_device_identifier",
  "deviceType": "android",
  "appVersion": "1.2.0"
}
```

**Request Parameters:**
- `fcmToken` (required): FCM token string from Firebase SDK
- `deviceId` (required): Unique device identifier (e.g., device UUID, IMEI, or custom ID)
- `deviceType` (optional): Device type - "android", "ios", or "web" (defaults to "android")
- `appVersion` (optional): Application version string (defaults to "1.0.0")

**Response (New Token):**
```json
{
  "success": true,
  "message": "FCM token registered for device",
  "token": {
    "id": 1,
    "userId": "cd4e9044-9d81-4427-95c7-fa0c397be48e",
    "token": "fcm_token_string_from_firebase",
    "deviceType": "android",
    "deviceId": "unique_device_identifier",
    "appVersion": "1.2.0",
    "isActive": true,
    "lastUsed": "2025-07-07T21:30:00.000Z",
    "createdAt": "2025-07-07T21:30:00.000Z"
  }
}
```

**Response (Updated Token):**
```json
{
  "success": true,
  "message": "FCM token updated for device",
  "token": {
    "id": 1,
    "userId": "cd4e9044-9d81-4427-95c7-fa0c397be48e",
    "token": "new_fcm_token_string",
    "deviceType": "android",
    "deviceId": "unique_device_identifier",
    "appVersion": "1.2.0",
    "isActive": true,
    "lastUsed": "2025-07-07T21:30:00.000Z",
    "createdAt": "2025-07-06T15:00:00.000Z"
  }
}
```

### Data Types

#### Device Types
- `"android"` - Android mobile devices
- `"ios"` - iOS mobile devices  
- `"web"` - Web browser clients

### Multi-Device Support

The API is designed to support multiple devices per user account:
- Each user can register multiple FCM tokens
- Tokens are identified by unique token strings from FCM
- Device metadata helps identify and manage different devices
- Inactive tokens can be disabled without deletion

### Security Features

- **Token-based Authentication:** User ID extracted from validated JWT tokens
- **User Isolation:** Users can only manage their own FCM tokens
- **Automatic Token Management:** Duplicate tokens are updated instead of creating duplicates
- **Active Status Tracking:** Tokens can be deactivated without deletion

### Error Responses

**401 Unauthorized:**
```json
{
  "error": "Authentication required",
  "message": "Missing or invalid authorization header"
}
```

**400 Bad Request:**
```json
{
  "message": "Invalid token data",
  "errors": [
    {
      "path": ["deviceType"],
      "message": "Invalid enum value. Expected 'android' | 'ios' | 'web'"
    }
  ]
}
```

**404 Not Found:**
```json
{
  "message": "FCM token not found"
}
```

**500 Internal Server Error:**
```json
{
  "message": "Failed to register FCM token"
}
```

### Usage Examples

#### Register/Update FCM Token on App Startup (Recommended)
```javascript
// Call this when your app starts or when user logs in
const response = await fetch('/api/fcm-token/register', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${userToken}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    fcmToken: fcmTokenFromFirebase,
    deviceId: await getDeviceId(), // Your device identification method
    deviceType: Platform.OS, // 'android' or 'ios' for React Native
    appVersion: '1.2.0'
  })
});

const result = await response.json();
if (result.success) {
  console.log('FCM token registered for device');
} else {
  console.error('Failed to register FCM token:', result.message);
}
```

#### Android Example (React Native)
```javascript
import messaging from '@react-native-firebase/messaging';
import DeviceInfo from 'react-native-device-info';

const registerFCMToken = async () => {
  try {
    const fcmToken = await messaging().getToken();
    const deviceId = await DeviceInfo.getUniqueId();
    const appVersion = DeviceInfo.getVersion();
    
    const response = await fetch('/api/fcm-token/register', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${userAuthToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        fcmToken,
        deviceId,
        deviceType: 'android',
        appVersion
      })
    });
    
    const result = await response.json();
    console.log('FCM registration result:', result);
  } catch (error) {
    console.error('FCM registration failed:', error);
  }
};

// Call on app startup
registerFCMToken();
```

#### Web Browser Example
```javascript
import { getMessaging, getToken } from 'firebase/messaging';

const registerWebFCMToken = async () => {
  try {
    const messaging = getMessaging();
    const fcmToken = await getToken(messaging, {
      vapidKey: 'your-vapid-key'
    });
    
    const deviceId = localStorage.getItem('deviceId') || 
                    'web_' + Math.random().toString(36).substring(2);
    localStorage.setItem('deviceId', deviceId);
    
    const response = await fetch('/api/fcm-token/register', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${userAuthToken}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        fcmToken,
        deviceId,
        deviceType: 'web',
        appVersion: '1.0.0'
      })
    });
    
    const result = await response.json();
    console.log('Web FCM registration result:', result);
  } catch (error) {
    console.error('Web FCM registration failed:', error);
  }
};
```

### Integration Notes

#### Multi-Device Support
- The API automatically handles multiple devices per user
- Each device is identified by its unique `deviceId`
- When the same device registers a new FCM token, it updates the existing record
- Users can have unlimited active devices registered

#### Security Features
- All endpoints require JWT authentication
- FCM tokens are associated with authenticated user accounts only
- Device IDs are user-scoped (different users can have the same device ID)
- Inactive tokens are automatically marked for cleanup

#### Best Practices
1. **Call on App Startup**: Register FCM tokens every time your app starts
2. **Handle Token Refresh**: Firebase tokens can change, so re-register when they do
3. **Use Unique Device IDs**: Ensure device IDs are consistent across app launches
4. **Error Handling**: Always check for success/failure in API responses
5. **Offline Support**: Queue registration requests if device is offline

#### Firebase Integration
This API is designed to work with Firebase Cloud Messaging. Your client applications should:
1. Initialize Firebase messaging
2. Request notification permissions
3. Get FCM token from Firebase SDK
4. Register the token with this API
5. Handle token refresh events by re-registering

---

## Support

For technical support or API questions:
- Check error logs for detailed error information
- Verify product IDs exist in database
- Confirm shipping zones are configured for target countries
- Review promotional code settings in admin panel
- Ensure JWT tokens are properly formatted and valid
- For FCM token issues, verify Firebase project configuration and token generation