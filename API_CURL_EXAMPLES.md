# Sale Products & New Products API - cURL Examples

## Sale Products API (`/api/shop/sale-products`)
Products where `comparePrice > price` (on sale)

### Basic Usage
```bash
# Get all sale products (default: page 1, limit 20, newest first)
curl -s "http://localhost:5000/api/shop/sale-products"

# Get first 5 sale products
curl -s "http://localhost:5000/api/shop/sale-products?limit=5"

# Get page 2 with 10 items per page
curl -s "http://localhost:5000/api/shop/sale-products?page=2&limit=10"
```

### Sorting Options
```bash
# Price: Low to High
curl -s "http://localhost:5000/api/shop/sale-products?sortBy=price_low_to_high&limit=5"

# Price: High to Low
curl -s "http://localhost:5000/api/shop/sale-products?sortBy=price_high_to_low&limit=5"

# Newest products first
curl -s "http://localhost:5000/api/shop/sale-products?sortBy=newest&limit=5"

# Alphabetical by name (A-Z)
curl -s "http://localhost:5000/api/shop/sale-products?sortBy=name&sortOrder=asc&limit=5"

# By creation date (oldest first)
curl -s "http://localhost:5000/api/shop/sale-products?sortBy=createdAt&sortOrder=asc&limit=5"
```

### Filtering Options
```bash
# Filter by brand (brand ID 12)
curl -s "http://localhost:5000/api/shop/sale-products?brandId=12&limit=5"

# Filter by category (category ID 5 - Face Masks)
curl -s "http://localhost:5000/api/shop/sale-products?categoryId=5&limit=5"

# Combined filters: Brand + Category + Sorting
curl -s "http://localhost:5000/api/shop/sale-products?brandId=12&categoryId=1&sortBy=price_low_to_high&limit=5"
```

### Advanced Examples
```bash
# Skincare products on sale, cheapest first
curl -s "http://localhost:5000/api/shop/sale-products?categoryId=1&sortBy=price_low_to_high&limit=10"

# K-Beauty Lab makeup products on sale
curl -s "http://localhost:5000/api/shop/sale-products?brandId=12&categoryId=2&limit=10"

# Most expensive sale products
curl -s "http://localhost:5000/api/shop/sale-products?sortBy=price_high_to_low&limit=5"
```

### Categories for Sale Products
```bash
# Get all categories that have products on sale
curl -s "http://localhost:5000/api/shop/sale-products/categories"

# Get categories with sale products (formatted output)
curl -s "http://localhost:5000/api/shop/sale-products/categories" | jq '[.[] | {id: .id, name: .name}]'
```

---

## New Products API (`/api/shop/new-products`)
Products uploaded within the last 30 days

### Basic Usage
```bash
# Get all new products (default: newest first)
curl -s "http://localhost:5000/api/shop/new-products"

# Get first 5 new products
curl -s "http://localhost:5000/api/shop/new-products?limit=5"

# Get page 2 with 10 items per page
curl -s "http://localhost:5000/api/shop/new-products?page=2&limit=10"
```

### Sorting Options
```bash
# Newest products first (default)
curl -s "http://localhost:5000/api/shop/new-products?sortBy=newest&limit=5"

# Latest products using "new" alias
curl -s "http://localhost:5000/api/shop/new-products?sortBy=new&limit=5"

# Alphabetical by name (A-Z)
curl -s "http://localhost:5000/api/shop/new-products?sortBy=name&sortOrder=asc&limit=5"

# By price (low to high)
curl -s "http://localhost:5000/api/shop/new-products?sortBy=price&sortOrder=asc&limit=5"

# By price (high to low)
curl -s "http://localhost:5000/api/shop/new-products?sortBy=price&sortOrder=desc&limit=5"

# By creation date (oldest first)
curl -s "http://localhost:5000/api/shop/new-products?sortBy=createdAt&sortOrder=asc&limit=5"
```

### Filtering Options
```bash
# Filter by brand (brand ID 12)
curl -s "http://localhost:5000/api/shop/new-products?brandId=12&limit=5"

# Filter by category (category ID 1 - Skincare)
curl -s "http://localhost:5000/api/shop/new-products?categoryId=1&limit=5"

# Combined filters: Brand + Category + Sorting
curl -s "http://localhost:5000/api/shop/new-products?brandId=12&categoryId=2&sortBy=price&sortOrder=asc&limit=5"
```

### Advanced Examples
```bash
# New skincare products, newest first
curl -s "http://localhost:5000/api/shop/new-products?categoryId=1&sortBy=newest&limit=10"

# New makeup products from specific brand
curl -s "http://localhost:5000/api/shop/new-products?brandId=12&categoryId=2&limit=10"

# Cheapest new products across all categories
curl -s "http://localhost:5000/api/shop/new-products?sortBy=price_low_to_high&limit=5"

# Most expensive new products
curl -s "http://localhost:5000/api/shop/new-products?sortBy=price_high_to_low&limit=5"
```

---

## Categories API (`/api/categories`)
Get all available product categories

### Basic Usage
```bash
# Get all categories
curl -s "http://localhost:5000/api/categories"

# Get categories with formatted output
curl -s "http://localhost:5000/api/categories" | jq '[.[] | {id: .id, name: .name, description: .description}]'

# Get specific category by ID
curl -s "http://localhost:5000/api/categories/1"

# Count total categories
curl -s "http://localhost:5000/api/categories" | jq '. | length'
```

### Categories with Sale Products Only
```bash
# Get only categories that have products on sale
curl -s "http://localhost:5000/api/shop/sale-products/categories"

# Compare total categories vs categories with sale products
echo "Total categories:" $(curl -s "http://localhost:5000/api/categories" | jq '. | length')
echo "Categories with sales:" $(curl -s "http://localhost:5000/api/shop/sale-products/categories" | jq '. | length')
```

### Categories with New Products Only
```bash
# Get only categories that have new products (last 30 days)
curl -s "http://localhost:5000/api/shop/new-products/categories"

# Compare categories with new products vs sale products
echo "Categories with new products:" $(curl -s "http://localhost:5000/api/shop/new-products/categories" | jq '. | length')
echo "Categories with sale products:" $(curl -s "http://localhost:5000/api/shop/sale-products/categories" | jq '. | length')
```

### Response Format for Categories
```json
[
  {
    "id": 1,
    "name": "Skincare",
    "description": "Complete skincare solutions for all skin types",
    "isActive": true,
    "createdAt": "2025-07-11T15:11:25.135Z"
  },
  {
    "id": 2,
    "name": "Makeup",
    "description": "Professional makeup products and tools",
    "isActive": true,
    "createdAt": "2025-07-11T15:11:25.135Z"
  }
]
```

---

## Query Parameters Reference

| Parameter | Type | Description | Default | Example |
|-----------|------|-------------|---------|---------|
| `page` | number | Page number (1-based) | 1 | `?page=2` |
| `limit` | number | Items per page (max 100) | 20 | `?limit=50` |
| `sortBy` | string | Sort field | 'createdAt' | `?sortBy=price_low_to_high` |
| `sortOrder` | string | Sort direction (asc/desc) | 'desc' | `?sortOrder=asc` |
| `brandId` | number | Filter by brand ID | - | `?brandId=12` |
| `categoryId` | number | Filter by category ID | - | `?categoryId=5` |

### Sort Options for Sale Products
- `price_low_to_high` - Cheapest first
- `price_high_to_low` - Most expensive first  
- `newest` - Latest products first
- `name` - Alphabetical sorting
- `createdAt` - By creation date

### Sort Options for New Products
- `newest` - Latest products first (default)
- `new` - Latest products first (alias for newest)
- `createdAt` - By creation date
- `name` - Alphabetical sorting
- `price` - By price (use with sortOrder)
- `price_low_to_high` - Cheapest first
- `price_high_to_low` - Most expensive first

---

## Response Format
Both APIs return the same structure:

```json
{
  "products": [
    {
      "id": 72,
      "name": "24K Gold Hydrogel Mask",
      "description": "Luxury 24-karat gold hydrogel mask for instant radiance and hydration",
      "sku": "KB-GLD-001",
      "price": 15.99,
      "comparePrice": 19.99,
      "costPerItem": null,
      "stockAvailable": 11,
      "stockReserved": 6,
      "stockSold": 2,
      "trackQuantity": true,
      "chargeTax": true,
      "continueSelling": false,
      "type": null,
      "brandId": 12,
      "collections": null,
      "tags": "gold,hydrogel,mask,radiance,luxury",
      "imageUrl": "https://images.unsplash.com/...",
      "imageGallery": ["https://images.unsplash.com/..."],
      "variants": [],
      "isPhysicalProduct": true,
      "weight": 10,
      "weightUnit": "lb",
      "isActive": true,
      "eat365ProductId": null,
      "createdAt": "2025-07-13T04:04:31.699Z"
    }
  ],
  "total": 74,
  "page": 1,
  "limit": 20,
  "totalPages": 4
}
```

---

## Testing Examples

```bash
# Test sale products API
curl -s "http://localhost:5000/api/shop/sale-products?limit=2" | jq '.products[] | {name: .name, price: .price, comparePrice: .comparePrice}'

# Test new products API  
curl -s "http://localhost:5000/api/shop/new-products?limit=2" | jq '.products[] | {name: .name, createdAt: .createdAt}'

# Test categories API
curl -s "http://localhost:5000/api/categories" | jq '[.[] | {id: .id, name: .name}] | .[0:5]'

# Get categories with sale products
curl -s "http://localhost:5000/api/shop/sale-products/categories" | jq '. | length'

# Check API status
curl -s "http://localhost:5000/api/shop/test"

# Test brand products with sorting
curl -s "http://localhost:5000/api/brands/12/products?sortBy=price_low_to_high&limit=3" | jq '[.products[] | {name: .name, price: .price}]'
```

---

## Brand Products API (`/api/brands/{id}/products`)
Get products for a specific brand with sorting and filtering options

### Basic Usage
```bash
# Get all products for brand ID 12
curl -s "http://localhost:5000/api/brands/12/products"

# Get products with pagination
curl -s "http://localhost:5000/api/brands/12/products?page=1&limit=10"

# Get products with category filter
curl -s "http://localhost:5000/api/brands/12/products?categoryId=1&limit=5"
```

### Sorting Options
```bash
# Latest products first (newest created)
curl -s "http://localhost:5000/api/brands/12/products?sortBy=new&limit=5"

# Cheapest products first
curl -s "http://localhost:5000/api/brands/12/products?sortBy=price_low_to_high&limit=5"

# Most expensive products first
curl -s "http://localhost:5000/api/brands/12/products?sortBy=price_high_to_low&limit=5"

# Alphabetical by name (A-Z)
curl -s "http://localhost:5000/api/brands/12/products?sortBy=name&sortOrder=asc&limit=5"

# Combined: Category + Sorting
curl -s "http://localhost:5000/api/brands/12/products?categoryId=1&sortBy=price_low_to_high&limit=5"
```

### Sort Options for Brand Products
- `new` - Latest products first (by creation date)
- `price_low_to_high` - Cheapest first
- `price_high_to_low` - Most expensive first
- `name` - Alphabetical sorting (default)
- `price` - By price (use with sortOrder)
- `createdAt` - By creation date (use with sortOrder)
```

---

## Shop Products API (`/api/shop/products`)
Get all products with category filtering, pagination and sorting options

### Basic Usage
```bash
# Get all products
curl -s "http://localhost:5000/api/shop/products"

# Get products with pagination
curl -s "http://localhost:5000/api/shop/products?page=1&limit=10"

# Get products by category ID with sorting
curl -s "http://localhost:5000/api/shop/products?page=1&limit=5&category=1&sortBy=price_low_to_high"
```

### Sorting Options
```bash
# Latest products first (newest created)
curl -s "http://localhost:5000/api/shop/products?category=1&sortBy=new&limit=5"

# Cheapest products first in category 1
curl -s "http://localhost:5000/api/shop/products?category=1&sortBy=price_low_to_high&limit=5"

# Most expensive products first in category 1
curl -s "http://localhost:5000/api/shop/products?category=1&sortBy=price_high_to_low&limit=5"

# Search + Category + Sorting
curl -s "http://localhost:5000/api/shop/products?search=serum&category=1&sortBy=price_low_to_high"
```

### Sort Options for Shop Products
- `new` - Latest products first (by creation date)
- `price_low_to_high` - Cheapest first
- `price_high_to_low` - Most expensive first
- `name` - Alphabetical sorting (default)
- `price` - By price (use with sortOrder)
- `createdAt` - By creation date (use with sortOrder)
```

---

## Complete API Endpoint Reference

| Endpoint | Method | Description | Example |
|----------|--------|-------------|---------|
| `/api/shop/sale-products` | GET | Products on sale (comparePrice > price) | `?categoryId=5&sortBy=price_low_to_high` |
| `/api/shop/new-products` | GET | Products uploaded in last 30 days | `?brandId=12&sortBy=price_low_to_high` |
| `/api/shop/sale-products/categories` | GET | Categories that have sale products | - |
| `/api/shop/new-products/categories` | GET | Categories that have new products | - |
| `/api/categories` | GET | All product categories | - |
| `/api/categories/{id}` | GET | Specific category by ID | `/api/categories/1` |
| `/api/brands/{id}/products` | GET | Products by brand with sorting | `?sortBy=price_low_to_high&categoryId=5` |
| `/api/shop/test` | GET | API health check | - |