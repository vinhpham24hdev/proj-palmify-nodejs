// Create a sample image file and upload it to Supabase storage
// This demonstrates the actual upload functionality

import { createCanvas } from 'canvas';
import FormData from 'form-data';
import fetch from 'node-fetch';
import fs from 'fs';

// Create a sample product image
function createSampleImage() {
  const canvas = createCanvas(500, 500);
  const ctx = canvas.getContext('2d');

  // Create a gradient background
  const gradient = ctx.createLinearGradient(0, 0, 500, 500);
  gradient.addColorStop(0, '#FF6B9D');
  gradient.addColorStop(0.5, '#FFA07A');
  gradient.addColorStop(1, '#FFD700');
  
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 500, 500);

  // Add product text
  ctx.fillStyle = '#FFFFFF';
  ctx.font = 'bold 40px Arial';
  ctx.textAlign = 'center';
  ctx.fillText('COSMETIC', 250, 200);
  ctx.fillText('PRODUCT', 250, 250);
  ctx.fillText('IMAGE', 250, 300);

  // Add border
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 10;
  ctx.strokeRect(25, 25, 450, 450);

  return canvas.toBuffer('image/png');
}

async function uploadSampleImage() {
  try {
    console.log('Creating sample cosmetic product image...');
    
    // Create sample image
    const imageBuffer = createSampleImage();
    const filename = `sample-cosmetic-${Date.now()}.png`;
    
    // Save temporarily
    fs.writeFileSync(filename, imageBuffer);
    console.log(`Created sample image: ${filename}`);

    // Upload to Supabase
    console.log('Uploading to Supabase storage...');
    
    const formData = new FormData();
    formData.append('image', fs.createReadStream(filename));

    const response = await fetch('http://localhost:5000/api/upload/product-image', {
      method: 'POST',
      body: formData
    });

    if (!response.ok) {
      throw new Error(`Upload failed: ${response.statusText}`);
    }

    const result = await response.json();
    console.log('Upload successful!');
    console.log('Supabase URL:', result.imageUrl);
    console.log('File path:', result.filePath);

    // Update a cosmetic product with the new Supabase image
    console.log('\nUpdating Luminous Foundation with Supabase image...');
    
    const updateResponse = await fetch('http://localhost:5000/api/products/2', {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        imageUrl: result.imageUrl,
        imageGallery: [result.imageUrl]
      })
    });

    if (updateResponse.ok) {
      console.log('✓ Product updated with Supabase storage URL');
    } else {
      console.log('✗ Failed to update product');
    }

    // Clean up temporary file
    fs.unlinkSync(filename);
    console.log('✓ Temporary file cleaned up');

    return result.imageUrl;

  } catch (error) {
    console.error('Error:', error.message);
    throw error;
  }
}

uploadSampleImage();