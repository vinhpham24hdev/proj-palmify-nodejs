# Custom Wallet Template UI Integration with Mobile API

## Overview

The custom wallet template UI design system is now fully integrated with the `/api/wallet/membership-pass` endpoint for mobile app compatibility. Mobile apps can now generate Apple Wallet passes using the exact same custom design elements that are configured through the admin UI.

## Integration Architecture

### Admin UI → Mobile Pass Generation Flow

1. **Admin creates custom wallet template** via admin interface (`/admin/wallet`)
   - Configures colors (card, text, secondary text)
   - Uploads logo and banner images to Supabase Storage
   - Sets pass header text
   - Assigns template to specific membership levels

2. **Mobile app calls API** → **Real Apple Wallet pass generated**
   - Uses customer authentication to identify membership level
   - Finds assigned wallet template for their membership tier
   - Generates .pkpass file using custom UI design elements
   - Returns actual Apple Wallet pass for installation

## Mobile API Endpoints

### 1. Generate Membership Pass
**Endpoint:** `GET /api/wallet/membership-pass`  
**Authentication:** Required (Customer JWT token)  
**Response:** Binary .pkpass file with custom design

**Custom UI Elements Applied:**
- `backgroundColor`: Uses template's `cardColor` 
- `foregroundColor`: Uses template's `regularTextColor`
- `labelColor`: Uses template's `secondaryTextColor`
- `organizationName`: Uses template's `passHeader`
- `logoUrl`: References template's uploaded logo (via Supabase Storage)
- `bannerUrl`: References template's uploaded banner (via Supabase Storage)

### 2. Check Membership Status
**Endpoint:** `GET /api/wallet/membership-status`  
**Authentication:** Required (Customer JWT token)  
**Response:** JSON with wallet eligibility and membership info

```json
{
  "success": true,
  "walletEligible": true,
  "membership": {
    "level": "Silver",
    "discountPercentage": 10,
    "memberSince": "2025-07-29T11:36:13.232Z"
  }
}
```

## Mobile Implementation Example

### React Native Integration

```javascript
class WalletService {
  constructor(apiBaseUrl, authToken) {
    this.apiBaseUrl = apiBaseUrl;
    this.authToken = authToken;
  }

  // Check if customer has wallet-eligible membership with custom template
  async checkWalletEligibility() {
    const response = await fetch(`${this.apiBaseUrl}/api/wallet/membership-status`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${this.authToken}`,
        'Content-Type': 'application/json',
      },
    });
    const data = await response.json();
    return data.walletEligible && data.membership;
  }

  // Generate membership pass using custom UI design
  async generateMembershipPass() {
    const response = await fetch(`${this.apiBaseUrl}/api/wallet/membership-pass`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${this.authToken}`,
      },
    });

    if (response.ok) {
      const blob = await response.blob();
      // Pass includes all custom UI elements from admin template
      return blob;
    }
    throw new Error('Failed to generate membership pass');
  }
}
```

### Flutter Integration

```dart
class WalletService {
  final Dio _dio;
  
  WalletService(this._dio);

  // Download membership pass with custom design
  Future<String> downloadMembershipPass() async {
    final response = await _dio.get(
      '/api/wallet/membership-pass',
      options: Options(responseType: ResponseType.bytes),
    );
    
    // Save pass to temporary directory
    final tempDir = await getTemporaryDirectory();
    final fileName = 'membership_pass_${DateTime.now().millisecondsSinceEpoch}.pkpass';
    final file = File('${tempDir.path}/$fileName');
    
    await file.writeAsBytes(response.data);
    return file.path;
  }
}
```

## Custom Design Features

### UI Customization Elements
- **Card Color**: Background color of the pass
- **Regular Text Color**: Primary text color  
- **Secondary Text Color**: Label and secondary text color
- **Pass Header**: Organization name displayed on pass
- **Logo**: Brand logo (uploaded to Supabase Storage)
- **Banner**: Background banner image (uploaded to Supabase Storage)

### Membership Integration
- **Automatic Template Selection**: Uses customer's membership level to find assigned template
- **Dynamic Content**: Pass includes customer name, membership level, discount percentage
- **QR Code**: Customer ID encoded for scanning/validation
- **Serial Numbers**: Unique tracking for each generated pass

## Database Schema

The integration uses the existing wallet template assignment system:

```sql
-- Wallet templates with custom UI design
wallet_pass_templates (
  id, pass_type, pass_header, card_color, 
  regular_text_color, secondary_text_color,
  logo_url, banner_url, membership_level_id
)

-- Generated customer passes
wallet_pass_instances (
  id, customer_id, pass_id, serial_number, pass_data
)
```

## Production Requirements

### Apple Developer Configuration
- Pass Type ID: `pass.com.hatsuhiken.membership`
- Team ID: `U77686QHNF`
- Certificates: Located in `server/certificates/`
  - `pass_certificate.pem`
  - `pass_private_key.pem` 
  - `apple_ca_certificate.pem`

### Environment Setup
- All certificates are pre-configured and working
- Supabase Storage handles logo/banner uploads
- Database tracking via `wallet_pass_instances` table

## Testing

Test the integration by:

1. **Admin creates wallet template** with custom colors and logo
2. **Assigns template to membership level** (e.g., Silver → Template ID 1)  
3. **Customer with Silver membership calls API**
4. **Receives .pkpass file** with custom UI design applied
5. **Installs in Apple Wallet** → Custom colors, logo, and branding visible

The system provides complete end-to-end integration from admin UI customization to mobile wallet pass generation with production Apple Developer certificates.