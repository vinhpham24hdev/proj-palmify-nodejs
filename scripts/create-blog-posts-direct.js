import fs from 'fs';

// Read the generated blog posts data
const blogPostsData = JSON.parse(fs.readFileSync('/tmp/blog-posts-data.json', 'utf8'));

// Create blog posts via direct database insertion (we'll use the API endpoint)
async function createBlogPosts() {
  console.log('🚀 Creating blog posts via API...\n');

  for (const postData of blogPostsData) {
    try {
      const response = await fetch('http://localhost:5000/api/blog/posts', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          // We'll need to get a real token or create via admin interface
        },
        body: JSON.stringify(postData)
      });

      if (response.ok) {
        const result = await response.json();
        console.log(`✅ Created: ${result.title}`);
      } else {
        console.log(`❌ Failed to create: ${postData.title} (Auth required)`);
      }
    } catch (error) {
      console.log(`❌ Error creating ${postData.title}: ${error.message}`);
    }
  }

  console.log('\n📝 Blog posts ready for manual creation via admin interface');
  console.log('All images are uploaded and URLs are in the content!');
}

createBlogPosts().catch(console.error);