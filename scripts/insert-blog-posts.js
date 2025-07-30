import { createClient } from '@supabase/supabase-js';

// Initialize Supabase client with service role key for direct database access
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function insertBlogPosts() {
  console.log('🚀 Inserting blog posts directly into database...\n');

  // Get admin user ID (we'll use the existing admin user)
  const adminUserId = 'cd4e9044-9d81-4427-95c7-fa0c397be48e';

  const blogPosts = [
    {
      title: "Membership Policy & Terms - Everything You Need to Know",
      slug: "membership-policy-terms-everything-you-need-to-know",
      excerpt: "Comprehensive guide to our membership program terms, conditions, and policies. Learn about your rights, responsibilities, and benefits as a valued member.",
      content: `<h2>Understanding Our Membership Program</h2>
<p>Welcome to our exclusive Korean beauty membership program! Our policy is designed to provide you with the best possible experience while ensuring fairness and transparency for all members.</p>

<img src="https://xcveowawyurxedgyfpni.supabase.co/storage/v1/object/public/blog-images/membership-card.jpg" alt="Premium Membership Card" style="width: 100%; max-width: 600px; margin: 20px 0; border-radius: 8px;">

<h3>Membership Terms & Conditions</h3>
<ul>
  <li><strong>Eligibility:</strong> Open to customers aged 18 and above</li>
  <li><strong>Enrollment:</strong> Free to join with your first purchase</li>
  <li><strong>Points Expiry:</strong> Points expire 24 months after earning</li>
  <li><strong>Account Maintenance:</strong> Must make at least one purchase every 12 months</li>
</ul>

<h3>Privacy & Data Protection</h3>
<p>We take your privacy seriously. Your membership data is protected under our comprehensive privacy policy and is never shared with third parties for marketing purposes.</p>

<img src="https://xcveowawyurxedgyfpni.supabase.co/storage/v1/object/public/blog-images/membership-benefits.jpg" alt="Membership Benefits Overview" style="width: 100%; max-width: 600px; margin: 20px 0; border-radius: 8px;">

<h3>Member Rights & Responsibilities</h3>
<p>As a valued member, you have the right to:</p>
<ul>
  <li>Access your account information 24/7</li>
  <li>Redeem points for discounts and exclusive products</li>
  <li>Receive personalized beauty recommendations</li>
  <li>Get priority customer support</li>
</ul>

<h3>Account Termination Policy</h3>
<p>Members may terminate their account at any time. Upon termination, unused points will be forfeited. We reserve the right to terminate accounts for policy violations.</p>

<p><em>Last updated: July 2025. For questions about our membership policy, contact our customer service team.</em></p>`,
      status: "published",
      author_id: adminUserId,
      category_id: 3,
      tags: ["membership", "policy", "terms", "benefits"],
      seo_title: "Membership Policy & Terms | Korean Beauty Membership Program",
      seo_description: "Complete membership policy guide including terms, conditions, benefits, and member rights for our Korean beauty loyalty program. Join today for exclusive perks!",
      featured_image_url: "https://xcveowawyurxedgyfpni.supabase.co/storage/v1/object/public/blog-images/membership-card.jpg",
      published_at: new Date().toISOString(),
      view_count: 0
    },
    {
      title: "Membership Tiers Guide - Cherry Blossom to Diamond Elite",
      slug: "membership-tiers-guide-cherry-blossom-to-diamond-elite",
      excerpt: "Discover our four membership tiers and their exclusive benefits. From Cherry Blossom to Diamond Elite, find the perfect tier for your beauty journey.",
      content: `<h2>Discover Your Perfect Membership Tier</h2>
<p>Our tiered membership system rewards your loyalty with increasingly valuable benefits. Find the tier that matches your beauty journey!</p>

<img src="https://xcveowawyurxedgyfpni.supabase.co/storage/v1/object/public/blog-images/beauty-tiers.jpg" alt="Beauty Membership Tiers" style="width: 100%; max-width: 600px; margin: 20px 0; border-radius: 8px;">

<h3>🌸 Cherry Blossom (Entry Level)</h3>
<p><strong>Requirement:</strong> $0 - $299 annual spending</p>
<ul>
  <li>5% cashback on all purchases</li>
  <li>Free shipping on orders over $50</li>
  <li>Birthday month 10% discount</li>
  <li>Access to member-only sales</li>
</ul>

<h3>🏮 Red Lantern (Silver)</h3>
<p><strong>Requirement:</strong> $300 - $799 annual spending</p>
<ul>
  <li>8% cashback on all purchases</li>
  <li>Free shipping on all orders</li>
  <li>Birthday month 15% discount</li>
  <li>Early access to new product launches</li>
  <li>Free sample with every order</li>
</ul>

<img src="https://xcveowawyurxedgyfpni.supabase.co/storage/v1/object/public/blog-images/loyalty-program.jpg" alt="Loyalty Program Benefits" style="width: 100%; max-width: 600px; margin: 20px 0; border-radius: 8px;">

<h3>👑 Golden Dynasty (Gold)</h3>
<p><strong>Requirement:</strong> $800 - $1,999 annual spending</p>
<ul>
  <li>12% cashback on all purchases</li>
  <li>Priority customer support</li>
  <li>Birthday month 20% discount</li>
  <li>Exclusive limited edition products</li>
  <li>Free beauty consultation sessions</li>
  <li>Complimentary gift wrapping</li>
</ul>

<h3>💎 Diamond Elite (Platinum)</h3>
<p><strong>Requirement:</strong> $2,000+ annual spending</p>
<ul>
  <li>15% cashback on all purchases</li>
  <li>Dedicated personal beauty advisor</li>
  <li>Birthday month 25% discount</li>
  <li>VIP events and masterclasses</li>
  <li>Free expedited shipping worldwide</li>
  <li>Exclusive collaboration products</li>
  <li>Annual luxury gift set</li>
</ul>

<h3>How to Level Up</h3>
<p>Your tier is automatically updated based on your 12-month rolling purchase history. Enjoy immediate access to new benefits as soon as you qualify!</p>

<p><strong>Pro Tip:</strong> Combine purchases during our seasonal sales to reach the next tier faster while maximizing your savings!</p>`,
      status: "published",
      author_id: adminUserId,
      category_id: 3,
      tags: ["membership", "tiers", "levels", "benefits", "rewards"],
      seo_title: "Membership Tiers & Benefits | Korean Beauty Loyalty Program",
      seo_description: "Explore our 4 membership tiers: Cherry Blossom, Red Lantern, Golden Dynasty, and Diamond Elite. Each tier offers unique benefits and exclusive perks.",
      featured_image_url: "https://xcveowawyurxedgyfpni.supabase.co/storage/v1/object/public/blog-images/beauty-tiers.jpg",
      published_at: new Date().toISOString(),
      view_count: 0
    },
    {
      title: "Complete Korean Beauty Shopping Guide - From Beginner to Pro",
      slug: "complete-korean-beauty-shopping-guide-from-beginner-to-pro",
      excerpt: "Master the art of K-beauty shopping with our comprehensive guide. Learn about skin types, ingredients, routines, and smart shopping tips.",
      content: `<h2>Your Complete Korean Beauty Shopping Guide</h2>
<p>Navigate the world of K-beauty like a pro! This comprehensive guide will help you make informed decisions and discover your perfect skincare routine.</p>

<img src="https://xcveowawyurxedgyfpni.supabase.co/storage/v1/object/public/blog-images/shopping-guide.jpg" alt="Korean Beauty Shopping Guide" style="width: 100%; max-width: 600px; margin: 20px 0; border-radius: 8px;">

<h3>🧴 Understanding Korean Skincare Philosophy</h3>
<p>Korean beauty focuses on prevention and maintenance rather than correction. The key principles include:</p>
<ul>
  <li><strong>Gentle ingredients:</strong> Natural, skin-friendly formulations</li>
  <li><strong>Layering:</strong> Multiple thin layers for maximum absorption</li>
  <li><strong>Consistency:</strong> Daily routine for long-term results</li>
  <li><strong>Hydration:</strong> Maintaining optimal skin moisture levels</li>
</ul>

<h3>🔍 How to Choose Products for Your Skin Type</h3>

<h4>Dry Skin</h4>
<p>Look for products with hyaluronic acid, ceramides, and natural oils. Avoid alcohol-based toners.</p>

<h4>Oily Skin</h4>
<p>Choose lightweight, oil-free formulas with BHA, niacinamide, and tea tree oil.</p>

<h4>Sensitive Skin</h4>
<p>Opt for fragrance-free products with centella asiatica, aloe vera, and minimal ingredients.</p>

<img src="https://xcveowawyurxedgyfpni.supabase.co/storage/v1/object/public/blog-images/skincare-routine.jpg" alt="Korean Skincare Routine Steps" style="width: 100%; max-width: 600px; margin: 20px 0; border-radius: 8px;">

<h3>📋 The Perfect 10-Step Routine</h3>
<ol>
  <li><strong>Oil Cleanser:</strong> Remove makeup and sunscreen</li>
  <li><strong>Water-Based Cleanser:</strong> Deep clean pores</li>
  <li><strong>Exfoliator:</strong> 2-3 times weekly</li>
  <li><strong>Toner:</strong> Balance pH and prep skin</li>
  <li><strong>Essence:</strong> Lightweight hydration boost</li>
  <li><strong>Serums:</strong> Target specific concerns</li>
  <li><strong>Sheet Mask:</strong> Weekly intensive treatment</li>
  <li><strong>Eye Cream:</strong> Delicate under-eye care</li>
  <li><strong>Moisturizer:</strong> Lock in all previous layers</li>
  <li><strong>Sunscreen:</strong> Morning protection (SPF 30+)</li>
</ol>

<img src="https://xcveowawyurxedgyfpni.supabase.co/storage/v1/object/public/blog-images/korean-cosmetics.jpg" alt="Popular Korean Cosmetics" style="width: 100%; max-width: 600px; margin: 20px 0; border-radius: 8px;">

<h3>🛒 Smart Shopping Tips</h3>
<ul>
  <li><strong>Start Small:</strong> Try sample sizes before committing to full products</li>
  <li><strong>Read Reviews:</strong> Check verified customer feedback and ratings</li>
  <li><strong>Check Expiry Dates:</strong> Korean products often have shorter shelf lives</li>
  <li><strong>Seasonal Shopping:</strong> Take advantage of our quarterly beauty sales</li>
  <li><strong>Bundle Deals:</strong> Save money with complete routine sets</li>
</ul>

<h3>💡 Ingredient Spotlight</h3>
<p><strong>Must-try Korean ingredients:</strong></p>
<ul>
  <li><strong>Snail Secretion:</strong> Healing and regeneration</li>
  <li><strong>Ginseng:</strong> Anti-aging and energizing</li>
  <li><strong>Green Tea:</strong> Antioxidant and soothing</li>
  <li><strong>Rice Water:</strong> Brightening and softening</li>
  <li><strong>Bee Venom:</strong> Natural botox alternative</li>
</ul>

<h3>📞 Need Help?</h3>
<p>Our beauty experts are here to help! Contact us for personalized product recommendations based on your skin concerns and goals.</p>

<p><em>Remember: Consistency is key in Korean skincare. Give products 4-6 weeks to show results!</em></p>`,
      status: "published",
      author_id: adminUserId,
      category_id: 3,
      tags: ["shopping guide", "k-beauty", "skincare", "routine", "tips"],
      seo_title: "Korean Beauty Shopping Guide | K-Beauty Tips & Product Selection",
      seo_description: "Complete guide to Korean beauty shopping including skin type matching, 10-step routine, ingredient guide, and expert shopping tips for K-beauty success.",
      featured_image_url: "https://xcveowawyurxedgyfpni.supabase.co/storage/v1/object/public/blog-images/shopping-guide.jpg",
      published_at: new Date().toISOString(),
      view_count: 0
    }
  ];

  for (const post of blogPosts) {
    try {
      const { data, error } = await supabase
        .from('blog_posts')
        .insert(post)
        .select()
        .single();

      if (error) {
        console.error(`❌ Error inserting "${post.title}":`, error);
      } else {
        console.log(`✅ Created: "${post.title}" (ID: ${data.id})`);
      }
    } catch (error) {
      console.error(`❌ Failed to insert "${post.title}":`, error.message);
    }
  }

  console.log('\n🎉 Blog posts insertion completed!');
}

insertBlogPosts().catch(console.error);