# Point Conversion Policy API - cURL Examples

## Basic cURL Command

```bash
curl -X POST "http://localhost:5000/point-conversion/policy/get" \
  -H "Content-Type: application/json" \
  -d '{
    "member_id": "TEST123",
    "sub_total": 100.50,
    "service_charge": 15.00,
    "order_surcharge": 2.50,
    "discount": 5.00
  }'
```

## Production URL Example

```bash
curl -X POST "https://your-domain.com/point-conversion/policy/get" \
  -H "Content-Type: application/json" \
  -d '{
    "member_id": "MEMBER001",
    "sub_total": 150.75,
    "service_charge": 20.00,
    "order_surcharge": 5.25,
    "discount": 10.00
  }'
```

## Minimal Request (with defaults)

```bash
curl -X POST "http://localhost:5000/point-conversion/policy/get" \
  -H "Content-Type: application/json" \
  -d '{
    "member_id": "TEST123"
  }'
```

## Empty Request (will use all defaults)

```bash
curl -X POST "http://localhost:5000/point-conversion/policy/get" \
  -H "Content-Type: application/json" \
  -d '{}'
```

## Expected Response Format

```json
{
  "policy": {
    "maximum_point_redeemable": 56,
    "minimum_point_required": 100,
    "multiplier": 1
  },
  "message_code": 0
}
```

## Field Descriptions

- **member_id**: Customer member ID (optional, defaults to empty)
- **sub_total**: Order subtotal amount (optional, defaults to 0)
- **service_charge**: Service charge amount (optional, defaults to 0)
- **order_surcharge**: Additional surcharge amount (optional, defaults to 0)
- **discount**: Discount amount applied (optional, defaults to 0)

## Response Fields

- **maximum_point_redeemable**: Maximum points that can be redeemed (50% of total order)
- **minimum_point_required**: Minimum points needed to redeem (100 points)
- **multiplier**: Point to currency conversion rate (1:1)
- **message_code**: Always 0 (success)

## Note

This endpoint always returns HTTP 200 status code, even with invalid or missing data.