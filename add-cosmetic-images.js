// Script to add sample cosmetic product images via URL updates
// This demonstrates the image functionality before users upload their own images

const cosmeticImages = [
  {
    productId: 2, // Luminous Foundation
    imageUrl: "https://images.unsplash.com/photo-1596462502278-27bfdc403348?w=500&h=500&fit=crop"
  },
  {
    productId: 3, // Rose Gold Lipstick
    imageUrl: "https://images.unsplash.com/photo-1586495777744-4413f21062fa?w=500&h=500&fit=crop"
  },
  {
    productId: 4, // Volumizing Mascara
    imageUrl: "https://images.unsplash.com/photo-1512496015851-a90fb38ba796?w=500&h=500&fit=crop"
  },
  {
    productId: 5, // Glow Highlighter Palette
    imageUrl: "https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?w=500&h=500&fit=crop"
  },
  {
    productId: 6, // Smoky Eye Shadow Palette
    imageUrl: "https://images.unsplash.com/photo-1583241475880-2bd917b6fd40?w=500&h=500&fit=crop"
  },
  {
    productId: 7, // Hydrating Primer
    imageUrl: "https://images.unsplash.com/photo-1570194068737-7fd156ce64a6?w=500&h=500&fit=crop"
  },
  {
    productId: 8, // Berry Blush Compact
    imageUrl: "https://images.unsplash.com/photo-1611930022073-b7a4ba5fcccd?w=500&h=500&fit=crop"
  },
  {
    productId: 9, // Vitamin C Serum
    imageUrl: "https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=500&h=500&fit=crop"
  },
  {
    productId: 10, // Retinol Night Cream
    imageUrl: "https://images.unsplash.com/photo-1571875257149-4b4085d1e4c1?w=500&h=500&fit=crop"
  },
  {
    productId: 11, // Gel Nail Polish Set
    imageUrl: "https://images.unsplash.com/photo-1519014816548-bf5fe059798b?w=500&h=500&fit=crop"
  },
  {
    productId: 12, // Liquid Eyeliner Pen
    imageUrl: "https://images.unsplash.com/photo-1631214540430-8c2c0c4dfa6c?w=500&h=500&fit=crop"
  },
  {
    productId: 13, // Lip Gloss Trio
    imageUrl: "https://images.unsplash.com/photo-1617897903246-719242758050?w=500&h=500&fit=crop"
  },
  {
    productId: 14, // Setting Powder Compact
    imageUrl: "https://images.unsplash.com/photo-1508296695146-257a814070b4?w=500&h=500&fit=crop"
  }
];

async function updateProductImages() {
  for (const item of cosmeticImages) {
    try {
      const response = await fetch(`http://localhost:5000/api/products/${item.productId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          imageUrl: item.imageUrl,
          imageGallery: [item.imageUrl]
        })
      });
      
      if (response.ok) {
        console.log(`✓ Updated product ${item.productId} with image`);
      } else {
        console.log(`✗ Failed to update product ${item.productId}`);
      }
    } catch (error) {
      console.log(`✗ Error updating product ${item.productId}:`, error.message);
    }
  }
  
  console.log('\nFinished updating cosmetic product images!');
}

updateProductImages();