# Referral System API Endpoints - Complete cURL Documentation

## Base URL
```
http://localhost:5000
```

## Authentication Types

| Type | Header | Description |
|------|--------|-------------|
| **Admin** | `Authorization: Bearer YOUR_ADMIN_TOKEN` | Required for admin-only endpoints |
| **Customer** | `Authorization: Bearer YOUR_CUSTOMER_TOKEN` | Required for customer-specific endpoints |
| **Public** | None | No authentication required |

---

## 1. REFERRAL CODES MANAGEMENT (Admin Only)

### 1.1 Get All Referral Codes
**Endpoint:** `GET /api/referral-codes`
**Auth:** Admin
```bash
curl -X GET "http://localhost:5000/api/referral-codes" \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json"
```

### 1.2 Get Specific Referral Code
**Endpoint:** `GET /api/referral-codes/:id`
**Auth:** Admin
```bash
curl -X GET "http://localhost:5000/api/referral-codes/1" \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json"
```

### 1.3 Create Referral Code
**Endpoint:** `POST /api/referral-codes`
**Auth:** Admin
```bash
curl -X POST "http://localhost:5000/api/referral-codes" \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "customerId": "customer-uuid-here",
    "code": "NEWCODE123",
    "isActive": true,
    "usageCount": 0,
    "maxUsage": 100
  }'
```

### 1.4 Update Referral Code
**Endpoint:** `PATCH /api/referral-codes/:id`
**Auth:** Admin
```bash
curl -X PATCH "http://localhost:5000/api/referral-codes/1" \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "isActive": false,
    "maxUsage": 50
  }'
```

### 1.5 Delete Referral Code
**Endpoint:** `DELETE /api/referral-codes/:id`
**Auth:** Admin
```bash
curl -X DELETE "http://localhost:5000/api/referral-codes/1" \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json"
```

---

## 2. REFERRAL CODE VALIDATION (Public)

### 2.1 Validate Referral Code
**Endpoint:** `GET /api/referral-codes/validate/:code`
**Auth:** Public (no auth required)
```bash
curl -X GET "http://localhost:5000/api/referral-codes/validate/REFD8UFP" \
  -H "Content-Type: application/json"
```

**Response Example:**
```json
{
  "valid": true,
  "code": "REFD8UFP",
  "customerId": "guest-1751602690708-ukxbkwyqa"
}
```

---

## 3. CUSTOMER REFERRAL CODE (Customer Only)

### 3.1 Get My Referral Code
**Endpoint:** `GET /api/shop/referral-code`
**Auth:** Customer
```bash
curl -X GET "http://localhost:5000/api/shop/referral-code" \
  -H "Authorization: Bearer YOUR_CUSTOMER_TOKEN" \
  -H "Content-Type: application/json"
```

---

## 4. REFERRALS MANAGEMENT

### 4.1 Get All Referrals (Admin)
**Endpoint:** `GET /api/referrals`
**Auth:** Admin
```bash
curl -X GET "http://localhost:5000/api/referrals" \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json"
```

### 4.2 Get All Referrals with Details (Admin)
**Endpoint:** `GET /api/referrals/details`
**Auth:** Admin
```bash
curl -X GET "http://localhost:5000/api/referrals/details" \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN" \
  -H "Content-Type: application/json"
```

### 4.3 Get My Referrals (Customer)
**Endpoint:** `GET /api/shop/referrals`
**Auth:** Customer
```bash
curl -X GET "http://localhost:5000/api/shop/referrals" \
  -H "Authorization: Bearer YOUR_CUSTOMER_TOKEN" \
  -H "Content-Type: application/json"
```

### 4.4 Create Referral
**Endpoint:** `POST /api/referrals`
**Auth:** None (system endpoint)
```bash
curl -X POST "http://localhost:5000/api/referrals" \
  -H "Content-Type: application/json" \
  -d '{
    "referrerId": "referrer-customer-uuid",
    "referredId": "referred-customer-uuid", 
    "referralCodeId": 1,
    "status": "completed",
    "referrerRewardClaimed": false,
    "referrerRewardType": "points",
    "referrerRewardValue": 100,
    "newCustomerRewardClaimed": false,
    "newCustomerRewardType": "points",
    "newCustomerRewardValue": 50,
    "completedAt": "2025-07-21T06:00:00Z"
  }'
```

---

## 5. CUSTOMER REGISTRATION WITH REFERRAL

### 5.1 Register with Referral Code
**Endpoint:** `POST /api/shop/register`
**Auth:** Public
```bash
curl -X POST "http://localhost:5000/api/shop/register" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "newcustomer@example.com",
    "password": "securepassword",
    "firstName": "John",
    "lastName": "Doe",
    "phone": "1234567890",
    "referrer": "REFD8UFP"
  }'
```

---

## 6. MEMBERSHIP ENDPOINTS (Customer Only)

### 6.1 Get Customer Membership
**Endpoint:** `GET /api/shop/membership`
**Auth:** Customer
```bash
curl -X GET "http://localhost:5000/api/shop/membership" \
  -H "Authorization: Bearer YOUR_CUSTOMER_TOKEN" \
  -H "Content-Type: application/json"
```

### 6.2 Get Membership Summary
**Endpoint:** `GET /api/shop/membership/summary`
**Auth:** Customer
```bash
curl -X GET "http://localhost:5000/api/shop/membership/summary" \
  -H "Authorization: Bearer YOUR_CUSTOMER_TOKEN" \
  -H "Content-Type: application/json"
```

---

## Complete Endpoint List Summary

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/api/referral-codes` | Admin | Get all referral codes |
| `GET` | `/api/referral-codes/:id` | Admin | Get specific referral code |
| `POST` | `/api/referral-codes` | Admin | Create referral code |
| `PATCH` | `/api/referral-codes/:id` | Admin | Update referral code |
| `DELETE` | `/api/referral-codes/:id` | Admin | Delete referral code |
| `GET` | `/api/referral-codes/validate/:code` | Public | Validate referral code |
| `GET` | `/api/shop/referral-code` | Customer | Get my referral code |
| `GET` | `/api/referrals` | Admin | Get all referrals |
| `GET` | `/api/referrals/details` | Admin | Get referrals with details |
| `GET` | `/api/shop/referrals` | Customer | Get my referrals |
| `POST` | `/api/referrals` | None | Create referral |
| `POST` | `/api/shop/register` | Public | Register with referral |
| `GET` | `/api/shop/membership` | Customer | Get membership |
| `GET` | `/api/shop/membership/summary` | Customer | Get membership summary |

**Total: 14 referral-related endpoints**

---

## Example Response Formats

### Referral Code Response
```json
{
  "id": 1,
  "customerId": "guest-1751602690708-ukxbkwyqa",
  "code": "REFD8UFP", 
  "isActive": true,
  "usageCount": 1,
  "maxUsage": null,
  "createdAt": "2025-01-14T15:18:10.708Z"
}
```

### Referral Details Response
```json
{
  "id": 1,
  "referrerId": "guest-1751602690708-ukxbkwyqa",
  "referredId": "56890056-330a-463e-8d33-a2234e1a335c",
  "referralCodeId": 1,
  "status": "completed",
  "referrerFirstName": "Test",
  "referrerLastName": "User", 
  "referrerEmail": "test@example.com",
  "referredFirstName": "John",
  "referredLastName": "Doe",
  "referredEmail": "john@example.com",
  "referralCode": "REFD8UFP",
  "rewardClaimed": false,
  "rewardType": "points",
  "rewardValue": 100,
  "createdAt": "2025-07-21T06:03:32.121Z",
  "completedAt": "2025-07-21T06:03:32.121Z"
}
```

---

## Testing Workflow

### Complete Referral Flow Test:
1. **Validate code**: `GET /api/referral-codes/validate/REFD8UFP`
2. **Register user**: `POST /api/shop/register` with referral code
3. **Check referral created**: `GET /api/referrals/details` (admin)
4. **Customer sees their referrals**: `GET /api/shop/referrals` (customer)

### Quick Validation Test:
```bash
# Test public endpoint (no auth needed)
curl -X GET "http://localhost:5000/api/referral-codes/validate/REFD8UFP"

# Expected response: {"valid":true,"code":"REFD8UFP","customerId":"..."}
```