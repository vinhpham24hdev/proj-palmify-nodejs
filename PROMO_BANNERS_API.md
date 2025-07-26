# Promo Banners API Documentation

## Overview
Complete API documentation for Promo Banners system designed for seamless mobile app integration.

## Base URL
```
https://your-domain.com/api
```

## Endpoints

### 1. Get All Active Promo Banners (Public - Mobile Optimized)
**Endpoint:** `GET /api/promo-banners/active`
**Authentication:** None required
**Description:** Returns only active promo banners sorted by sortOrder for public/mobile consumption

#### cURL Command:
```bash
curl -X GET "https://your-domain.com/api/promo-banners/active" \
  -H "Content-Type: application/json"
```

#### Response Format:
```json
[
  {
    "id": 1,
    "title": "SAVE50",
    "desktopImageUrl": "https://xcveowawyurxedgyfpni.supabase.co/storage/v1/object/public/banner-images/promo-banners/1753501271415-e6xg2s002ov.jpg",
    "mobileImageUrl": "https://xcveowawyurxedgyfpni.supabase.co/storage/v1/object/public/banner-images/promo-banners/1753501275637-wh24tsj5fx.jpg",
    "bannerUrl": "",
    "description": "SAVE50",
    "promoCode": "SAVE50",
    "isActive": true,
    "sortOrder": 1,
    "createdAt": "2025-07-26T03:41:26.110Z",
    "updatedAt": "2025-07-26T03:41:26.110Z"
  }
]
```

### 2. Get All Promo Banners (Admin)
**Endpoint:** `GET /api/promo-banners`
**Authentication:** None required (includes inactive banners)
**Description:** Returns all promo banners for admin interface

#### cURL Command:
```bash
curl -X GET "https://your-domain.com/api/promo-banners" \
  -H "Content-Type: application/json"
```

### 3. Get Specific Promo Banner
**Endpoint:** `GET /api/promo-banners/{id}`
**Authentication:** None required
**Description:** Returns specific promo banner by ID

#### cURL Command:
```bash
curl -X GET "https://your-domain.com/api/promo-banners/1" \
  -H "Content-Type: application/json"
```

## Response Fields

| Field | Type | Description |
|-------|------|-------------|
| `id` | number | Unique promo banner identifier |
| `title` | string | Banner title/name |
| `desktopImageUrl` | string | URL for desktop version of banner image |
| `mobileImageUrl` | string | URL for mobile version of banner image |
| `bannerUrl` | string | Optional URL for banner click destination |
| `description` | string | Optional banner description |
| `promoCode` | string | Optional associated promo code |
| `isActive` | boolean | Whether banner is currently active |
| `sortOrder` | number | Display order (lower numbers first) |
| `createdAt` | string | ISO timestamp of creation |
| `updatedAt` | string | ISO timestamp of last update |

## Mobile Integration Examples

### Flutter/Dart Example:
```dart
import 'dart:convert';
import 'package:http/http.dart' as http;

class PromoBanner {
  final int id;
  final String title;
  final String desktopImageUrl;
  final String mobileImageUrl;
  final String? bannerUrl;
  final String? description;
  final String? promoCode;
  final bool isActive;
  final int sortOrder;
  final DateTime createdAt;
  final DateTime updatedAt;

  PromoBanner({
    required this.id,
    required this.title,
    required this.desktopImageUrl,
    required this.mobileImageUrl,
    this.bannerUrl,
    this.description,
    this.promoCode,
    required this.isActive,
    required this.sortOrder,
    required this.createdAt,
    required this.updatedAt,
  });

  factory PromoBanner.fromJson(Map<String, dynamic> json) {
    return PromoBanner(
      id: json['id'],
      title: json['title'],
      desktopImageUrl: json['desktopImageUrl'],
      mobileImageUrl: json['mobileImageUrl'],
      bannerUrl: json['bannerUrl'],
      description: json['description'],
      promoCode: json['promoCode'],
      isActive: json['isActive'],
      sortOrder: json['sortOrder'],
      createdAt: DateTime.parse(json['createdAt']),
      updatedAt: DateTime.parse(json['updatedAt']),
    );
  }
}

Future<List<PromoBanner>> fetchActiveBanners() async {
  final response = await http.get(
    Uri.parse('https://your-domain.com/api/promo-banners/active'),
    headers: {'Content-Type': 'application/json'},
  );

  if (response.statusCode == 200) {
    List<dynamic> jsonList = json.decode(response.body);
    return jsonList.map((json) => PromoBanner.fromJson(json)).toList();
  } else {
    throw Exception('Failed to load promo banners');
  }
}
```

### React Native/JavaScript Example:
```javascript
const fetchActiveBanners = async () => {
  try {
    const response = await fetch('https://your-domain.com/api/promo-banners/active', {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error('Failed to fetch promo banners');
    }

    const banners = await response.json();
    return banners;
  } catch (error) {
    console.error('Error fetching promo banners:', error);
    throw error;
  }
};
```

## Error Responses

### 404 Not Found (Specific Banner)
```json
{
  "message": "Promo banner not found"
}
```

### 500 Internal Server Error
```json
{
  "message": "Failed to fetch promo banners"
}
```

## Testing with Production Data

### Local Development:
```bash
curl -X GET "http://localhost:5000/api/promo-banners/active" \
  -H "Content-Type: application/json"
```

### Production:
```bash
curl -X GET "https://your-production-domain.com/api/promo-banners/active" \
  -H "Content-Type: application/json"
```

## Notes for Mobile Development

1. **Image Optimization**: Both `desktopImageUrl` and `mobileImageUrl` are provided. Use `mobileImageUrl` for mobile devices for better performance.

2. **Caching**: Consider implementing client-side caching as banner data doesn't change frequently.

3. **Error Handling**: Always implement proper error handling for network requests.

4. **Banner Clicks**: If `bannerUrl` is provided, implement click handlers to navigate to the specified URL.

5. **Promo Code Integration**: If `promoCode` is provided, you can pre-fill discount codes in checkout flows.

6. **Sorting**: Banners are returned sorted by `sortOrder` (ascending), display them in the order received.