# Blog System API Documentation

## Overview
The blog system provides a complete content management solution with optimized image handling. Images are uploaded separately to Supabase Storage and referenced by URL, avoiding base64 storage in the database for optimal performance.

## Key Features
- **Optimized Image Handling**: Images uploaded to Supabase Storage, not stored as base64
- **Rich Text Editor**: Full-featured editor with image upload integration
- **SEO Optimization**: Built-in SEO fields for title and description
- **Category Management**: Organize posts by categories
- **Status Management**: Draft, Published, Archived states
- **View Tracking**: Automatic view count tracking
- **Author Management**: Posts linked to admin users

## Architecture

### Database Tables
- `blog_categories`: Categories for organizing posts
- `blog_posts`: Main blog content with HTML content and image URLs
- Images stored in Supabase Storage `blog-images` bucket

### Storage Buckets
- `blog-images/blog-images/`: Images inserted into blog content
- `blog-images/blog-featured/`: Featured images for posts

## API Endpoints

### Blog Posts

#### Get All Posts (Admin)
```
GET /api/blog/posts
```
**Query Parameters:**
- `page` (number): Page number (default: 1)
- `limit` (number): Items per page (default: 10)
- `status` (string): Filter by status (draft, published, archived)
- `categoryId` (number): Filter by category ID

**Response:**
```json
{
  "posts": [
    {
      "id": 1,
      "title": "Sample Blog Post",
      "slug": "sample-blog-post",
      "excerpt": "Brief description of the post",
      "content": "<p>HTML content with <img src='https://...' /> URLs</p>",
      "featuredImageUrl": "https://supabase.../featured-image.jpg",
      "authorId": "user-id",
      "categoryId": 1,
      "tags": ["tech", "tutorial"],
      "status": "published",
      "seoTitle": "Custom SEO Title",
      "seoDescription": "Meta description for search engines",
      "publishedAt": "2025-01-27T10:00:00Z",
      "viewCount": 150,
      "isActive": true,
      "createdAt": "2025-01-27T09:00:00Z",
      "updatedAt": "2025-01-27T10:00:00Z",
      "author": {
        "firstName": "John",
        "lastName": "Doe",
        "email": "john@example.com"
      },
      "category": {
        "name": "Technology"
      }
    }
  ],
  "total": 25,
  "page": 1,
  "limit": 10,
  "totalPages": 3
}
```

#### Get Published Posts (Public)
```
GET /api/blog/posts/published
```
**Query Parameters:**
- `page` (number): Page number (default: 1)
- `limit` (number): Items per page (default: 10)
- `categoryId` (number): Filter by category ID

**Response:** Same format as admin endpoint, but only published posts

#### Get Single Post
```
GET /api/blog/posts/:id
```

#### Get Post by Slug (Public)
```
GET /api/blog/posts/slug/:slug
```
Automatically increments view count for published posts.

#### Create Blog Post
```
POST /api/blog/posts
```
**Request Body:**
```json
{
  "title": "My New Blog Post",
  "excerpt": "Brief description",
  "content": "<p>HTML content with image URLs</p>",
  "categoryId": 1,
  "status": "draft",
  "tags": ["tag1", "tag2"],
  "seoTitle": "SEO Title",
  "seoDescription": "SEO Description",
  "featuredImageUrl": "https://supabase.../image.jpg"
}
```

#### Update Blog Post
```
PUT /api/blog/posts/:id
```

#### Delete Blog Post
```
DELETE /api/blog/posts/:id
```

### Blog Categories

#### Get All Categories
```
GET /api/blog/categories
```

#### Get Active Categories (Public)
```
GET /api/blog/categories/active
```

#### Create Category
```
POST /api/blog/categories
```
**Request Body:**
```json
{
  "name": "Technology",
  "description": "Tech-related posts",
  "imageUrl": "https://supabase.../category-image.jpg",
  "sortOrder": 1,
  "isActive": true
}
```

### Image Upload

#### Blog Content Images
```
POST /api/uploads/blog-images
```
**Form Data:**
- `image`: Image file (max 10MB)

**Response:**
```json
{
  "url": "https://supabase.../blog-images/1234567890-abc123.jpg",
  "fileName": "1234567890-abc123.jpg",
  "size": 245760
}
```

#### Featured Images
```
POST /api/uploads/blog-featured
```
Same format as blog content images, stored in `blog-featured/` folder.

## Frontend Components

### BlogEditor Component
Advanced rich text editor with:
- **Image Upload Integration**: Direct upload to Supabase Storage
- **Live Preview Mode**: Toggle between edit and preview
- **SEO Fields**: Title and description optimization
- **Category Selection**: Dropdown with available categories
- **Tag Management**: Add/remove tags dynamically
- **Status Control**: Draft/Published/Archived states

**Usage:**
```jsx
import { BlogEditor } from "@/components/BlogEditor";

<BlogEditor
  title={title}
  excerpt={excerpt}
  content={content}
  onTitleChange={setTitle}
  onExcerptChange={setExcerpt}
  onContentChange={setContent}
/>
```

### Key Benefits

#### Optimized Image Storage
- **No Base64 Bloat**: Images uploaded to Supabase Storage
- **Fast Loading**: Direct CDN URLs in content
- **Scalable**: No database size impact from images
- **Mobile Friendly**: Optimized URLs for all devices

#### Performance
- **Small Database Records**: Only HTML with URLs stored
- **Fast Queries**: No large blob data in database
- **CDN Delivery**: Images served from Supabase CDN
- **Efficient Sync**: Only content and metadata synchronized

#### Developer Experience
- **Rich Text Editor**: Full WYSIWYG editing experience
- **Image Upload**: Seamless drag-and-drop or button upload
- **Preview Mode**: See final output before publishing
- **SEO Ready**: Built-in optimization fields

## Mobile App Integration

### Content Consumption
Mobile apps can consume blog content using the public endpoints:
- `/api/blog/posts/published` - Get published posts
- `/api/blog/posts/slug/:slug` - Get specific post by slug
- `/api/blog/categories/active` - Get available categories

### Image Handling
All images in blog content are Supabase URLs, perfect for mobile consumption:
- No base64 decoding required
- Direct image loading from CDN
- Automatic resizing and optimization
- Consistent performance across platforms

## Implementation Notes

### Image Upload Flow
1. User selects image in rich text editor
2. Image uploaded to `/api/uploads/blog-images`
3. Supabase returns public URL
4. URL inserted into editor content as `<img src="..." />`
5. Final HTML content saved to database

### Authentication
- All admin endpoints require authentication
- Public endpoints (published posts, categories) are open
- Image uploads require valid Supabase session token

### SEO Features
- Auto-generated slugs from titles
- Custom SEO title and description fields
- View count tracking for analytics
- Category-based organization
- Tag-based classification

This architecture ensures optimal performance, scalability, and developer experience while maintaining the rich content creation capabilities needed for a professional blog system.