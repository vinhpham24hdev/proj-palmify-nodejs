# Point Conversion Policy API Guide

## Endpoint Details
- **URL**: `/point-conversion/policy/get`
- **Method**: POST
- **Content-Type**: `application/json`

## Request Format

### Required Headers
```
Content-Type: application/json
```

### Required Request Body
```json
{
  "member_id": "string",
  "sub_total": number,
  "service_charge": number,
  "order_surcharge": number,
  "discount": number
}
```

### Field Descriptions
- `member_id`: Customer member ID (string)
- `sub_total`: Order subtotal amount (number)
- `service_charge`: Service charge amount (number)
- `order_surcharge`: Additional surcharge amount (number)
- `discount`: Discount amount applied (number)

## Response Format

### Success Response (HTTP 200)
```json
{
  "policy": {
    "maximum_point_redeemable": number,
    "minimum_point_required": number,
    "multiplier": number
  },
  "message_code": 0
}
```

### Error Response (HTTP 400)
```json
{
  "policy": {
    "maximum_point_redeemable": 0,
    "minimum_point_required": 0,
    "multiplier": 0
  },
  "message_code": 1
}
```

## Business Logic
- **Maximum Redeemable**: 50% of total order value (sub_total + service_charge + order_surcharge - discount)
- **Minimum Required**: 100 points minimum to redeem
- **Multiplier**: 1:1 ratio (1 point = 1 currency unit)

## Common 400 Error Causes
1. **Missing required fields**: All 5 fields must be provided
2. **Wrong data types**: Numeric fields must be numbers, not strings
3. **Null values**: Use 0 instead of null for numeric fields
4. **Missing Content-Type**: Must include `Content-Type: application/json` header
5. **Invalid JSON**: Ensure proper JSON formatting

## Working Example
```bash
curl -X POST "https://your-domain/point-conversion/policy/get" \
  -H "Content-Type: application/json" \
  -d '{
    "member_id": "TEST123",
    "sub_total": 150.75,
    "service_charge": 15.50,
    "order_surcharge": 3.25,
    "discount": 10.00
  }'
```

Expected Response:
```json
{
  "policy": {
    "maximum_point_redeemable": 79,
    "minimum_point_required": 100,
    "multiplier": 1
  },
  "message_code": 0
}
```