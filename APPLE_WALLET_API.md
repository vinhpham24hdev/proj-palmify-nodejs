# Apple Wallet Integration API Documentation

This API provides comprehensive Apple Wallet pass generation and management for customer membership cards, built using the passkit-generator library.

## Overview

The Apple Wallet integration allows customers to add their membership cards to Apple Wallet on iOS devices, providing easy access to membership benefits, reward points, and discount information.

## Prerequisites

### Apple Developer Setup (Production)
To generate actual .pkpass files in production, you need:

1. **Apple Developer Account** with Pass Type ID configured
2. **Pass Type Certificate** from Apple Developer Portal
3. **Team Identifier** from Apple Developer Account
4. **Pass signing certificates** and private keys
5. **Web Service Certificate** for pass updates

### Current Implementation Status
- ✅ **API Structure**: Complete pass generation and tracking API
- ✅ **Database**: Pass tracking with metadata storage
- ✅ **Pass Data**: Comprehensive membership pass structure
- ✅ **Real .pkpass Generation**: Generates actual .pkpass files using passkit-generator
- ✅ **Certificate Support**: Automatic certificate detection and validation
- ⚠️ **Production Setup**: Requires Apple Developer certificates for production deployment

## API Endpoints

### 1. Generate Membership Pass

**Endpoint:** `GET /api/wallet/membership-pass`

**Authentication:** Required (Customer JWT token)

**Description:** Generates actual Apple Wallet .pkpass file or pass data (demo mode) based on customer's current membership level and reward points.

**Response (With Certificates - Real .pkpass file):**
Returns binary .pkpass file with headers:
- Content-Type: application/vnd.apple.pkpass
- Content-Disposition: attachment; filename="membership-[name].pkpass"

**Response (Demo Mode - Without Certificates):**
```json
{
  "success": true,
  "message": "Apple Wallet pass data generated successfully",
  "passData": {
    "passTypeIdentifier": "pass.com.yourstore.membership",
    "teamIdentifier": "YOUR_TEAM_ID",
    "organizationName": "Your Store",
    "description": "Gold Membership Card",
    "serialNumber": "membership-customer-id-timestamp",
    "generic": {
      "headerFields": [
        {
          "key": "membership-level",
          "label": "MEMBERSHIP LEVEL",
          "value": "GOLD"
        }
      ],
      "primaryFields": [
        {
          "key": "member-name",
          "label": "MEMBER",
          "value": "John Doe"
        }
      ],
      "secondaryFields": [
        {
          "key": "member-since",
          "label": "MEMBER SINCE",
          "value": "2024"
        },
        {
          "key": "discount",
          "label": "DISCOUNT",
          "value": "10%"
        }
      ],
      "auxiliaryFields": [
        {
          "key": "reward-points",
          "label": "REWARD POINTS",
          "value": "150"
        },
        {
          "key": "total-spent",
          "label": "TOTAL SPENT",
          "value": "$1,250.00"
        }
      ]
    },
    "barcodes": [
      {
        "message": "customer-id-for-scanning",
        "format": "PKBarcodeFormatQR",
        "messageEncoding": "iso-8859-1"
      }
    ],
    "backgroundColor": "#6B7280",
    "foregroundColor": "#FFFFFF",
    "labelColor": "#E5E7EB"
  },
  "serialNumber": "membership-customer-id-timestamp",
  "passTypeIdentifier": "pass.com.yourstore.membership",
  "downloadUrl": "/api/wallet/membership-pass/download/serial-number",
  "addToWalletUrl": "https://example.com/passes/serial-number.pkpass"
}
```

### 2. Download Pass File

**Endpoint:** `GET /api/wallet/membership-pass/download/:serialNumber`

**Authentication:** Public (pass-specific)

**Description:** Downloads the actual .pkpass file for adding to Apple Wallet.

**Response (With Certificates):**
Returns binary .pkpass file with headers:
- Content-Type: application/vnd.apple.pkpass
- Content-Disposition: attachment; filename="membership-[name].pkpass"

**Response (Demo Mode - Without Certificates):**
```json
{
  "message": "Apple Wallet pass generation requires proper certificates",
  "passInfo": {
    "serialNumber": "membership-customer-id-timestamp",
    "passType": "membership",
    "customerId": "customer-uuid",
    "metadata": {
      "membershipLevel": "Gold",
      "discountPercentage": 10,
      "rewardPoints": 150
    }
  },
  "certificateStatus": {
    "configured": false,
    "required": [
      "Apple WWDR Certificate (apple_ca_certificate.pem)",
      "Pass Type Certificate (pass_certificate.pem)",
      "Private Key (pass_private_key.pem)"
    ],
    "location": "server/certificates/"
  }
}
```

### 3. List Customer Passes

**Endpoint:** `GET /api/wallet/passes`

**Authentication:** Required (Customer JWT token)

**Description:** Returns all active wallet passes for the authenticated customer.

**Response:**
```json
{
  "success": true,
  "passes": [
    {
      "id": 1,
      "serialNumber": "membership-customer-id-timestamp",
      "passType": "membership",
      "passTypeIdentifier": "pass.com.yourstore.membership",
      "metadata": {
        "membershipLevel": "Gold",
        "discountPercentage": 10,
        "rewardPoints": 150,
        "expirationDate": "2025-12-31T23:59:59.000Z",
        "backgroundColor": "#6B7280"
      },
      "downloadedAt": "2025-07-10T12:00:00.000Z",
      "installedAt": null,
      "lastViewedAt": "2025-07-10T14:30:00.000Z",
      "createdAt": "2025-07-10T12:00:00.000Z",
      "downloadUrl": "/api/wallet/membership-pass/download/serial-number"
    }
  ]
}
```

### 4. Membership Status for Wallet

**Endpoint:** `GET /api/wallet/membership-status`

**Authentication:** Required (Customer JWT token)

**Description:** Returns customer membership information formatted for wallet integration.

**Response:**
```json
{
  "customer": {
    "id": "customer-uuid",
    "name": "John Doe",
    "email": "john@example.com",
    "totalSpent": 1250.00
  },
  "membership": {
    "level": "Gold",
    "discountPercentage": 10,
    "color": "#FFD700",
    "benefits": [
      "10% discount on all purchases",
      "Free shipping on orders over $50",
      "Priority customer support",
      "Early access to sales"
    ],
    "totalSpent": 1250.00,
    "expirationDate": "2025-12-31T23:59:59.000Z",
    "memberSince": "2024-01-15T10:00:00.000Z"
  },
  "rewardPoints": {
    "total": 150,
    "breakdown": [
      {
        "id": 1,
        "points": 100,
        "description": "Purchase reward",
        "earnedDate": "2025-07-01T10:00:00.000Z"
      },
      {
        "id": 2,
        "points": 50,
        "description": "Referral bonus",
        "earnedDate": "2025-07-05T15:30:00.000Z"
      }
    ]
  },
  "walletEligible": true,
  "lastUpdated": "2025-07-10T15:00:00.000Z"
}
```

### 5. Pass Update Webhook

**Endpoint:** `POST /api/wallet/pass-update`

**Authentication:** Apple Wallet Service

**Description:** Handles pass update notifications from Apple Wallet when passes need refreshing.

**Request Body:**
```json
{
  "passTypeIdentifier": "pass.com.yourstore.membership",
  "serialNumber": "membership-customer-id-timestamp"
}
```

## Mobile App Integration

### React Native Example

```javascript
import { Alert } from 'react-native';

class WalletService {
  constructor(apiBaseUrl, authToken) {
    this.apiBaseUrl = apiBaseUrl;
    this.authToken = authToken;
  }

  // Check if customer has wallet-eligible membership
  async checkWalletEligibility() {
    try {
      const response = await fetch(`${this.apiBaseUrl}/api/wallet/membership-status`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${this.authToken}`,
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();
      return data.walletEligible && data.membership;
    } catch (error) {
      console.error('Error checking wallet eligibility:', error);
      return false;
    }
  }

  // Generate membership pass for Apple Wallet
  async generateMembershipPass() {
    try {
      const response = await fetch(`${this.apiBaseUrl}/api/wallet/membership-pass`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${this.authToken}`,
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();
      
      if (data.success) {
        // In production, you would open the .pkpass file URL
        // For now, show the pass data
        Alert.alert(
          'Wallet Pass Generated',
          `Membership pass created!\nSerial: ${data.serialNumber}\nDownload: ${data.downloadUrl}`
        );
        
        return data;
      } else {
        throw new Error(data.message || 'Failed to generate pass');
      }
    } catch (error) {
      console.error('Error generating wallet pass:', error);
      Alert.alert('Error', 'Failed to generate wallet pass');
      return null;
    }
  }

  // Get customer's wallet passes
  async getCustomerPasses() {
    try {
      const response = await fetch(`${this.apiBaseUrl}/api/wallet/passes`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${this.authToken}`,
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();
      return data.success ? data.passes : [];
    } catch (error) {
      console.error('Error fetching wallet passes:', error);
      return [];
    }
  }

  // Open pass download URL (production would open .pkpass file)
  async downloadPass(serialNumber) {
    const downloadUrl = `${this.apiBaseUrl}/api/wallet/membership-pass/download/${serialNumber}`;
    
    try {
      // In production with certificates, this would open the .pkpass file
      // For now, fetch the pass info
      const response = await fetch(downloadUrl);
      const data = await response.json();
      
      Alert.alert('Pass Download', `Pass info retrieved for: ${data.passInfo?.serialNumber}`);
      return data;
    } catch (error) {
      console.error('Error downloading pass:', error);
      Alert.alert('Error', 'Failed to download pass');
      return null;
    }
  }
}

// Usage Example
const walletService = new WalletService('https://your-api.com', 'customer-jwt-token');

// Check if customer can add passes to wallet
const isEligible = await walletService.checkWalletEligibility();

if (isEligible) {
  // Generate new membership pass
  const pass = await walletService.generateMembershipPass();
  
  // Or get existing passes
  const existingPasses = await walletService.getCustomerPasses();
}
```

### iOS Native Integration

```swift
import PassKit

class AppleWalletManager {
    func checkPassAvailability() -> Bool {
        return PKPassLibrary.isPassLibraryAvailable()
    }
    
    func addPassToWallet(passData: Data) {
        guard let pass = try? PKPass(data: passData) else {
            print("Failed to create PKPass from data")
            return
        }
        
        let passLibrary = PKPassLibrary()
        
        if passLibrary.containsPass(pass) {
            print("Pass already exists in wallet")
            return
        }
        
        // Present add pass view controller
        let addPassVC = PKAddPassesViewController(pass: pass)
        // Present the view controller
    }
    
    func downloadAndAddPass(from url: String) {
        guard let passUrl = URL(string: url) else { return }
        
        URLSession.shared.dataTask(with: passUrl) { data, response, error in
            guard let passData = data, error == nil else {
                print("Failed to download pass: \(error?.localizedDescription ?? "Unknown error")")
                return
            }
            
            DispatchQueue.main.async {
                self.addPassToWallet(passData: passData)
            }
        }.resume()
    }
}
```

## Database Schema

The wallet integration uses the `wallet_passes` table to track generated passes:

```sql
CREATE TABLE wallet_passes (
  id SERIAL PRIMARY KEY,
  customer_id TEXT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  pass_type_identifier TEXT NOT NULL,
  serial_number TEXT NOT NULL UNIQUE,
  pass_type TEXT NOT NULL DEFAULT 'membership',
  is_active BOOLEAN DEFAULT true,
  last_updated TIMESTAMP DEFAULT now(),
  downloaded_at TIMESTAMP,
  installed_at TIMESTAMP,
  last_viewed_at TIMESTAMP,
  device_identifier TEXT,
  push_token TEXT,
  metadata JSON,
  created_at TIMESTAMP DEFAULT now()
);
```

## Production Setup Instructions

### 1. Apple Developer Configuration

1. **Create Pass Type ID**
   - Login to Apple Developer Portal
   - Go to Certificates, Identifiers & Profiles
   - Create new Pass Type ID (e.g., `pass.com.yourstore.membership`)

2. **Generate Pass Type Certificate**
   - Create Certificate Signing Request (CSR)
   - Generate Pass Type Certificate in Apple Developer Portal
   - Download certificate and private key

3. **Configure Team Identifier**
   - Update `teamIdentifier` in pass data with your Apple Developer Team ID

### 2. Certificate Setup

1. **Install Certificates**
   ```bash
   # Place certificates in server/certificates/ directory
   server/certificates/
   ├── pass_certificate.pem        # Pass Type Certificate from Apple
   ├── pass_private_key.pem        # Private key for Pass Type Certificate
   └── apple_ca_certificate.pem    # Apple WWDR Certificate
   ```

2. **Environment Variables (Optional)**
   ```bash
   # .env file
   APPLE_PASS_TYPE_ID=pass.com.yourstore.membership
   APPLE_TEAM_ID=YOUR_TEAM_ID
   BUSINESS_NAME=Your Store Name
   PASS_CERT_PASSPHRASE=certificate_password_if_any
   ```

3. **Real .pkpass Generation**
   The API automatically detects certificates and generates real .pkpass files:
   ```javascript
   // Current implementation automatically:
   // 1. Checks for certificates in server/certificates/
   // 2. Generates real .pkpass files using passkit-generator
   // 3. Returns downloadable .pkpass files when certificates are present
   // 4. Falls back to JSON response if certificates missing
   ```

### 3. Web Service Configuration

1. **Update Web Service URL**
   - Set production domain in pass data
   - Configure authentication tokens
   - Implement proper webhook security

2. **Enable Pass Updates**
   - Configure push notifications
   - Implement pass refresh logic
   - Handle pass versioning

## Security Considerations

1. **Certificate Security**
   - Store certificates securely (environment variables, vault)
   - Use proper file permissions
   - Rotate certificates before expiration

2. **Authentication**
   - Verify JWT tokens for customer endpoints
   - Implement proper webhook authentication
   - Validate pass serial numbers

3. **Data Privacy**
   - Encrypt sensitive metadata
   - Implement proper access controls
   - Log pass generation and access

## Error Handling

The API returns appropriate HTTP status codes:

- **200**: Success
- **401**: Authentication required
- **403**: Access denied
- **404**: Pass/customer not found
- **410**: Pass no longer active
- **500**: Server error
- **501**: Feature requires Apple Developer setup

## Future Enhancements

1. **Pass Types**
   - Loyalty cards for frequent customers
   - Coupon passes for discounts
   - Event tickets for special sales

2. **Advanced Features**
   - Location-based pass display
   - Time-based pass updates
   - Push notification integration

3. **Analytics**
   - Pass usage tracking
   - Customer engagement metrics
   - Conversion analysis

This comprehensive Apple Wallet integration provides a complete foundation for membership card management with proper tracking, security, and mobile app compatibility.