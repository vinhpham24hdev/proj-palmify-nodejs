# Mobile App API Guide

This guide provides comprehensive documentation for integrating the POS system with mobile applications using the authentication API endpoints.

## Base URL
```
https://your-replit-domain.replit.dev
```

## Authentication System Overview

The mobile authentication system now uses **Supabase Auth with JWT tokens** for secure authentication. This provides:

- **Registration**: Create new customer accounts with Supabase Auth integration
- **Sign In**: Authenticate existing customers and return JWT access/refresh tokens
- **Profile**: Retrieve customer profile information with JWT token verification
- **Token Refresh**: Refresh expired access tokens using refresh tokens

### Authentication Flow
1. Register or sign in to receive JWT tokens from Supabase Auth
2. Include access token in `Authorization: Bearer {token}` headers
3. Refresh tokens when they expire (1 hour lifespan)
4. Access protected endpoints with valid tokens

## API Endpoints

### 1. User Registration
**Endpoint:** `POST /api/shop/register`

Creates a new customer account with Supabase Auth integration.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "securepassword123",
  "firstName": "John",
  "lastName": "Doe",
  "name": "John Doe",
  "phone": "+1234567890",
  "address": "123 Main St",
  "city": "New York",
  "state": "NY",
  "country": "USA",
  "zipCode": "10001",
  "birthMonth": 5,
  "birthDay": 15,
  "birthYear": 1990,
  "ageGroup": "25-34",
  "gender": "male",
  "languagePreference": "en",
  "referrer": "mobile_app",
  "marketingConsent": true,
  "termsAccepted": true,
  "privacyPolicyAccepted": true,
  "dataCollectionConsent": true,
  "emailNotifications": true,
  "mobileAppPush": true
}
```

**Response (Success - 201):**
```json
{
  "message": "User registered successfully",
  "customer": {
    "id": "uuid-customer-id",
    "email": "user@example.com",
    "firstName": "John",
    "lastName": "Doe",
    "name": "John Doe",
    "phone": "+1234567890",
    "address": "123 Main St",
    "city": "New York",
    "state": "NY",
    "country": "USA",
    "zipCode": "10001",
    "birthMonth": 5,
    "birthDay": 15,
    "birthYear": 1990,
    "ageGroup": "25-34",
    "gender": "male",
    "languagePreference": "en",
    "referrer": "mobile_app",
    "marketingConsent": true,
    "termsAccepted": true,
    "privacyPolicyAccepted": true,
    "dataCollectionConsent": true,
    "emailNotifications": true,
    "mobileAppPush": true,
    "totalSpent": 0,
    "isActive": true,
    "createdAt": "2024-01-01T00:00:00.000Z"
  },
  "auth": {
    "access_token": "supabase-jwt-token",
    "refresh_token": "supabase-refresh-token",
    "expires_at": 1640995200,
    "user": {
      "id": "uuid-auth-user-id",
      "email": "user@example.com"
    }
  }
}
```

### 2. User Sign In
**Endpoint:** `POST /api/shop/login`

Authenticates existing customers using Supabase Auth and returns JWT tokens with customer data.

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "securepassword123"
}
```

**Response (Success - 200):**
```json
{
  "message": "Login successful",
  "customer": {
    "id": "uuid-customer-id",
    "email": "user@example.com",
    "firstName": "John",
    "lastName": "Doe",
    "name": "John Doe",
    "phone": "+1234567890",
    "address": "123 Main St",
    "city": "New York",
    "state": "NY",
    "country": "USA",
    "zipCode": "10001",
    "birthMonth": 5,
    "birthDay": 15,
    "birthYear": 1990,
    "ageGroup": "25-34",
    "gender": "male",
    "languagePreference": "en",
    "referrer": "mobile_app",
    "marketingConsent": true,
    "termsAccepted": true,
    "privacyPolicyAccepted": true,
    "dataCollectionConsent": true,
    "emailNotifications": true,
    "mobileAppPush": true,
    "totalSpent": 0,
    "isActive": true,
    "createdAt": "2024-01-01T00:00:00.000Z"
  },
  "auth": {
    "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refresh_token": "refresh_token_string",
    "expires_at": 1640995200,
    "expires_in": 3600,
    "token_type": "bearer",
    "user": {
      "id": "uuid-auth-user-id",
      "email": "user@example.com",
      "email_confirmed_at": "2024-01-01T00:00:00.000Z",
      "last_sign_in_at": "2024-01-01T00:00:00.000Z"
    }
  }
}
```

### 3. Get User Profile
**Endpoint:** `GET /api/shop/profile`

Retrieves the authenticated customer's profile information using the JWT token. Secure endpoint that only returns the authenticated user's own data.

**Headers:**
```
Authorization: Bearer {access_token}
```

**Response (Success - 200):**
```json
{
  "customer": {
    "id": "uuid-customer-id",
    "email": "user@example.com",
    "firstName": "John",
    "lastName": "Doe",
    "name": "John Doe",
    "phone": "+1234567890",
    "address": "123 Main St",
    "city": "New York",
    "state": "NY",
    "country": "USA",
    "zipCode": "10001",
    "birthMonth": 5,
    "birthDay": 15,
    "birthYear": 1990,
    "ageGroup": "25-34",
    "gender": "male",
    "languagePreference": "en",
    "referrer": "mobile_app",
    "marketingConsent": true,
    "termsAccepted": true,
    "privacyPolicyAccepted": true,
    "dataCollectionConsent": true,
    "emailNotifications": true,
    "mobileAppPush": true,
    "totalSpent": 0,
    "isActive": true,
    "createdAt": "2024-01-01T00:00:00.000Z"
  }
}
```

### 4. Token Refresh
**Endpoint:** `POST /api/shop/refresh-token`

Refreshes an expired access token using a valid refresh token.

**Request Body:**
```json
{
  "refresh_token": "refresh_token_string"
}
```

**Response (Success - 200):**
```json
{
  "message": "Token refreshed successfully",
  "auth": {
    "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refresh_token": "new_refresh_token_string",
    "expires_at": 1640998800,
    "expires_in": 3600,
    "token_type": "bearer"
  }
}
```

## Error Responses

### 400 Bad Request
```json
{
  "message": "Validation error",
  "errors": [
    {
      "code": "invalid_type",
      "path": ["email"],
      "message": "Invalid email format"
    }
  ]
}
```

### 401 Unauthorized
```json
{
  "message": "Invalid credentials"
}
```

### 404 Not Found
```json
{
  "message": "Customer profile not found"
}
```

### 409 Conflict
```json
{
  "message": "User with this email already exists"
}
```

### 500 Internal Server Error
```json
{
  "message": "Failed to create user account"
}
```

## Data Validation Rules

### Required Fields for Registration
- `email`: Valid email format
- `password`: Minimum 6 characters
- `firstName`: Non-empty string
- `lastName`: Non-empty string
- `name`: Non-empty string
- `ageGroup`: One of: "under-18", "18-24", "25-34", "35-44", "45-54", "55-64", "65-plus"
- `gender`: One of: "male", "female", "non-binary", "prefer-not-to-say"
- `termsAccepted`: Must be true
- `privacyPolicyAccepted`: Must be true

### Optional Fields
- `phone`: Phone number string
- `address`: Street address
- `city`: City name
- `state`: State/province
- `country`: Country name
- `zipCode`: Postal code
- `birthMonth`: Integer 1-12
- `birthDay`: Integer 1-31
- `birthYear`: Four-digit year
- `languagePreference`: Language code (default: "en")
- `referrer`: Referral source
- `marketingConsent`: Boolean (default: false)
- `dataCollectionConsent`: Boolean (default: false)
- `emailNotifications`: Boolean (default: true)
- `mobileAppPush`: Boolean (default: true)

## Complete Authentication Flow Example

Here's how to implement the full authentication cycle in your mobile app:

### 1. Register New User
```bash
POST /api/shop/register
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "securepass123",
  "firstName": "John",
  "lastName": "Doe",
  "name": "John Doe",
  "ageGroup": "25-34",
  "gender": "male",
  "termsAccepted": true,
  "privacyPolicyAccepted": true
}
```

### 2. Sign In for JWT Tokens
```bash
POST /api/shop/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "securepass123"
}
```

### 3. Access Protected Profile
```bash
GET /api/shop/profile
Authorization: Bearer {access_token}
```

### 4. Refresh Expired Tokens
```bash
POST /api/shop/refresh-token
Content-Type: application/json

{
  "refresh_token": "{refresh_token}"
}
```

## Implementation Status ✅

✅ **Supabase Auth Integration**: Complete JWT token authentication  
✅ **User Registration**: Creates Supabase Auth user + customer profile  
✅ **Secure Login**: Returns JWT access and refresh tokens  
✅ **Protected Endpoints**: JWT token verification middleware  
✅ **Token Refresh**: Automatic token renewal system  
✅ **Secure Profile Access**: Uses JWT token user ID, prevents unauthorized access  
✅ **Schema Validation**: Proper data type validation for all fields  
✅ **Security Fixed**: Profile endpoint no longer accepts userId parameter  

## Mobile App Integration Notes

- Access tokens expire in 1 hour (3600 seconds)
- Refresh tokens are long-lived for seamless user experience
- Store tokens securely using your platform's secure storage
- Implement automatic token refresh before expiration
- Handle 401 Unauthorized responses by refreshing tokens

## Authentication Flow

### Current Implementation Status

✅ **Sign-in Endpoint**: `/api/shop/login` - Working with database authentication
✅ **Profile Endpoint**: `/api/shop/profile/:userId` - Working with UUID customer lookup
⚠️ **Registration Endpoint**: `/api/shop/register` - Requires Supabase Auth configuration

The sign-in and profile endpoints are fully functional and tested. The registration endpoint is available but currently requires proper Supabase Auth configuration for user creation.

### Working Example Flow

1. **Test existing customer login**:
```bash
curl -X POST "http://localhost:5000/api/shop/login" \
  -H "Content-Type: application/json" \
  -d '{"email": "existing@example.com", "password": "password"}'
```

2. **Retrieve customer profile**:
```bash
curl "http://localhost:5000/api/shop/profile/customer-uuid-here"
```

## Integration Examples

### React Native Example
```javascript
// Login function
const login = async (email, password) => {
  try {
    const response = await fetch('/api/shop/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, password }),
    });
    
    const data = await response.json();
    
    if (response.ok) {
      // Store customer data
      await AsyncStorage.setItem('customer_id', data.customer.id);
      await AsyncStorage.setItem('customer_data', JSON.stringify(data.customer));
      return data;
    } else {
      throw new Error(data.message);
    }
  } catch (error) {
    console.error('Login error:', error);
    throw error;
  }
};

// Get Profile function
const getProfile = async (userId) => {
  try {
    const response = await fetch(`/api/shop/profile/${userId}`);
    const data = await response.json();
    
    if (response.ok) {
      return data.customer;
    } else {
      throw new Error(data.message);
    }
  } catch (error) {
    console.error('Profile fetch error:', error);
    throw error;
  }
};

// Registration function (when Supabase Auth is configured)
const register = async (userData) => {
  try {
    const response = await fetch('/api/shop/register', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(userData),
    });
    
    const data = await response.json();
    
    if (response.ok) {
      await AsyncStorage.setItem('customer_id', data.customer.id);
      await AsyncStorage.setItem('customer_data', JSON.stringify(data.customer));
      if (data.auth) {
        await AsyncStorage.setItem('access_token', data.auth.access_token);
        await AsyncStorage.setItem('refresh_token', data.auth.refresh_token);
      }
      return data;
    } else {
      throw new Error(data.message);
    }
  } catch (error) {
    console.error('Registration error:', error);
    throw error;
  }
};
```

### Flutter Example
```dart
import 'dart:convert';
import 'package:http/http.dart' as http;

class AuthService {
  static const String baseUrl = 'https://your-replit-domain.replit.dev';
  
  static Future<Map<String, dynamic>> login(String email, String password) async {
    final response = await http.post(
      Uri.parse('$baseUrl/api/shop/login'),
      headers: {'Content-Type': 'application/json'},
      body: json.encode({'email': email, 'password': password}),
    );
    
    final data = json.decode(response.body);
    
    if (response.statusCode == 200) {
      return data;
    } else {
      throw Exception(data['message']);
    }
  }
  
  static Future<Map<String, dynamic>> getProfile(String userId) async {
    final response = await http.get(
      Uri.parse('$baseUrl/api/shop/profile/$userId'),
    );
    
    final data = json.decode(response.body);
    
    if (response.statusCode == 200) {
      return data['customer'];
    } else {
      throw Exception(data['message']);
    }
  }
  
  static Future<Map<String, dynamic>> register(Map<String, dynamic> userData) async {
    final response = await http.post(
      Uri.parse('$baseUrl/api/shop/register'),
      headers: {'Content-Type': 'application/json'},
      body: json.encode(userData),
    );
    
    final data = json.decode(response.body);
    
    if (response.statusCode == 201) {
      return data;
    } else {
      throw Exception(data['message']);
    }
  }
}
```

## Testing the API

### Working Endpoints Testing

**Test Login with Existing Customer:**
```bash
curl -X POST "https://your-domain.replit.dev/api/shop/login" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "existing.customer@example.com",
    "password": "their-password"
  }'
```

**Test Profile Retrieval:**
```bash
curl "https://your-domain.replit.dev/api/shop/profile/customer-uuid-from-login-response"
```

**Test Registration (when configured):**
```bash
curl -X POST "https://your-domain.replit.dev/api/shop/register" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123",
    "firstName": "Test",
    "lastName": "User",
    "name": "Test User",
    "ageGroup": "25-34",
    "gender": "female",
    "termsAccepted": true,
    "privacyPolicyAccepted": true
  }'
```

## Database Schema

The customer data uses this schema structure:

```sql
CREATE TABLE customers (
  id TEXT PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  firstName TEXT NOT NULL,
  lastName TEXT NOT NULL,
  name TEXT NOT NULL,
  password TEXT NOT NULL,
  phone TEXT,
  address TEXT,
  city TEXT,
  state TEXT,
  country TEXT,
  zipCode TEXT,
  birthMonth INTEGER,
  birthDay INTEGER,
  birthYear INTEGER,
  ageGroup TEXT CHECK (ageGroup IN ('under-18', '18-24', '25-34', '35-44', '45-54', '55-64', '65-plus')),
  gender TEXT CHECK (gender IN ('male', 'female', 'non-binary', 'prefer-not-to-say')),
  languagePreference TEXT DEFAULT 'en',
  referrer TEXT,
  marketingConsent BOOLEAN DEFAULT false,
  termsAccepted BOOLEAN DEFAULT false,
  privacyPolicyAccepted BOOLEAN DEFAULT false,
  dataCollectionConsent BOOLEAN DEFAULT false,
  emailNotifications BOOLEAN DEFAULT true,
  mobileAppPush BOOLEAN DEFAULT true,
  totalSpent DECIMAL DEFAULT 0,
  isActive BOOLEAN DEFAULT true,
  createdAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

## Security Considerations

1. **Password Security**: All passwords are hashed using bcrypt before storage
2. **HTTPS**: Always use HTTPS in production
3. **Input Validation**: All inputs are validated using Zod schemas
4. **Database Security**: Uses parameterized queries to prevent SQL injection
5. **Error Handling**: Sensitive information is not exposed in error messages

## Support

For technical support or questions about the mobile API integration, please refer to the main documentation or contact the development team.

## Current Status Summary

- ✅ **Login Authentication**: Fully working with database validation
- ✅ **Profile Retrieval**: Successfully retrieves customer data by UUID
- ✅ **Database Integration**: PostgreSQL with proper schema and validation
- ⚠️ **User Registration**: Available but requires Supabase Auth configuration
- ✅ **Error Handling**: Comprehensive error responses with proper status codes
- ✅ **Data Validation**: Complete Zod schema validation for all endpoints