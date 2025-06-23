// Download real cosmetic product images and upload to Supabase
// Uses high-quality stock images that represent actual cosmetic products

import { writeFileSync, unlinkSync } from 'fs';

const cosmeticImageUrls = [
  {
    productId: 2,
    name: "Luminous Foundation",
    imageUrl: "https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=800&h=800&fit=crop&crop=center"
  },
  {
    productId: 3,
    name: "Rose Gold Lipstick",
    imageUrl: "https://images.unsplash.com/photo-1586495777744-4413f21062fa?w=800&h=800&fit=crop&crop=center"
  },
  {
    productId: 4,
    name: "Volumizing Mascara",
    imageUrl: "https://images.unsplash.com/photo-1512496015851-a90fb38ba796?w=800&h=800&fit=crop&crop=center"
  },
  {
    productId: 5,
    name: "Glow Highlighter Palette",
    imageUrl: "https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?w=800&h=800&fit=crop&crop=center"
  },
  {
    productId: 6,
    name: "Smoky Eye Shadow Palette",
    imageUrl: "https://images.unsplash.com/photo-1583241475880-2bd917b6fd40?w=800&h=800&fit=crop&crop=center"
  },
  {
    productId: 7,
    name: "Hydrating Primer",
    imageUrl: "https://images.unsplash.com/photo-1570194068737-7fd156ce64a6?w=800&h=800&fit=crop&crop=center"
  },
  {
    productId: 8,
    name: "Berry Blush Compact",
    imageUrl: "https://images.unsplash.com/photo-1611930022073-b7a4ba5fcccd?w=800&h=800&fit=crop&crop=center"
  },
  {
    productId: 9,
    name: "Vitamin C Serum",
    imageUrl: "https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=800&h=800&fit=crop&crop=center"
  },
  {
    productId: 10,
    name: "Retinol Night Cream",
    imageUrl: "https://images.unsplash.com/photo-1571875257149-4b4085d1e4c1?w=800&h=800&fit=crop&crop=center"
  },
  {
    productId: 11,
    name: "Gel Nail Polish Set",
    imageUrl: "https://images.unsplash.com/photo-1519014816548-bf5fe059798b?w=800&h=800&fit=crop&crop=center"
  },
  {
    productId: 12,
    name: "Liquid Eyeliner Pen",
    imageUrl: "https://images.unsplash.com/photo-1631214540430-8c2c0c4dfa6c?w=800&h=800&fit=crop&crop=center"
  },
  {
    productId: 13,
    name: "Lip Gloss Trio",
    imageUrl: "https://images.unsplash.com/photo-1617897903246-719242758050?w=800&h=800&fit=crop&crop=center"
  },
  {
    productId: 14,
    name: "Setting Powder Compact",
    imageUrl: "https://images.unsplash.com/photo-1508296695146-257a814070b4?w=800&h=800&fit=crop&crop=center"
  }
];

async function downloadAndUploadImages() {
  console.log('Downloading real cosmetic product images...\n');

  for (const item of cosmeticImageUrls) {
    try {
      console.log(`Processing ${item.name}...`);
      
      // Download the image
      const response = await fetch(item.imageUrl);
      if (!response.ok) {
        throw new Error(`Failed to download: ${response.statusText}`);
      }

      const arrayBuffer = await response.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      const filename = `${item.productId}-${item.name.replace(/\s+/g, '-').toLowerCase()}.jpg`;
      
      // Save temporarily
      writeFileSync(filename, buffer);
      console.log(`  Downloaded: ${filename}`);

      // Upload to Supabase using FormData
      const FormData = (await import('form-data')).default;
      const formData = new FormData();
      formData.append('image', buffer, {
        filename: filename,
        contentType: 'image/jpeg'
      });

      const uploadResponse = await fetch('http://localhost:5000/api/upload/product-image', {
        method: 'POST',
        body: formData
      });

      if (!uploadResponse.ok) {
        throw new Error(`Upload failed: ${uploadResponse.statusText}`);
      }

      const uploadResult = await uploadResponse.json();
      console.log(`  Uploaded to Supabase: ${uploadResult.imageUrl}`);

      // Update product with the new Supabase URL
      const updateResponse = await fetch(`http://localhost:5000/api/products/${item.productId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          imageUrl: uploadResult.imageUrl,
          imageGallery: [uploadResult.imageUrl]
        })
      });

      if (updateResponse.ok) {
        console.log(`  ✓ Product updated successfully\n`);
      } else {
        console.log(`  ✗ Failed to update product\n`);
      }

      // Clean up
      unlinkSync(filename);

    } catch (error) {
      console.log(`  ✗ Error: ${error.message}\n`);
    }
  }

  console.log('Completed updating all products with meaningful cosmetic images!');
}

downloadAndUploadImages();