# 🔍 Enhanced Discount Validation System

## Overview

The enhanced discount validation system provides comprehensive, type-specific validation for all discount categories. The code is clean, modular, and easy to maintain.

## Architecture

### 📁 **Core Files**
- `server/services/discountValidation.ts` - Batch validation service
- `server/api/shop.ts` - Enhanced validation endpoint
- Clean separation of concerns with batch validation logic

### 🎯 **Batch Validation Flow**

```
1. Get All Discounts First
   ├── Fetch discounts from manual codes
   ├── Fetch automatic discounts by IDs
   └── Separate valid/invalid discounts

2. Get Combinability Rules (Individual Discount Settings)
   ├── Check each discount's combinable flag
   ├── Check combineWithProductDiscounts settings
   ├── Check combineWithOrderDiscounts settings
   └── Check combineWithShippingDiscounts settings

3. Validate All Discounts Together (One Per Category Rule)
   ├── Maximum 4 discounts total (one from each category)
   ├── Categories: amount_off_products, buy_x_get_y, amount_off_order, free_shipping
   ├── Check customer usage limits per discount (NEW)
   ├── Check individual discount combination settings
   ├── Perform individual validation for cart compatibility
   └── Return applicable/conflicting discounts
```

## 🔒 **Customer Usage Limit Validation**

**Per-Customer Usage Tracking**: The system tracks how many times each customer has used a specific discount and enforces individual usage limits.

✅ **Validates:**
- Customer ID against discount usage history
- Current usage count vs. discount.usageLimit
- Prevents customers from exceeding individual discount limits
- Works across all discount categories

📝 **Example Scenarios:**
- Customer used discount "SAVE20" 2 times, limit is 3: ✅ Valid
- Customer used discount "SAVE20" 3 times, limit is 3: ❌ Conflicted
- New customer never used discount: ✅ Valid

**Database Tracking**: Uses `discount_usages` table with `customerId`, `discountId`, and `usedAt` tracking.

## 🛡️ **Validation Rules by Type**

### **Amount Off Products** (`amount_off_products`)
✅ **Validates:**
- Minimum purchase amount requirements
- Product eligibility (specific products/collections)
- Customer eligibility rules
- Usage limit tracking

📝 **Example Requirements:**
- "Applies to 5 specific products"
- "Minimum order: $50"

### **Buy X Get Y** (`buy_x_get_y`)
✅ **Validates:**
- Minimum quantity requirements (`customerBuysValue`)
- Target product availability validation
- Customer purchase history
- Max uses per order enforcement

📝 **Example Requirements:**
- "Buy minimum 3 items"
- "Get 20% off qualifying items"
- "Get discount on 2 specific products"

### **Amount Off Order** (`amount_off_order`)
✅ **Validates:**
- Minimum order amount validation
- Cart total verification
- Customer eligibility rules
- Usage limit tracking

📝 **Example Requirements:**
- "Minimum order: $100"
- "15% off your entire order"

### **Free Shipping** (`free_shipping`)
✅ **Validates:**
- Minimum order amount for free shipping
- Shipping destination validation
- Customer eligibility rules
- Geographic restrictions

📝 **Example Requirements:**
- "Minimum order: $75"
- "Free shipping on your order"

## 🔌 **API Usage**

### **Enhanced Multi-Code Validation Endpoint**
```
POST /api/shop/validate-discount
```

**Request Body:**
```json
{
  "code": "DISCOUNT123",              // Single code (string or array)
  "codes": ["SAVE10", "FREE20"],      // Multiple codes (array)
  "includeAutomatic": true,           // Include automatic discounts
  "cartItems": [
    {"productId": 8, "quantity": 2, "price": 25.99}
  ],
  "cartTotal": 51.98,
  "customerId": "optional-customer-id",
  "shippingCountry": "HK"
}
```

**Success Response:**
```json
{
  "valid": true,
  "totalValidCount": 3,
  "validDiscounts": [
    {
      "code": "DISCOUNT123",
      "discount": {
        "id": 10,
        "code": "DISCOUNT123",
        "type": "percentage",
        "value": 20,
        "appliesTo": "specific_products",
        "category": "amount_off_products"
      },
      "requirements": [
        "Applies to 5 specific products",
        "Minimum order: $50"
      ]
    }
  ],
  "invalidDiscounts": [
    {
      "code": "EXPIRED123",
      "message": "This discount code has expired"
    }
  ],
  "automaticDiscounts": [
    {
      "code": "AUTO_SUMMER",
      "discount": {
        "id": 15,
        "code": "AUTO_SUMMER",
        "type": "percentage",
        "value": 10,
        "category": "amount_off_order"
      },
      "requirements": ["Minimum order: $30"]
    }
  ]
}
```

## 💡 **Key Features**

### **Clean Code Architecture**
- Single responsibility principle
- Easy-to-read validation logic
- Modular type-specific validators
- Comprehensive error handling

### **Flexible Context System**
```typescript
interface ValidationContext {
  customerId?: string;
  cartItems: CartItem[];
  cartTotal: number;
  shippingCountry?: string;
}
```

### **Rich Requirements Information**
- Detailed discount requirements
- User-friendly requirement descriptions
- Dynamic requirement calculation

## 🧪 **Testing Examples**

### **Multi-Code Validation (Clean Structure)**
```bash
curl -X POST /api/shop/validate-discount \
  -H "Content-Type: application/json" \
  -d '{
    "codes": ["1231", "ABC"],
    "automaticDiscountIds": [22, 24],
    "cartTotal": 75.99,
    "cartItems": [{"productId": 8, "quantity": 2, "price": 37.99}]
  }'
```

### **Mixed Valid/Invalid Codes**
```bash
curl -X POST /api/shop/validate-discount \
  -H "Content-Type: application/json" \
  -d '{
    "codes": ["SAVE20", "INVALID99"],
    "automaticDiscountIds": [],
    "cartTotal": 50.00,
    "cartItems": [{"productId": 8, "quantity": 1, "price": 50.00}]
  }'
```

### **Get Available Automatic Discounts**
```bash
curl -X GET /api/shop/automatic-discounts
```

### **Comprehensive Test (Valid + Invalid + Automatic)**
```bash
curl -X POST /api/shop/validate-discount \
  -H "Content-Type: application/json" \
  -d '{
    "codes": ["1231", "INVALID"],
    "automaticDiscountIds": [22, 24],
    "cartTotal": 100.00,
    "cartItems": [{"productId": 8, "quantity": 3, "price": 33.33}]
  }'
```

## 🚀 **Benefits**

### **For Developers**
- Clean, readable validation logic
- Easy to extend with new discount types
- Comprehensive error messaging
- Type-safe interfaces

### **For Mobile Apps**
- Rich validation responses
- Detailed requirement information
- Consistent error handling
- Backward compatibility

### **For Business**
- Accurate discount validation
- Prevents discount abuse
- Comprehensive rule enforcement
- Detailed validation logging

## 🔧 **Extension Guide**

To add a new discount type:

1. **Add validation method in `DiscountValidationService`:**
```typescript
private static async validateNewType(
  discount: Discount, 
  context: ValidationContext
): Promise<ValidationResult> {
  // Your validation logic here
  return this.createSuccessResult(discount, requirements);
}
```

2. **Add case in main validator:**
```typescript
case 'new_discount_type':
  return this.validateNewType(discount, context);
```

3. **Test thoroughly with different scenarios**

The system is designed for easy extension and maintenance while providing comprehensive validation for all discount types.