# Supabase Storage Implementation Guide

This guide shows how to implement Supabase Storage for image uploads in your ecommerce platform, replacing URL-based image handling with actual file storage.

## Prerequisites

1. **Supabase Project Setup**
   - Create a Supabase project at [supabase.com](https://supabase.com)
   - Get your project URL and anon key from Settings → API

2. **Environment Variables Required**
   ```bash
   SUPABASE_URL=https://your-project-ref.supabase.co
   SUPABASE_ANON_KEY=your-anon-key
   SUPABASE_DATABASE_URL=your-database-connection-string
   ```

## Current Implementation Status

✅ **Backend Components Ready:**
- Supabase client configuration (`server/supabase.ts`)
- File upload middleware (`server/upload.ts`)
- Image upload API endpoints (`server/routes.ts`)
- Storage bucket management
- Graceful fallback when storage not configured

✅ **Frontend Components Ready:**
- Reusable ImageUpload component (`client/src/components/ImageUpload.tsx`)
- File validation and preview
- Upload progress handling
- Error management

## Setup Instructions

### 1. Configure Supabase Storage

Add the required environment variables to your Replit Secrets:

```bash
SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_ANON_KEY=eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9...
```

### 2. Create Storage Buckets

The system automatically creates these buckets on startup:
- `product-images` - Product photos
- `category-images` - Category banners
- `brand-logos` - Brand logos  
- `banner-images` - Homepage banners
- `user-avatars` - User profile pictures

### 3. Configure Storage Policies (Supabase Dashboard)

Enable public access for image viewing:

```sql
-- Allow public read access to all buckets
CREATE POLICY "Public read access" ON storage.objects FOR SELECT USING (true);

-- Allow authenticated uploads (optional - can also allow public uploads)
CREATE POLICY "Authenticated upload" ON storage.objects FOR INSERT 
WITH CHECK (auth.role() = 'authenticated');
```

## API Endpoints Available

### Image Upload Endpoints

**Product Images:**
```
POST /api/upload/product-image
Content-Type: multipart/form-data
Body: { image: File }
```

**Category Images:**
```
POST /api/upload/category-image
Content-Type: multipart/form-data
Body: { image: File }
```

**Brand Logos:**
```
POST /api/upload/brand-logo
Content-Type: multipart/form-data
Body: { logo: File }
```

**Banner Images:**
```
POST /api/upload/banner-image
Content-Type: multipart/form-data
Body: { image: File }
```

**Response Format:**
```json
{
  "message": "Image uploaded successfully",
  "imageUrl": "https://your-project.supabase.co/storage/v1/object/public/product-images/products/1234567890-abc123.jpg",
  "filePath": "products/1234567890-abc123.jpg"
}
```

### File Management

**Delete Files:**
```
DELETE /api/upload/{bucket}/{filePath}
```

## Frontend Integration Examples

### 1. Product Form with Image Upload

```tsx
import { ImageUpload } from '@/components/ImageUpload';

function ProductForm() {
  const [productData, setProductData] = useState({
    name: '',
    imageUrl: ''
  });

  const handleImageUploaded = (imageUrl: string) => {
    setProductData(prev => ({ ...prev, imageUrl }));
  };

  return (
    <form>
      <input 
        value={productData.name}
        onChange={(e) => setProductData(prev => ({ ...prev, name: e.target.value }))}
      />
      
      <ImageUpload
        uploadEndpoint="/api/upload/product-image"
        currentImage={productData.imageUrl}
        onImageUploaded={handleImageUploaded}
        placeholder="Upload product image"
      />
      
      <button type="submit">Save Product</button>
    </form>
  );
}
```

### 2. Category Form with Image Upload

```tsx
function CategoryForm() {
  const [imageUrl, setImageUrl] = useState('');

  return (
    <ImageUpload
      uploadEndpoint="/api/upload/category-image"
      currentImage={imageUrl}
      onImageUploaded={setImageUrl}
      placeholder="Upload category banner"
    />
  );
}
```

## File Specifications

**Supported Formats:** JPG, PNG, WebP, GIF
**Maximum Size:** 5MB per file
**Naming Convention:** `timestamp-randomId.extension`
**Organization:** Files organized in folders by type

## Storage Bucket Structure

```
product-images/
├── products/
│   ├── 1735689123456-abc123.jpg
│   └── 1735689234567-def456.png
category-images/
├── categories/
│   ├── 1735689345678-ghi789.jpg
brand-logos/
├── brands/
│   ├── 1735689456789-jkl012.png
banner-images/
├── banners/
│   ├── 1735689567890-mno345.jpg
user-avatars/
├── 1735689678901-pqr678.jpg
```

## Security Features

1. **File Type Validation** - Only image files accepted
2. **Size Limits** - 5MB maximum per file
3. **Content Type Checking** - MIME type validation
4. **Unique Filenames** - Prevents conflicts and overwrites
5. **Public Read Access** - Images accessible via direct URLs
6. **Authenticated Uploads** - Can be configured for logged-in users only

## Integration with Existing Forms

To add image uploads to existing admin forms, replace the current imageUrl input fields with the ImageUpload component:

**Before:**
```tsx
<input 
  type="url" 
  placeholder="Image URL"
  value={imageUrl}
  onChange={(e) => setImageUrl(e.target.value)}
/>
```

**After:**
```tsx
<ImageUpload
  uploadEndpoint="/api/upload/product-image"
  currentImage={imageUrl}
  onImageUploaded={setImageUrl}
  placeholder="Upload image"
/>
```

## Error Handling

The system handles common scenarios:

- **Missing Supabase Config** - Graceful degradation to URL input
- **Upload Failures** - User-friendly error messages
- **File Type Validation** - Clear feedback on invalid files
- **Size Limit Exceeded** - Specific size limit warnings
- **Network Issues** - Retry functionality and error recovery

## Performance Optimizations

1. **Direct Upload** - Files go straight to Supabase (no server processing)
2. **CDN Delivery** - Supabase provides global CDN for fast image loading
3. **Progressive Loading** - Image previews during upload
4. **Efficient Storage** - Automatic compression and optimization options

## Migration from URL-based Images

Current products with URL-based images will continue working. New uploads will use Supabase Storage. To migrate existing URL images:

1. Download images from current URLs
2. Upload to appropriate Supabase buckets
3. Update database records with new Supabase URLs

This implementation provides a production-ready image storage solution with modern web standards for file handling, security, and performance.