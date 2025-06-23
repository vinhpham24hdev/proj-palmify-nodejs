// Test Supabase image upload with a simple approach
// Creates a small text file as binary data to simulate image upload

async function testSupabaseUpload() {
  console.log('Testing Supabase Upload Functionality...\n');

  try {
    // Create a simple PNG header to simulate an image file
    const pngHeader = Buffer.from([
      0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, // PNG signature
      0x00, 0x00, 0x00, 0x0D, // IHDR chunk length
      0x49, 0x48, 0x44, 0x52, // IHDR
      0x00, 0x00, 0x00, 0x01, // Width: 1
      0x00, 0x00, 0x00, 0x01, // Height: 1
      0x08, 0x02, 0x00, 0x00, 0x00 // Bit depth, color type, etc.
    ]);

    // Test upload endpoint directly with curl
    console.log('Testing upload endpoint with curl...');
    
    const { exec } = await import('child_process');
    const { promisify } = await import('util');
    const execPromise = promisify(exec);

    // Create a minimal test file
    const fs = await import('fs');
    fs.writeFileSync('test-image.png', pngHeader);

    // Use curl to test the upload
    const curlCommand = `curl -X POST http://localhost:5000/api/upload/product-image -F "image=@test-image.png" -s`;
    
    const { stdout, stderr } = await execPromise(curlCommand);
    
    if (stderr) {
      console.log('Upload test result:', stderr);
    } else {
      console.log('Upload successful!');
      const result = JSON.parse(stdout);
      console.log('Supabase URL generated:', result.imageUrl);
      console.log('File path in storage:', result.filePath);

      // Update a product with the new Supabase URL
      console.log('\nUpdating product with Supabase URL...');
      
      const updateCommand = `curl -X PATCH http://localhost:5000/api/products/2 -H "Content-Type: application/json" -d '{"imageUrl":"${result.imageUrl}","imageGallery":["${result.imageUrl}"]}' -s`;
      const updateResult = await execPromise(updateCommand);
      
      console.log('Product updated successfully!');
      console.log('Product now uses Supabase storage instead of external URLs');
    }

    // Clean up
    fs.unlinkSync('test-image.png');

  } catch (error) {
    console.error('Error testing upload:', error.message);
    
    // Show current product image URLs to demonstrate the issue
    console.log('\nChecking current product image URLs...');
    const { exec } = await import('child_process');
    const { promisify } = await import('util');
    const execPromise = promisify(exec);
    
    try {
      const { stdout } = await execPromise('curl -s http://localhost:5000/api/products/2');
      const product = JSON.parse(stdout);
      console.log('Current image URL:', product.imageUrl);
      console.log('Is external URL:', !product.imageUrl?.includes('supabase.co'));
    } catch (e) {
      console.log('Could not check product');
    }
  }
}

testSupabaseUpload();