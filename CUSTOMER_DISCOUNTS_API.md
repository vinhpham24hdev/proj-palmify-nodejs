# Customer Discounts API

## Overview
This API endpoint allows mobile applications to retrieve all available discounts for a specific customer based on their eligibility, birthday, registration date, and other criteria.

## Endpoint

### GET /api/customer-discounts

Returns all discounts that the authenticated customer is eligible to use.

**Authentication Required:**
- Bearer token in Authorization header
- Customer identification from authenticated session (no URL parameters)

**Response Format:**
```json
{
  "customerId": "string",
  "discounts": [
    {
      "id": number,
      "code": "string | null",
      "name": "string",
      "description": "string",
      "category": "amount_off_products | amount_off_order | buy_x_get_y | free_shipping",
      "type": "fixed_amount | percentage | free_shipping",
      "value": number,
      "minimumOrderAmount": "number | null",
      "maximumDiscountAmount": "number | null",
      "usageLimit": "number | null",
      "usedCount": number,
      "isActive": boolean,
      "startsAt": "string | null",
      "expiresAt": "string | null",
      "appliesTo": "all_products | specific_products | specific_collections",
      "eligibleProductIds": "array | null",
      "eligibleCollectionIds": "array | null",
      "isBirthdayCoupon": boolean,
      "validDaysBeforeBirthday": "number | null",
      "validDaysAfterBirthday": "number | null",
      "combinable": boolean,
      "isExpired": boolean,
      "daysUntilExpiry": "number | null",
      "canUse": boolean,
      "eligibilityReason": "string",
      "isBirthdaySpecial": boolean
    }
  ],
  "totalCount": number,
  "message": "string"
}
```

## Eligibility Filtering

The API automatically filters discounts based on:

### 1. Discount Code Requirement
- Only returns discounts that have a valid discount code
- Excludes automatic/system discounts without codes

### 2. Customer Eligibility Types
- **All Customers**: Available to everyone
- **Specific Customers**: Only available to customers in the `eligibleCustomerIds` list
- **First Time Registration**: Available only to customers within the specified `validDays` after registration

### 2. Birthday Coupons
- Checks if the current date falls within the birthday coupon validity period
- Uses `validDaysBeforeBirthday` and `validDaysAfterBirthday` to determine eligibility
- Only shown to customers with a birth date on file

### 3. Date Validity
- Filters out expired discounts (`expiresAt` < current date)
- Filters out future discounts (`startsAt` > current date)
- Only returns currently active discounts

## Mobile-Friendly Fields

The response includes additional fields specifically for mobile app usage:

- `isExpired`: Boolean indicating if the discount has expired
- `daysUntilExpiry`: Number of days until the discount expires (null if no expiry)
- `canUse`: Always true for returned discounts (all returned discounts are usable)
- `eligibilityReason`: Human-readable explanation of why the customer is eligible
- `isBirthdaySpecial`: Boolean indicating if this is a birthday-specific discount for this customer

## Error Responses

### 400 Bad Request
```json
{
  "message": "Customer ID is required"
}
```

### 404 Not Found
```json
{
  "message": "Customer not found"
}
```

### 500 Internal Server Error
```json
{
  "message": "Failed to fetch customer discounts"
}
```

## Example Usage

### Request
```bash
curl -X GET "https://your-domain.com/api/discounts/customer" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <jwt_token>"
```

### Response
```json
{
  "customerId": "4e3e69f2-9e8b-4aaf-b4ca-1794c55c62a7",
  "discounts": [
    {
      "id": 1,
      "code": null,
      "name": "10% off",
      "description": null,
      "category": "amount_off_order",
      "type": "percentage",
      "value": 10,
      "minimumOrderAmount": null,
      "maximumDiscountAmount": null,
      "usageLimit": null,
      "usedCount": 0,
      "isActive": true,
      "startsAt": "2025-07-16T17:00:00.000Z",
      "expiresAt": null,
      "appliesTo": "specific_products",
      "eligibleProductIds": null,
      "eligibleCollectionIds": null,
      "isBirthdayCoupon": false,
      "validDaysBeforeBirthday": null,
      "validDaysAfterBirthday": null,
      "combinable": false,
      "isExpired": false,
      "daysUntilExpiry": null,
      "canUse": true,
      "eligibilityReason": "Available to all customers",
      "isBirthdaySpecial": false
    }
  ],
  "totalCount": 1,
  "message": "Found 1 available discount(s) for customer"
}
```

## TypeScript Support

The API includes comprehensive TypeScript types for type-safe integration:

### Types Available
- `GetCustomerDiscountsResponse` - Success response type
- `CustomerDiscountItem` - Individual discount item type
- `CustomerDiscountsApiResponse` - Union of all possible responses
- `CustomerDiscountsApiClient` - Type-safe client class
- `CustomerDiscountUtils` - Utility functions for discount manipulation

### Example TypeScript Usage
```typescript
import { CustomerDiscountsApiClient, CustomerDiscountUtils } from './types/customer-discounts-client';

const client = new CustomerDiscountsApiClient('https://your-api-domain.com');

async function loadCustomerDiscounts(authToken: string) {
  const response = await client.getCustomerDiscounts(authToken);
  
  if (CustomerDiscountsApiClient.isSuccessResponse(response)) {
    // TypeScript knows this is GetCustomerDiscountsResponse
    const birthdaySpecials = CustomerDiscountUtils.getBirthdaySpecials(response.discounts);
    const bestDiscount = CustomerDiscountUtils.getBestDiscount(response.discounts, 50);
    
    return {
      allDiscounts: response.discounts,
      birthdaySpecials,
      bestDiscount
    };
  } else {
    // TypeScript knows this is an error response
    console.error('API error:', response.message);
  }
}
```

## Implementation Notes

- **Secured authenticated endpoint** - requires valid Bearer token authentication
- Full TypeScript support with strict typing and validation
- Customer identification through JWT token validation instead of URL parameters
- The endpoint efficiently filters discounts at the database level for performance
- Birthday coupon logic considers the current year's birthday date
- First-time customer discounts consider the customer's registration date and validity period
- All date comparisons use the server's current time zone
- Includes type-safe client and utility functions for easy integration
- Enhanced security by removing customer ID from URL path