# Product Blog API Documentation

This documentation provides comprehensive cURL examples for accessing product blogs through our API endpoints.

## Base URL
```
http://localhost:5000
```

## Available Endpoints

### 1. Get All Product Blogs
```bash
curl -X GET "http://localhost:5000/api/product-blogs" \
  -H "Content-Type: application/json"
```

### 2. Get Blogs by Product ID

#### Get All Blogs for 24K Gold Hydrogel Mask (Product ID: 72)
```bash
curl -X GET "http://localhost:5000/api/product-blogs/product/72" \
  -H "Content-Type: application/json"
```

#### Get All Blogs for Volcanic Clay Pore Mask (Product ID: 73)
```bash
curl -X GET "http://localhost:5000/api/product-blogs/product/73" \
  -H "Content-Type: application/json"
```

#### Get All Blogs for Mineral Sunscreen SPF 50 (Product ID: 74)
```bash
curl -X GET "http://localhost:5000/api/product-blogs/product/74" \
  -H "Content-Type: application/json"
```

#### Get All Blogs for Propolis Healing Ampoule (Product ID: 66)
```bash
curl -X GET "http://localhost:5000/api/product-blogs/product/66" \
  -H "Content-Type: application/json"
```

#### Get All Blogs for Collagen Boosting Essence (Product ID: 63)
```bash
curl -X GET "http://localhost:5000/api/product-blogs/product/63" \
  -H "Content-Type: application/json"
```

### 3. Get Specific Blog by ID
```bash
curl -X GET "http://localhost:5000/api/product-blogs/{blog_id}" \
  -H "Content-Type: application/json"
```

### 4. Get Blog by Slug
```bash
curl -X GET "http://localhost:5000/api/product-blogs/slug/{slug}" \
  -H "Content-Type: application/json"
```

## Specific Blog Examples

### 24K Gold Hydrogel Mask Blogs

#### "Why we love it" Blog
```bash
curl -X GET "http://localhost:5000/api/product-blogs/slug/24k-gold-hydrogel-mask-why-we-love-it" \
  -H "Content-Type: application/json"
```

#### "Featured ingredients" Blog
```bash
curl -X GET "http://localhost:5000/api/product-blogs/slug/24k-gold-hydrogel-mask-featured-ingredients" \
  -H "Content-Type: application/json"
```

#### "How to use it" Blog
```bash
curl -X GET "http://localhost:5000/api/product-blogs/slug/24k-gold-hydrogel-mask-how-to-use-it" \
  -H "Content-Type: application/json"
```

### Volcanic Clay Pore Mask Blogs

#### "Why we love it" Blog
```bash
curl -X GET "http://localhost:5000/api/product-blogs/slug/volcanic-clay-pore-mask-why-we-love-it" \
  -H "Content-Type: application/json"
```

#### "Featured ingredients" Blog
```bash
curl -X GET "http://localhost:5000/api/product-blogs/slug/volcanic-clay-pore-mask-featured-ingredients" \
  -H "Content-Type: application/json"
```

#### "How to use it" Blog
```bash
curl -X GET "http://localhost:5000/api/product-blogs/slug/volcanic-clay-pore-mask-how-to-use-it" \
  -H "Content-Type: application/json"
```

### Mineral Sunscreen SPF 50 Blogs

#### "Why we love it" Blog
```bash
curl -X GET "http://localhost:5000/api/product-blogs/slug/mineral-sunscreen-spf-50-why-we-love-it" \
  -H "Content-Type: application/json"
```

#### "Featured ingredients" Blog
```bash
curl -X GET "http://localhost:5000/api/product-blogs/slug/mineral-sunscreen-spf-50-featured-ingredients" \
  -H "Content-Type: application/json"
```

#### "How to use it" Blog
```bash
curl -X GET "http://localhost:5000/api/product-blogs/slug/mineral-sunscreen-spf-50-how-to-use-it" \
  -H "Content-Type: application/json"
```

### Propolis Healing Ampoule Blogs

#### "Why we love it" Blog
```bash
curl -X GET "http://localhost:5000/api/product-blogs/slug/propolis-healing-ampoule-why-we-love-it" \
  -H "Content-Type: application/json"
```

#### "Featured ingredients" Blog
```bash
curl -X GET "http://localhost:5000/api/product-blogs/slug/propolis-healing-ampoule-featured-ingredients" \
  -H "Content-Type: application/json"
```

#### "How to use it" Blog
```bash
curl -X GET "http://localhost:5000/api/product-blogs/slug/propolis-healing-ampoule-how-to-use-it" \
  -H "Content-Type: application/json"
```

### Collagen Boosting Essence Blogs

#### "Why we love it" Blog
```bash
curl -X GET "http://localhost:5000/api/product-blogs/slug/collagen-boosting-essence-why-we-love-it" \
  -H "Content-Type: application/json"
```

#### "Featured ingredients" Blog
```bash
curl -X GET "http://localhost:5000/api/product-blogs/slug/collagen-boosting-essence-featured-ingredients" \
  -H "Content-Type: application/json"
```

#### "How to use it" Blog
```bash
curl -X GET "http://localhost:5000/api/product-blogs/slug/collagen-boosting-essence-how-to-use-it" \
  -H "Content-Type: application/json"
```

## Response Format

All API endpoints return JSON responses with the following structure:

### Single Blog Response
```json
{
  "id": 12,
  "title": "Why we love it",
  "slug": "24k-gold-hydrogel-mask-why-we-love-it",
  "excerpt": "Discover why the 24K Gold Hydrogel Mask has become our ultimate luxurious anti-aging treatment...",
  "content": "<div class=\"product-blog-content\">...</div>",
  "product_id": 72,
  "status": "published",
  "tags": ["24k-gold", "why-we-love-it", "luxury-skincare", "anti-aging"],
  "seo_title": "Why We Love 24K Gold Hydrogel Mask - Luxurious Anti-Aging Benefits",
  "seo_description": "Discover why the 24K Gold Hydrogel Mask delivers instant luminosity...",
  "published_at": "2025-01-30T10:00:00.000Z",
  "view_count": 0,
  "created_at": "2025-01-30T10:00:00.000Z",
  "updated_at": "2025-01-30T10:00:00.000Z"
}
```

### Multiple Blogs Response
```json
[
  {
    "id": 12,
    "title": "Why we love it",
    "slug": "24k-gold-hydrogel-mask-why-we-love-it",
    "product_id": 72,
    "status": "published",
    "tags": ["24k-gold", "why-we-love-it"],
    // ... other fields
  },
  {
    "id": 13,
    "title": "Featured ingredients",
    "slug": "24k-gold-hydrogel-mask-featured-ingredients",
    "product_id": 72,
    "status": "published",
    "tags": ["24k-gold", "ingredients"],
    // ... other fields
  }
]
```

## Filter Examples

### Get Only Published Blogs by Product ID
```bash
curl -X GET "http://localhost:5000/api/product-blogs?productId=72&status=published" \
  -H "Content-Type: application/json"
```

### Search Blogs by Tag
```bash
curl -X GET "http://localhost:5000/api/product-blogs?tag=24k-gold" \
  -H "Content-Type: application/json"
```

## Error Responses

### Blog Not Found
```json
{
  "success": false,
  "error": "Blog not found",
  "code": 404
}
```

### Invalid Product ID
```json
{
  "success": false,
  "error": "Invalid product ID",
  "code": 400
}
```

## Integration Notes

1. **Mobile App Integration**: All endpoints return consistent JSON structure suitable for mobile app consumption
2. **Image URLs**: All images are hosted on Supabase CDN with URLs like `https://xcveowawyurxedgyfpni.supabase.co/storage/v1/object/public/blog-images/[image-name]`
3. **SEO Ready**: Each blog includes `seo_title` and `seo_description` fields for meta tags
4. **Content Format**: Blog content is in HTML format, ready for web display or mobile WebView rendering
5. **Caching**: Consider implementing client-side caching for better performance

## Product Blog Structure

Each product has exactly 3 blogs:
- **"Why we love it"**: Benefits and user experience
- **"Featured ingredients"**: Detailed ingredient analysis
- **"How to use it"**: Complete application guides

## Available Products with Blogs

| Product ID | Product Name | Blog Count |
|-----------|--------------|------------|
| 72 | 24K Gold Hydrogel Mask | 3 |
| 73 | Volcanic Clay Pore Mask | 3 |
| 74 | Mineral Sunscreen SPF 50 | 3 |
| 66 | Propolis Healing Ampoule | 3 |
| 63 | Collagen Boosting Essence | 3 |

**Total: 15 individual product blogs**