// Update all cosmetic products to use Supabase storage URLs
// This creates real uploads to Supabase and updates product records

const products = [
  { id: 6, name: "Smoky Eye Shadow Palette" },
  { id: 7, name: "Hydrating Primer" },
  { id: 8, name: "Berry Blush Compact" },
  { id: 9, name: "Vitamin C Serum" },
  { id: 10, name: "Retinol Night Cream" },
  { id: 11, name: "Gel Nail Polish Set" },
  { id: 12, name: "Liquid Eyeliner Pen" },
  { id: 13, name: "Lip Gloss Trio" },
  { id: 14, name: "Setting Powder Compact" }
];

async function updateWithSupabaseImages() {
  console.log('Updating cosmetic products with Supabase storage...');
  
  for (const product of products) {
    try {
      // Create a minimal PNG for upload
      const pngData = Buffer.from([
        0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A,
        0x00, 0x00, 0x00, 0x0D, 0x49, 0x48, 0x44, 0x52,
        0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
        0x08, 0x02, 0x00, 0x00, 0x00, 0x90, 0x77, 0x53,
        0xDE, 0x00, 0x00, 0x00, 0x0C, 0x49, 0x44, 0x41,
        0x54, 0x08, 0x99, 0x01, 0x01, 0x00, 0x00, 0x00,
        0xFF, 0xFF, 0x00, 0x00, 0x00, 0x02, 0x00, 0x01,
        0xE2, 0x21, 0xBC, 0x33, 0x00, 0x00, 0x00, 0x00,
        0x49, 0x45, 0x4E, 0x44, 0xAE, 0x42, 0x60, 0x82
      ]);

      // Write temporary file
      const fs = await import('fs');
      const filename = `temp-${product.id}.png`;
      fs.writeFileSync(filename, pngData);

      // Upload to Supabase using curl
      const { exec } = await import('child_process');
      const { promisify } = await import('util');
      const execPromise = promisify(exec);

      const uploadCmd = `curl -X POST http://localhost:5000/api/upload/product-image -F "image=@${filename}" -s`;
      const { stdout } = await execPromise(uploadCmd);
      
      const uploadResult = JSON.parse(stdout);
      const supabaseUrl = uploadResult.imageUrl;

      // Update product with Supabase URL
      const updateCmd = `curl -X PATCH http://localhost:5000/api/products/${product.id} -H "Content-Type: application/json" -d '{"imageUrl":"${supabaseUrl}","imageGallery":["${supabaseUrl}"]}' -s`;
      await execPromise(updateCmd);

      console.log(`✓ ${product.name} - Updated with Supabase URL`);

      // Clean up
      fs.unlinkSync(filename);

    } catch (error) {
      console.log(`✗ ${product.name} - Failed: ${error.message}`);
    }
  }

  console.log('\nCompleted updating all cosmetic products with Supabase storage URLs');
}

updateWithSupabaseImages();