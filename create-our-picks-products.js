// Create 10 premium "Our Picks" products with professional images

const ourPicksProducts = [
  {
    name: "Radiant Glow Foundation",
    sku: "RGF-001",
    description: "Full-coverage liquid foundation with 24-hour wear and natural radiant finish. Formulated with hyaluronic acid and vitamin E for hydrated, luminous skin.",
    price: 52,
    comparePrice: 65,
    costPerItem: 21,
    stockQuantity: 85,
    type: "Foundation",
    collections: "Our Picks",
    imageUrl: "https://images.unsplash.com/photo-1598300042247-d088f8ab3a91?w=800&h=800&fit=crop"
  },
  {
    name: "Velvet Matte Lipstick",
    sku: "VML-002", 
    description: "Ultra-pigmented matte lipstick with comfortable long-wearing formula. Enriched with vitamin E and jojoba oil for smooth application.",
    price: 28,
    comparePrice: 35,
    costPerItem: 11,
    stockQuantity: 120,
    type: "Lipstick",
    collections: "Our Picks",
    imageUrl: "https://images.unsplash.com/photo-1571875257149-4b4085d1e4c1?w=800&h=800&fit=crop"
  },
  {
    name: "Precision Waterproof Mascara",
    sku: "PWM-003",
    description: "Professional waterproof mascara with precision brush for dramatic length and volume. Smudge-proof formula lasts all day.",
    price: 35,
    comparePrice: 42,
    costPerItem: 14,
    stockQuantity: 95,
    type: "Mascara",
    collections: "Our Picks",
    imageUrl: "https://images.unsplash.com/photo-1580870069867-74c57ee1bb07?w=800&h=800&fit=crop"
  },
  {
    name: "Pro Artist Eyeshadow Palette",
    sku: "PAE-004",
    description: "15-shade professional eyeshadow palette with matte and shimmer finishes. Highly pigmented, blendable formula for endless looks.",
    price: 68,
    comparePrice: 85,
    costPerItem: 27,
    stockQuantity: 60,
    type: "Eyeshadow",
    collections: "Our Picks",
    imageUrl: "https://images.unsplash.com/photo-1596704017254-9b121068fb31?w=800&h=800&fit=crop"
  },
  {
    name: "Hydra-Boost Serum",
    sku: "HBS-005",
    description: "Intensive hydrating serum with hyaluronic acid and peptides. Instantly plumps and smooths skin for a youthful glow.",
    price: 75,
    comparePrice: 90,
    costPerItem: 30,
    stockQuantity: 70,
    type: "Serum",
    collections: "Our Picks",
    imageUrl: "https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=800&h=800&fit=crop"
  },
  {
    name: "Silk Touch Blush Compact",
    sku: "STB-006",
    description: "Finely-milled powder blush with silk-like texture. Buildable coverage for a natural, healthy flush of color.",
    price: 32,
    comparePrice: 40,
    costPerItem: 13,
    stockQuantity: 110,
    type: "Blush",
    collections: "Our Picks",
    imageUrl: "https://images.unsplash.com/photo-1584464491033-06628f3a6b7b?w=800&h=800&fit=crop"
  },
  {
    name: "Diamond Highlighter Trio",
    sku: "DHT-007",
    description: "Luxury highlighter trio with diamond-infused formula. Creates stunning luminosity and dimension for face and body.",
    price: 58,
    comparePrice: 72,
    costPerItem: 23,
    stockQuantity: 45,
    type: "Highlighter",
    collections: "Our Picks",
    imageUrl: "https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?w=800&h=800&fit=crop"
  },
  {
    name: "Age-Defying Night Cream",
    sku: "ADN-008",
    description: "Luxurious anti-aging night cream with retinol and peptides. Reduces fine lines and restores skin elasticity overnight.",
    price: 89,
    comparePrice: 110,
    costPerItem: 36,
    stockQuantity: 35,
    type: "Moisturizer",
    collections: "Our Picks",
    imageUrl: "https://images.unsplash.com/photo-1556228578-8c89e6adf883?w=800&h=800&fit=crop"
  },
  {
    name: "Crystal Nail Lacquer Set",
    sku: "CNL-009",
    description: "Premium nail lacquer collection with 8 crystal-inspired shades. Long-lasting, chip-resistant formula with stunning finish.",
    price: 65,
    comparePrice: 80,
    costPerItem: 26,
    stockQuantity: 55,
    type: "Nail Polish",
    collections: "Our Picks",
    imageUrl: "https://images.unsplash.com/photo-1604654894610-df63bc536371?w=800&h=800&fit=crop"
  },
  {
    name: "Precision Liquid Liner",
    sku: "PLL-010",
    description: "Ultra-fine precision liquid eyeliner with intense black formula. Quick-dry, smudge-proof application for perfect lines.",
    price: 26,
    comparePrice: 32,
    costPerItem: 10,
    stockQuantity: 140,
    type: "Eyeliner",
    collections: "Our Picks",
    imageUrl: "https://images.unsplash.com/photo-1631214540430-8c2c0c4dfa6c?w=800&h=800&fit=crop"
  }
];

async function createOurPicksProducts() {
  console.log('Creating "Our Picks" collection products with professional images...\n');

  for (let i = 0; i < ourPicksProducts.length; i++) {
    const product = ourPicksProducts[i];
    
    try {
      console.log(`Creating ${product.name}...`);
      
      // Download professional image
      const response = await fetch(product.imageUrl);
      if (!response.ok) {
        throw new Error(`Failed to download image: ${response.statusText}`);
      }

      const arrayBuffer = await response.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      const filename = `our-picks-${i + 1}.jpg`;
      
      // Save temporarily
      const fs = await import('fs');
      fs.writeFileSync(filename, buffer);

      // Upload to Supabase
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
      console.log(`  Image uploaded: ${uploadResult.imageUrl}`);

      // Create product with Supabase image
      const productData = {
        ...product,
        imageUrl: uploadResult.imageUrl,
        imageGallery: [uploadResult.imageUrl]
      };
      delete productData.imageUrl; // Remove the external URL, use the Supabase one

      const createResponse = await fetch('http://localhost:5000/api/products', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          ...productData,
          imageUrl: uploadResult.imageUrl,
          imageGallery: [uploadResult.imageUrl]
        })
      });

      if (createResponse.ok) {
        const createdProduct = await createResponse.json();
        console.log(`  ✓ Product created with ID: ${createdProduct.id}\n`);
      } else {
        console.log(`  ✗ Failed to create product\n`);
      }

      // Clean up
      fs.unlinkSync(filename);

    } catch (error) {
      console.log(`  ✗ Error: ${error.message}\n`);
    }
  }

  console.log('Completed creating "Our Picks" collection with 10 premium products!');
}

createOurPicksProducts();