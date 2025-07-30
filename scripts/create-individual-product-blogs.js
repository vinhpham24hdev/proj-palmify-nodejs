import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// Product information
const products = [
  { id: 72, name: "24K Gold Hydrogel Mask", slug: "24k-gold-hydrogel-mask" },
  { id: 73, name: "Volcanic Clay Pore Mask", slug: "volcanic-clay-pore-mask" },
  { id: 74, name: "Mineral Sunscreen SPF 50", slug: "mineral-sunscreen-spf-50" },
  { id: 66, name: "Propolis Healing Ampoule", slug: "propolis-healing-ampoule" },
  { id: 63, name: "Collagen Boosting Essence", slug: "collagen-boosting-essence" }
];

// Create 3 individual blogs per product
const individualBlogs = [];

// 24K Gold Hydrogel Mask Blogs
individualBlogs.push({
  title: "Why we love it",
  slug: "24k-gold-hydrogel-mask-why-we-love-it",
  productId: 72,
  excerpt: "Discover why the 24K Gold Hydrogel Mask has become our ultimate luxurious anti-aging treatment with instant luminosity and long-term benefits.",
  content: `
<div class="product-blog-content">
<img src="https://xcveowawyurxedgyfpni.supabase.co/storage/v1/object/public/blog-images/gold-mask-luxury.jpg" alt="24K Gold Hydrogel Mask showing golden luminosity" style="width: 100%; height: 300px; object-fit: cover; border-radius: 12px; margin: 20px 0;">

<p>The 24K Gold Hydrogel Mask represents the pinnacle of Korean skincare luxury, combining centuries-old gold beauty traditions with cutting-edge hydrogel technology. What makes this mask extraordinary is its ability to deliver immediate visible results while providing long-term anti-aging benefits.</p>

<p>This isn't just another face mask – it's a transformative spa experience that you can enjoy at home. The moment you apply this golden hydrogel, you'll feel the cooling, soothing sensation as active ingredients begin their work. Users consistently report seeing brighter, more radiant skin after just one use, with continued improvements in firmness and elasticity over time.</p>

<p>We love how this mask bridges the gap between indulgent self-care and serious skincare results. The 24K gold particles create a stunning visual effect while working to boost circulation and enhance the absorption of other beneficial ingredients.</p>

<img src="https://xcveowawyurxedgyfpni.supabase.co/storage/v1/object/public/blog-images/gold-mask-results.jpg" alt="Radiant skin results after gold mask treatment" style="width: 100%; height: 300px; object-fit: cover; border-radius: 12px; margin: 20px 0;">
</div>
  `,
  status: "published",
  tags: ["24k-gold", "why-we-love-it", "luxury-skincare", "anti-aging"],
  seoTitle: "Why We Love 24K Gold Hydrogel Mask - Luxurious Anti-Aging Benefits",
  seoDescription: "Discover why the 24K Gold Hydrogel Mask delivers instant luminosity and long-term anti-aging benefits with cutting-edge hydrogel technology.",
  publishedAt: new Date().toISOString()
});

individualBlogs.push({
  title: "Featured ingredients",
  slug: "24k-gold-hydrogel-mask-featured-ingredients",
  productId: 72,
  excerpt: "Explore the powerful ingredients in our 24K Gold Hydrogel Mask including pure gold particles, marine collagen, and hyaluronic acid complex.",
  content: `
<div class="product-blog-content">
<img src="https://xcveowawyurxedgyfpni.supabase.co/storage/v1/object/public/blog-images/gold-ingredients-collage.jpg" alt="24K gold ingredients including gold flakes and marine collagen" style="width: 100%; height: 350px; object-fit: cover; border-radius: 12px; margin: 20px 0;">

<h3>24K Pure Gold Particles</h3>
<p>The star ingredient isn't just for show – 24K gold has been used in skincare for over 4,000 years. These microscopic gold particles help stimulate cellular renewal, boost collagen production, and improve blood circulation. Gold also has natural anti-inflammatory properties that help calm irritated skin and reduce redness.</p>

<h3>Marine Collagen Complex</h3>
<p>Sourced from sustainable marine sources, this bioactive collagen complex penetrates deep into the skin to help restore elasticity and firmness. The small molecular size ensures optimal absorption, helping to plump fine lines and improve skin texture from within.</p>

<h3>Sodium Hyaluronate (Low Molecular)</h3>
<p>Unlike regular hyaluronic acid, this low-molecular-weight version can penetrate deeper into skin layers, providing intense hydration that lasts for hours after mask removal. Each molecule can hold up to 1,000 times its weight in water.</p>

<h3>Adenosine & Peptide Complex</h3>
<p>This powerful anti-aging duo works synergistically to smooth wrinkles and improve skin elasticity. Adenosine is clinically proven to reduce fine lines, while the peptide complex signals cells to produce more collagen naturally.</p>

<h3>Centella Asiatica Extract</h3>
<p>Known as "tiger grass" in Korea, this healing botanical soothes inflammation, accelerates skin repair, and strengthens the skin barrier. It's particularly beneficial for sensitive or stressed skin.</p>
</div>
  `,
  status: "published",
  tags: ["24k-gold", "ingredients", "marine-collagen", "hyaluronic-acid"],
  seoTitle: "24K Gold Hydrogel Mask Ingredients - Gold Particles & Marine Collagen",
  seoDescription: "Learn about the powerful ingredients in 24K Gold Hydrogel Mask including pure gold particles, marine collagen complex, and low molecular hyaluronic acid.",
  publishedAt: new Date().toISOString()
});

individualBlogs.push({
  title: "How to use it",
  slug: "24k-gold-hydrogel-mask-how-to-use-it",
  productId: 72,
  excerpt: "Complete step-by-step guide on how to properly apply and use the 24K Gold Hydrogel Mask for maximum anti-aging benefits.",
  content: `
<div class="product-blog-content">
<img src="https://xcveowawyurxedgyfpni.supabase.co/storage/v1/object/public/blog-images/gold-mask-application.jpg" alt="Step-by-step application of 24K gold hydrogel mask" style="width: 100%; height: 400px; object-fit: cover; border-radius: 12px; margin: 20px 0;">

<h3>Preparation (2-3 minutes)</h3>
<ul>
<li><strong>Cleanse thoroughly:</strong> Start with a gentle cleanser to remove all makeup, sunscreen, and impurities. This ensures optimal ingredient absorption.</li>
<li><strong>Tone (optional):</strong> Apply a hydrating toner to prep your skin and enhance the mask's effectiveness.</li>
<li><strong>Dry completely:</strong> Pat skin dry with a clean towel – the mask adheres best to completely dry skin.</li>
</ul>

<h3>Application (5 minutes)</h3>
<ul>
<li><strong>Remove carefully:</strong> Take the mask out using the protective film tabs. The hydrogel is delicate, so handle gently.</li>
<li><strong>Position precisely:</strong> Align the eye and mouth openings, then smooth outward from the center. The mask should feel cool and adhere snugly.</li>
<li><strong>Press gently:</strong> Use your fingertips to eliminate air bubbles and ensure full contact with your skin.</li>
<li><strong>Remove protective film:</strong> Peel off the outer protective layer to reveal the golden hydrogel underneath.</li>
</ul>

<h3>Treatment Time (20-30 minutes)</h3>
<p>This is your time to relax and let the mask work its magic. The hydrogel will gradually transfer its essence to your skin while the gold particles boost circulation. You might feel a gentle tingling sensation – this is normal and indicates the active ingredients are working.</p>

<h3>Removal & Aftercare (5 minutes)</h3>
<ul>
<li><strong>Remove gently:</strong> Peel off the mask slowly from the edges. Your skin should feel noticeably softer and more hydrated.</li>
<li><strong>Massage remaining essence:</strong> Don't rinse! Pat and massage any remaining essence into your skin until fully absorbed.</li>
<li><strong>Follow with moisturizer:</strong> Apply your regular moisturizer to lock in the benefits.</li>
<li><strong>Use SPF (morning):</strong> Always finish with broad-spectrum sunscreen during daytime routines.</li>
</ul>

<h3>Usage Schedule</h3>
<ul>
<li><strong>Frequency:</strong> Use 1-2 times per week for maintenance, or 3 times per week for intensive anti-aging treatment.</li>
<li><strong>Timing:</strong> Evening use is ideal as your skin repairs itself overnight, maximizing the mask's benefits.</li>
<li><strong>Storage:</strong> Keep masks in the refrigerator for an extra cooling, depuffing effect.</li>
</ul>
</div>
  `,
  status: "published",
  tags: ["24k-gold", "how-to-use", "application-guide", "skincare-routine"],
  seoTitle: "How to Use 24K Gold Hydrogel Mask - Complete Application Guide",
  seoDescription: "Step-by-step guide on how to properly apply 24K Gold Hydrogel Mask for maximum anti-aging benefits and best results.",
  publishedAt: new Date().toISOString()
});

// Volcanic Clay Pore Mask Blogs
individualBlogs.push({
  title: "Why we love it",
  slug: "volcanic-clay-pore-mask-why-we-love-it",
  productId: 73,
  excerpt: "Discover why our Volcanic Clay Pore Mask from Jeju Island delivers the most effective deep pore cleansing experience.",
  content: `
<div class="product-blog-content">
<img src="https://xcveowawyurxedgyfpni.supabase.co/storage/v1/object/public/blog-images/volcanic-clay-texture.jpg" alt="Volcanic clay mask showing rich, mineral-rich texture" style="width: 100%; height: 300px; object-fit: cover; border-radius: 12px; margin: 20px 0;">

<p>The Volcanic Clay Pore Mask represents everything we love about Korean skincare innovation – it takes a natural, time-tested ingredient and elevates it with modern formulation techniques. Sourced from the pristine volcanic soils of Jeju Island, this mask delivers the kind of deep-cleansing power that modern urban skin desperately needs.</p>

<p>What sets this mask apart is its dual-action approach: it doesn't just draw out impurities like traditional clay masks, but also nourishes skin with essential minerals. The result is deeply cleansed skin that feels refreshed, not stripped or tight. Users consistently report seeing visibly smaller pores and clearer skin after just a few uses.</p>

<p>We're particularly impressed by how this mask handles the delicate balance between powerful cleansing and skin comfort. Even those with sensitive skin can enjoy the benefits of deep pore cleansing without irritation, thanks to the carefully selected supporting ingredients.</p>

<img src="https://xcveowawyurxedgyfpni.supabase.co/storage/v1/object/public/blog-images/volcanic-mask-results.jpg" alt="Clean, refined pores after volcanic clay treatment" style="width: 100%; height: 300px; object-fit: cover; border-radius: 12px; margin: 20px 0;">
</div>
  `,
  status: "published",
  tags: ["volcanic-clay", "why-we-love-it", "pore-cleansing", "jeju-island"],
  seoTitle: "Why We Love Volcanic Clay Pore Mask - Deep Cleansing from Jeju Island",
  seoDescription: "Discover why our Volcanic Clay Pore Mask from Jeju Island delivers superior deep pore cleansing while nourishing skin with essential minerals.",
  publishedAt: new Date().toISOString()
});

individualBlogs.push({
  title: "Featured ingredients",
  slug: "volcanic-clay-pore-mask-featured-ingredients",
  productId: 73,
  excerpt: "Explore the powerful mineral-rich ingredients in our Volcanic Clay Pore Mask including Jeju volcanic clay, bentonite, and bamboo charcoal.",
  content: `
<div class="product-blog-content">
<img src="https://xcveowawyurxedgyfpni.supabase.co/storage/v1/object/public/blog-images/jeju-volcanic-soil.jpg" alt="Jeju volcanic soil showing rich mineral content" style="width: 100%; height: 350px; object-fit: cover; border-radius: 12px; margin: 20px 0;">

<h3>Jeju Volcanic Clay (Scoria)</h3>
<p>Formed over thousands of years from volcanic eruptions on Jeju Island, this mineral-rich clay contains over 20 essential minerals including silica, iron oxide, and aluminum oxide. Its porous structure acts like a magnet for excess sebum, blackheads, and environmental pollutants while delivering skin-beneficial minerals.</p>

<h3>Bentonite Clay</h3>
<p>This powerful clay swells when mixed with water, creating a vacuum effect that draws impurities from deep within pores. It's particularly effective at absorbing excess oil and removing dead skin cells, making it perfect for oily and combination skin types.</p>

<h3>Charcoal Powder (Bamboo)</h3>
<p>Activated bamboo charcoal has an incredibly porous surface that can absorb up to 1,000 times its weight in impurities. It works synergistically with the volcanic clay to provide even deeper cleansing while being gentler than traditional activated charcoal.</p>

<h3>Centella Asiatica Extract</h3>
<p>Known for its anti-inflammatory and healing properties, Centella helps calm any irritation that might occur during the deep-cleansing process. It also supports the skin's natural repair mechanisms, making this mask suitable for sensitive skin.</p>

<h3>Green Tea Extract</h3>
<p>Rich in antioxidants and natural astringents, green tea extract helps tighten pores while protecting skin from free radical damage. It also provides additional oil-control benefits and a fresh, clean feeling.</p>

<h3>Kaolin Clay</h3>
<p>The gentlest of all clays, kaolin provides additional absorption power while maintaining the mask's creamy texture. It's particularly beneficial for sensitive areas and helps ensure the mask removes impurities without over-drying.</p>
</div>
  `,
  status: "published",
  tags: ["volcanic-clay", "ingredients", "jeju-island", "bentonite", "bamboo-charcoal"],
  seoTitle: "Volcanic Clay Pore Mask Ingredients - Jeju Clay & Bamboo Charcoal",
  seoDescription: "Learn about the mineral-rich ingredients in our Volcanic Clay Pore Mask including Jeju volcanic clay, bentonite clay, and bamboo charcoal powder.",
  publishedAt: new Date().toISOString()
});

individualBlogs.push({
  title: "How to use it",
  slug: "volcanic-clay-pore-mask-how-to-use-it",
  productId: 73,
  excerpt: "Complete application guide for the Volcanic Clay Pore Mask to achieve maximum deep cleansing and pore minimizing results.",
  content: `
<div class="product-blog-content">
<img src="https://xcveowawyurxedgyfpni.supabase.co/storage/v1/object/public/blog-images/volcanic-mask-application.jpg" alt="Proper application of volcanic clay mask" style="width: 100%; height: 400px; object-fit: cover; border-radius: 12px; margin: 20px 0;">

<h3>Pre-Treatment Preparation (5 minutes)</h3>
<ul>
<li><strong>Steam your face:</strong> Open pores with a warm, damp towel for 2-3 minutes or use steam from a hot shower. This helps the clay penetrate deeper.</li>
<li><strong>Double cleanse:</strong> Remove makeup with an oil cleanser, then follow with a gentle foam cleanser to ensure completely clean skin.</li>
<li><strong>Exfoliate gently (optional):</strong> Once or twice a week, use a gentle scrub before the mask for enhanced results.</li>
</ul>

<h3>Application Technique (5-7 minutes)</h3>
<ul>
<li><strong>Use clean hands or brush:</strong> Apply with fingertips or a mask brush for even coverage. A brush gives more control and hygiene.</li>
<li><strong>Medium-thick layer:</strong> Apply evenly avoiding the delicate eye and lip areas. The layer should be thick enough that you can't see skin through it.</li>
<li><strong>Focus on problem areas:</strong> Apply extra product to the T-zone, nose, and any areas with enlarged pores or blackheads.</li>
<li><strong>Smooth edges:</strong> Blend the edges well to prevent uneven drying and removal difficulties.</li>
</ul>

<h3>Processing Time (10-15 minutes)</h3>
<p>Allow the mask to dry until it feels tight but isn't completely cracked. The volcanic clay will change from dark gray to a lighter color as it dries and draws out impurities. You might feel a gentle pulling sensation – this is the clay working to extract oil and debris from your pores.</p>

<img src="https://xcveowawyurxedgyfpni.supabase.co/storage/v1/object/public/blog-images/volcanic-mask-removal.jpg" alt="Gentle removal of volcanic clay mask with lukewarm water" style="width: 100%; height: 350px; object-fit: cover; border-radius: 12px; margin: 20px 0;">

<h3>Removal Process (5-8 minutes)</h3>
<ul>
<li><strong>Soften first:</strong> Splash lukewarm water on your face to soften the clay before removal. Never try to peel off a completely dry clay mask.</li>
<li><strong>Use gentle circular motions:</strong> Massage with wet fingers in small circles, using the clay as a gentle exfoliant as you remove it.</li>
<li><strong>Remove thoroughly:</strong> Ensure all clay residue is removed, paying special attention to the hairline and jaw area.</li>
<li><strong>Cool water rinse:</strong> Finish with cool water to help close pores and lock in the cleansing benefits.</li>
</ul>

<h3>Post-Mask Care (3-5 minutes)</h3>
<ul>
<li><strong>Apply toner:</strong> Use an alcohol-free toner to restore pH balance and provide additional pore-tightening benefits.</li>
<li><strong>Hydrate immediately:</strong> Apply a lightweight, non-comedogenic moisturizer while skin is still slightly damp.</li>
<li><strong>Sun protection:</strong> If using during the day, always follow with SPF 30+ sunscreen.</li>
</ul>

<h3>Optimal Usage Schedule</h3>
<ul>
<li><strong>Oily skin:</strong> 2-3 times per week for deep pore maintenance</li>
<li><strong>Combination skin:</strong> 1-2 times per week, focusing on the T-zone</li>
<li><strong>Normal/sensitive skin:</strong> Once per week or as needed for deep cleansing</li>
<li><strong>Best timing:</strong> Evening use allows skin to recover overnight</li>
</ul>
</div>
  `,
  status: "published",
  tags: ["volcanic-clay", "how-to-use", "application-guide", "pore-cleansing"],
  seoTitle: "How to Use Volcanic Clay Pore Mask - Complete Application Guide",
  seoDescription: "Step-by-step guide on how to properly apply Volcanic Clay Pore Mask for maximum deep cleansing and pore minimizing results.",
  publishedAt: new Date().toISOString()
});

// Mineral Sunscreen SPF 50 Blogs
individualBlogs.push({
  title: "Why we love it",
  slug: "mineral-sunscreen-spf-50-why-we-love-it",
  productId: 74,
  excerpt: "Discover why our Mineral Sunscreen SPF 50 has revolutionized daily sun protection with its weightless, invisible finish.",
  content: `
<div class="product-blog-content">
<img src="https://xcveowawyurxedgyfpni.supabase.co/storage/v1/object/public/blog-images/mineral-sunscreen-texture.jpg" alt="Lightweight mineral sunscreen showing smooth, non-greasy texture" style="width: 100%; height: 300px; object-fit: cover; border-radius: 12px; margin: 20px 0;">

<p>This Mineral Sunscreen SPF 50 represents everything we value in Korean skincare: innovation, comfort, and effectiveness. Unlike traditional mineral sunscreens that often leave a white cast or feel heavy and chalky, this formula has revolutionized daily sun protection with its weightless, invisible finish.</p>

<p>What makes this sunscreen truly exceptional is its ability to provide broad-spectrum SPF 50 protection while feeling like a luxurious moisturizer. The advanced micronized zinc oxide and titanium dioxide particles blend seamlessly into all skin tones, making it suitable for everyone from the palest to the deepest complexions.</p>

<p>We're particularly impressed by how this sunscreen works under makeup – it creates the perfect primer-like base that actually helps makeup look better and last longer. Users consistently report that this is the first sunscreen they actually look forward to applying, which is crucial for maintaining consistent daily protection.</p>

<img src="https://xcveowawyurxedgyfpni.supabase.co/storage/v1/object/public/blog-images/daily-sun-protection.jpg" alt="Person with healthy, protected skin showing daily sunscreen benefits" style="width: 100%; height: 300px; object-fit: cover; border-radius: 12px; margin: 20px 0;">
</div>
  `,
  status: "published",
  tags: ["mineral-sunscreen", "why-we-love-it", "spf-50", "daily-protection"],
  seoTitle: "Why We Love Mineral Sunscreen SPF 50 - Weightless UV Protection",
  seoDescription: "Discover why our Mineral Sunscreen SPF 50 revolutionizes daily sun protection with weightless, invisible finish and perfect makeup base properties.",
  publishedAt: new Date().toISOString()
});

individualBlogs.push({
  title: "Featured ingredients",
  slug: "mineral-sunscreen-spf-50-featured-ingredients",
  productId: 74,
  excerpt: "Explore the advanced mineral ingredients in our SPF 50 sunscreen including micronized zinc oxide, titanium dioxide, and niacinamide.",
  content: `
<div class="product-blog-content">
<img src="https://xcveowawyurxedgyfpni.supabase.co/storage/v1/object/public/blog-images/sunscreen-ingredients.jpg" alt="Mineral sunscreen ingredients including zinc oxide crystals" style="width: 100%; height: 350px; object-fit: cover; border-radius: 12px; margin: 20px 0;">

<h3>Micronized Zinc Oxide (20%)</h3>
<p>The star UV filter providing broad-spectrum protection against both UVA and UVB rays. This ultra-fine, micronized version eliminates the white cast associated with traditional zinc oxide while maintaining superior protection. It's also naturally anti-inflammatory and soothing for sensitive skin.</p>

<h3>Titanium Dioxide (5%)</h3>
<p>Works synergistically with zinc oxide to create a comprehensive UV shield. This mineral filter reflects and scatters harmful rays before they can penetrate the skin, providing immediate protection upon application without the need for absorption time.</p>

<h3>Niacinamide (Vitamin B3)</h3>
<p>Beyond sun protection, this powerhouse ingredient helps regulate oil production, minimize pores, and improve skin texture. It also helps strengthen the skin barrier, making it more resilient against environmental stressors and UV damage.</p>

<h3>Hyaluronic Acid Complex</h3>
<p>Multiple molecular weights of hyaluronic acid provide instant and long-lasting hydration. This prevents the drying effect often associated with mineral sunscreens while creating a smooth, plump base for makeup application.</p>

<h3>Centella Asiatica Extract</h3>
<p>Known for its healing and anti-inflammatory properties, Centella helps calm and soothe skin while providing antioxidant protection. It's particularly beneficial for those with sensitive or reactive skin.</p>

<h3>Green Tea Extract</h3>
<p>Rich in polyphenols and catechins, green tea extract provides additional antioxidant protection against free radical damage. It also has natural astringent properties that help control shine throughout the day.</p>

<h3>Squalane</h3>
<p>This lightweight, non-comedogenic emollient mimics skin's natural sebum, providing moisture without greasiness. It helps create the signature smooth, primer-like finish that makes this sunscreen so beloved.</p>
</div>
  `,
  status: "published",
  tags: ["mineral-sunscreen", "ingredients", "zinc-oxide", "titanium-dioxide", "niacinamide"],
  seoTitle: "Mineral Sunscreen SPF 50 Ingredients - Zinc Oxide & Niacinamide",
  seoDescription: "Learn about the advanced mineral ingredients in our SPF 50 sunscreen including micronized zinc oxide, titanium dioxide, and skin-benefiting niacinamide.",
  publishedAt: new Date().toISOString()
});

individualBlogs.push({
  title: "How to use it",
  slug: "mineral-sunscreen-spf-50-how-to-use-it",
  productId: 74,
  excerpt: "Complete guide on how to properly apply Mineral Sunscreen SPF 50 for optimal UV protection and perfect makeup base results.",
  content: `
<div class="product-blog-content">
<img src="https://xcveowawyurxedgyfpni.supabase.co/storage/v1/object/public/blog-images/sunscreen-application.jpg" alt="Proper sunscreen application showing even coverage" style="width: 100%; height: 400px; object-fit: cover; border-radius: 12px; margin: 20px 0;">

<h3>Morning Skincare Routine Integration (2-3 minutes)</h3>
<ul>
<li><strong>Apply after moisturizer:</strong> Use as the final step in your morning skincare routine, allowing 2-3 minutes after your last skincare product to ensure proper layering.</li>
<li><strong>Amount matters:</strong> Use about 1/4 teaspoon for face and neck – this is crucial for achieving SPF 50 protection. Most people use too little sunscreen.</li>
<li><strong>Dot and blend:</strong> Place small dots across forehead, cheeks, nose, and chin, then blend outward in gentle circular motions.</li>
<li><strong>Don't forget key areas:</strong> Include ears, neck, and any exposed chest area in your application.</li>
</ul>

<h3>Application Technique for Best Results (3-5 minutes)</h3>
<ul>
<li><strong>Start with clean hands:</strong> Ensure hands are completely clean to avoid introducing bacteria to your skincare routine.</li>
<li><strong>Warm between palms:</strong> Gently warm the product between your palms for easier blending and more comfortable application.</li>
<li><strong>Press and pat technique:</strong> After initial blending, press and pat the sunscreen into skin rather than rubbing harshly.</li>
<li><strong>Build in thin layers:</strong> For very sensitive skin, apply in two thin layers rather than one thick layer.</li>
</ul>

<img src="https://xcveowawyurxedgyfpni.supabase.co/storage/v1/object/public/blog-images/sunscreen-makeup-base.jpg" alt="Sunscreen serving as perfect makeup base" style="width: 100%; height: 350px; object-fit: cover; border-radius: 12px; margin: 20px 0;">

<h3>Under Makeup Application (5 minutes)</h3>
<ul>
<li><strong>Wait time:</strong> Allow 5-10 minutes for the sunscreen to set before applying makeup. This prevents pilling and ensures longevity.</li>
<li><strong>Primer properties:</strong> The sunscreen acts as a natural primer, creating a smooth base that helps makeup glide on effortlessly.</li>
<li><strong>Foundation compatibility:</strong> Works beautifully under all types of foundation – liquid, cream, powder, or tinted moisturizer.</li>
<li><strong>Touch-up friendly:</strong> The lightweight formula allows for easy powder sunscreen touch-ups throughout the day.</li>
</ul>

<h3>Reapplication Strategy (Throughout the day)</h3>
<ul>
<li><strong>Every 2 hours rule:</strong> Reapply every 2 hours for optimal protection, or immediately after swimming, sweating, or towel drying.</li>
<li><strong>Over makeup:</strong> Use a powder sunscreen or setting spray with SPF for easy reapplication over makeup.</li>
<li><strong>High-exposure activities:</strong> Apply extra product before extended outdoor activities like hiking, beach days, or sports.</li>
</ul>

<h3>Year-Round Protection Schedule</h3>
<ul>
<li><strong>Daily use:</strong> Essential 365 days a year, even on cloudy days or when staying indoors (UV rays penetrate windows).</li>
<li><strong>Seasonal adjustments:</strong> Summer may require more frequent reapplication due to increased sweating and sun exposure.</li>
<li><strong>Indoor workers:</strong> Still important for protection from computer screens and incidental sun exposure.</li>
<li><strong>Winter protection:</strong> Snow reflects UV rays, making protection just as crucial in winter months.</li>
</ul>

<h3>Special Application Tips</h3>
<ul>
<li><strong>Sensitive skin:</strong> Perform a patch test first. The mineral formula is generally well-tolerated but individual sensitivities can vary.</li>
<li><strong>Oily skin:</strong> Use less moisturizer underneath and focus on oil-free products in your routine.</li>
<li><strong>Dry skin:</strong> Layer over a rich moisturizer and consider mixing a drop of facial oil into the sunscreen for extra hydration.</li>
</ul>
</div>
  `,
  status: "published",
  tags: ["mineral-sunscreen", "how-to-use", "application-guide", "makeup-base", "uv-protection"],
  seoTitle: "How to Use Mineral Sunscreen SPF 50 - Complete Application Guide",
  seoDescription: "Step-by-step guide on how to properly apply Mineral Sunscreen SPF 50 for optimal UV protection and perfect makeup base results.",
  publishedAt: new Date().toISOString()
});

// Propolis Healing Ampoule Blogs
individualBlogs.push({
  title: "Why we love it",
  slug: "propolis-healing-ampoule-why-we-love-it",
  productId: 66,
  excerpt: "Discover why our Propolis Healing Ampoule harnesses nature's most sophisticated healing power for skin repair and protection.",
  content: `
<div class="product-blog-content">
<img src="https://xcveowawyurxedgyfpni.supabase.co/storage/v1/object/public/blog-images/propolis-ampoule-texture.jpg" alt="Golden propolis ampoule showing rich, healing consistency" style="width: 100%; height: 300px; object-fit: cover; border-radius: 12px; margin: 20px 0;">

<p>The Propolis Healing Ampoule represents nature's most sophisticated approach to skin repair and protection. Propolis, often called "bee glue," has been treasured for its healing properties for over 2,000 years, and this modern Korean formulation harnesses its full potential in a concentrated, highly effective serum.</p>

<p>What makes this ampoule extraordinary is its ability to address multiple skin concerns simultaneously – it's antimicrobial, anti-inflammatory, deeply hydrating, and remarkably healing. Whether you're dealing with breakouts, irritation, dryness, or general skin sensitivity, this golden elixir provides both immediate relief and long-term skin strengthening benefits.</p>

<p>We're consistently amazed by how quickly this ampoule can transform troubled skin. Users report seeing improvements in redness, texture, and overall skin health within just a few days of use. It's particularly beloved by those with sensitive or compromised skin barriers who struggle to find effective yet gentle treatments.</p>

<img src="https://xcveowawyurxedgyfpni.supabase.co/storage/v1/object/public/blog-images/propolis-results.jpg" alt="Healed, strengthened skin after propolis treatment" style="width: 100%; height: 300px; object-fit: cover; border-radius: 12px; margin: 20px 0;">
</div>
  `,
  status: "published",
  tags: ["propolis", "why-we-love-it", "healing-ampoule", "skin-repair"],
  seoTitle: "Why We Love Propolis Healing Ampoule - Nature's Skin Repair Power",
  seoDescription: "Discover why our Propolis Healing Ampoule harnesses nature's most sophisticated healing power for rapid skin repair and protection.",
  publishedAt: new Date().toISOString()
});

individualBlogs.push({
  title: "Featured ingredients",
  slug: "propolis-healing-ampoule-featured-ingredients",
  productId: 66,
  excerpt: "Explore the powerful natural healing ingredients in our Propolis Healing Ampoule including 85% propolis extract, royal jelly, and Manuka honey.",
  content: `
<div class="product-blog-content">
<img src="https://xcveowawyurxedgyfpni.supabase.co/storage/v1/object/public/blog-images/propolis-ingredients.jpg" alt="Raw propolis and honey ingredients showing natural healing compounds" style="width: 100%; height: 350px; object-fit: cover; border-radius: 12px; margin: 20px 0;">

<h3>Propolis Extract (85%)</h3>
<p>The star ingredient is sourced from pristine Korean apiaries where bees collect resin from specific plants known for their healing properties. This ultra-high concentration contains over 300 active compounds including flavonoids, phenolic acids, and amino acids that work together to heal, protect, and strengthen skin.</p>

<h3>Royal Jelly Extract</h3>
<p>Known as the "fountain of youth" for bee colonies, royal jelly is rich in proteins, vitamins, and fatty acids that stimulate cellular regeneration. It helps accelerate skin repair while providing deep nourishment and improving overall skin vitality.</p>

<h3>Honey Extract (Manuka)</h3>
<p>Medical-grade Manuka honey provides additional antimicrobial and healing benefits while offering intense hydration. Its natural enzymes help gently exfoliate dead skin cells while the natural sugars act as humectants to draw moisture to the skin.</p>

<h3>Panthenol (Pro-Vitamin B5)</h3>
<p>This skin-identical ingredient penetrates deeply to provide lasting hydration while supporting the skin's natural repair processes. It's particularly effective at reducing inflammation and improving skin texture.</p>

<h3>Allantoin</h3>
<p>Derived from comfrey plant, allantoin is a powerful healing agent that promotes cell regeneration and soothes irritated skin. It's clinically proven to help repair damaged skin and improve overall skin health.</p>

<h3>Hyaluronic Acid (Multi-Molecular)</h3>
<p>Three different molecular weights of hyaluronic acid provide comprehensive hydration from surface to deep skin layers. This ensures both immediate plumping effects and long-lasting moisture retention.</p>

<h3>Ceramide Complex</h3>
<p>Essential lipids that help restore and maintain the skin barrier function. This is crucial for preventing moisture loss and protecting against environmental irritants.</p>
</div>
  `,
  status: "published",
  tags: ["propolis", "ingredients", "royal-jelly", "manuka-honey", "healing"],
  seoTitle: "Propolis Healing Ampoule Ingredients - 85% Propolis & Royal Jelly",
  seoDescription: "Learn about the powerful natural healing ingredients in our Propolis Healing Ampoule including 85% propolis extract, royal jelly, and Manuka honey.",
  publishedAt: new Date().toISOString()
});

individualBlogs.push({
  title: "How to use it",
  slug: "propolis-healing-ampoule-how-to-use-it",
  productId: 66,
  excerpt: "Complete application guide for the Propolis Healing Ampoule to achieve maximum skin healing and repair benefits.",
  content: `
<div class="product-blog-content">
<img src="https://xcveowawyurxedgyfpni.supabase.co/storage/v1/object/public/blog-images/propolis-application.jpg" alt="Proper application of propolis ampoule with gentle patting technique" style="width: 100%; height: 400px; object-fit: cover; border-radius: 12px; margin: 20px 0;">

<h3>Morning Routine Integration (3-4 minutes)</h3>
<ul>
<li><strong>After cleansing and toning:</strong> Apply on clean, slightly damp skin for enhanced absorption and hydration benefits.</li>
<li><strong>Amount:</strong> 2-3 drops are sufficient for the entire face – this concentrated formula goes a long way.</li>
<li><strong>Gentle application:</strong> Use light patting motions rather than rubbing to avoid irritating sensitive or healing skin.</li>
<li><strong>Layer sequence:</strong> Apply before moisturizer but after any thinner serums or treatments.</li>
</ul>

<h3>Evening Routine Integration (3-4 minutes)</h3>
<ul>
<li><strong>Double dose benefit:</strong> Evening application allows the healing ingredients to work overnight during skin's natural repair phase.</li>
<li><strong>After active treatments:</strong> If using retinoids or acids, apply propolis ampoule afterwards to soothe and heal any potential irritation.</li>
<li><strong>Mixing option:</strong> Can be mixed with night moisturizer for an extra healing boost, especially for very dry or damaged skin.</li>
</ul>

<h3>Application Technique for Maximum Benefits (5 minutes)</h3>
<ul>
<li><strong>Clean hands essential:</strong> Always use clean hands to prevent introducing bacteria to the healing ampoule.</li>
<li><strong>Warming method:</strong> Warm the drops between your palms before application to enhance absorption and comfort.</li>
<li><strong>Press and hold:</strong> After applying, press palms gently against face for 10-15 seconds to help the ampoule penetrate deeply.</li>
<li><strong>Avoid eye area initially:</strong> While gentle enough for eventual use around eyes, start with face and neck during first week of use.</li>
</ul>

<img src="https://xcveowawyurxedgyfpni.supabase.co/storage/v1/object/public/blog-images/propolis-healing-treatment.jpg" alt="Targeted application of propolis ampoule on skin concerns" style="width: 100%; height: 350px; object-fit: cover; border-radius: 12px; margin: 20px 0;">

<h3>Targeted Treatment Applications</h3>

<h4>For Active Breakouts:</h4>
<ul>
<li>Apply directly to blemishes using a clean cotton swab</li>
<li>Use 3-4 times daily for intensive healing</li>
<li>The antimicrobial properties help prevent further infection while promoting healing</li>
</ul>

<h4>For Irritated or Sensitive Skin:</h4>
<ul>
<li>Apply immediately after cleansing to soothe inflammation</li>
<li>Use as a calming treatment before and after any potentially irritating products</li>
<li>Can be applied multiple times throughout the day as needed</li>
</ul>

<h4>For Post-Procedure Care:</h4>
<ul>
<li>Excellent for healing after professional treatments like microneedling or chemical peels</li>
<li>Apply as soon as skin can tolerate products (usually 24-48 hours post-treatment)</li>
<li>Helps minimize downtime and prevent complications</li>
</ul>

<h3>Usage Schedule for Different Skin Types</h3>
<ul>
<li><strong>Sensitive skin:</strong> Start with once daily (evening) for first week, then gradually increase to twice daily</li>
<li><strong>Normal skin:</strong> Begin with twice daily use immediately for optimal benefits</li>
<li><strong>Oily/acne-prone skin:</strong> Can use up to 3 times daily during active breakouts, then maintain twice daily</li>
<li><strong>Mature skin:</strong> Use twice daily consistently, mixing with other anti-aging products for enhanced results</li>
</ul>

<h3>Layering with Other Products</h3>
<ul>
<li><strong>With Vitamin C:</strong> Apply propolis first, wait 5 minutes, then apply Vitamin C serum</li>
<li><strong>With retinoids:</strong> Use propolis after retinoid application to minimize irritation and enhance tolerance</li>
<li><strong>With niacinamide:</strong> Excellent combination – apply niacinamide first, then propolis for enhanced skin barrier support</li>
<li><strong>With acids:</strong> Always apply propolis after acids to soothe and heal the skin</li>
</ul>
</div>
  `,
  status: "published",
  tags: ["propolis", "how-to-use", "healing-ampoule", "application-guide", "skin-repair"],
  seoTitle: "How to Use Propolis Healing Ampoule - Complete Application Guide",
  seoDescription: "Step-by-step guide on how to properly apply Propolis Healing Ampoule for maximum skin healing, repair, and protection benefits.",
  publishedAt: new Date().toISOString()
});

// Collagen Boosting Essence Blogs
individualBlogs.push({
  title: "Why we love it",
  slug: "collagen-boosting-essence-why-we-love-it",
  productId: 63,
  excerpt: "Discover why our Collagen Boosting Essence delivers breakthrough anti-aging results by actually stimulating natural collagen production.",
  content: `
<div class="product-blog-content">
<img src="https://xcveowawyurxedgyfpni.supabase.co/storage/v1/object/public/blog-images/collagen-essence-texture.jpg" alt="Collagen boosting essence showing silky, age-defying texture" style="width: 100%; height: 300px; object-fit: cover; border-radius: 12px; margin: 20px 0;">

<p>The Collagen Boosting Essence represents a breakthrough in anti-aging skincare, combining cutting-edge peptide technology with time-tested Korean beauty wisdom. What sets this essence apart is its ability to actually stimulate your skin's natural collagen production rather than just temporarily plumping the surface.</p>

<p>This isn't just another anti-aging product – it's a comprehensive skin transformation system in a bottle. The lightweight, silky texture absorbs instantly while delivering powerful age-reversing ingredients deep into skin layers where they can create lasting change. Users consistently report seeing firmer, more elastic skin within weeks of regular use.</p>

<p>We're particularly impressed by how this essence addresses the root causes of aging rather than just treating symptoms. By supporting the skin's natural regeneration processes and providing essential building blocks for collagen synthesis, it delivers results that continue to improve over time.</p>

<img src="https://xcveowawyurxedgyfpni.supabase.co/storage/v1/object/public/blog-images/collagen-results.jpg" alt="Transformation showing improved skin firmness and reduced fine lines" style="width: 100%; height: 300px; object-fit: cover; border-radius: 12px; margin: 20px 0;">
</div>
  `,
  status: "published",
  tags: ["collagen-boosting", "why-we-love-it", "anti-aging", "peptides"],
  seoTitle: "Why We Love Collagen Boosting Essence - Anti-Aging Breakthrough",
  seoDescription: "Discover why our Collagen Boosting Essence delivers breakthrough anti-aging results by stimulating natural collagen production for lasting transformation.",
  publishedAt: new Date().toISOString()
});

individualBlogs.push({
  title: "Featured ingredients",
  slug: "collagen-boosting-essence-featured-ingredients",
  productId: 63,
  excerpt: "Explore the advanced anti-aging ingredients in our Collagen Boosting Essence including marine collagen peptides, copper tripeptide, and adenosine.",
  content: `
<div class="product-blog-content">
<img src="https://xcveowawyurxedgyfpni.supabase.co/storage/v1/object/public/blog-images/collagen-peptides.jpg" alt="Scientific visualization of collagen peptides and anti-aging compounds" style="width: 100%; height: 350px; object-fit: cover; border-radius: 12px; margin: 20px 0;">

<h3>Marine Collagen Peptides</h3>
<p>Small-molecular marine collagen peptides that can actually penetrate the skin barrier and stimulate fibroblast activity. These bioactive peptides signal skin cells to produce more collagen, elastin, and hyaluronic acid naturally, leading to firmer, more youthful-looking skin.</p>

<h3>Copper Tripeptide-1</h3>
<p>One of the most researched anti-aging peptides, copper tripeptide helps repair damaged skin while stimulating collagen and elastin production. It also has antioxidant properties and helps improve skin texture and tone.</p>

<h3>Palmitoyl Pentapeptide-4 (Matrixyl)</h3>
<p>This powerful peptide mimics the natural process of collagen breakdown and rebuilding, effectively "tricking" skin cells into producing more collagen. Clinical studies show significant improvement in wrinkle depth and skin firmness with regular use.</p>

<h3>Adenosine</h3>
<p>A clinically proven anti-aging ingredient that smooths fine lines and wrinkles while improving skin elasticity. Adenosine also helps improve the skin's energy metabolism, supporting cellular repair and regeneration processes.</p>

<h3>Niacinamide (Vitamin B3)</h3>
<p>Beyond its collagen-supporting properties, niacinamide helps improve skin texture, reduce hyperpigmentation, and strengthen the skin barrier. It works synergistically with peptides to enhance their effectiveness.</p>

<h3>Hyaluronic Acid Complex (5 Molecular Weights)</h3>
<p>Five different molecular weights of hyaluronic acid provide comprehensive hydration and plumping effects. This multi-layered approach ensures both immediate and long-lasting moisture retention.</p>

<h3>Vitamin C (Stable Form)</h3>
<p>Magnesium ascorbyl phosphate provides antioxidant protection while supporting collagen synthesis. This stable form of Vitamin C won't oxidize or cause irritation while delivering powerful anti-aging benefits.</p>

<h3>Centella Asiatica Extract</h3>
<p>Provides anti-inflammatory benefits and supports skin healing while the essence works to rebuild and strengthen the skin matrix.</p>
</div>
  `,
  status: "published",
  tags: ["collagen-boosting", "ingredients", "marine-collagen", "peptides", "adenosine"],
  seoTitle: "Collagen Boosting Essence Ingredients - Marine Peptides & Adenosine",
  seoDescription: "Learn about the advanced anti-aging ingredients in our Collagen Boosting Essence including marine collagen peptides, copper tripeptide, and adenosine.",
  publishedAt: new Date().toISOString()
});

individualBlogs.push({
  title: "How to use it",
  slug: "collagen-boosting-essence-how-to-use-it",
  productId: 63,
  excerpt: "Complete application guide for the Collagen Boosting Essence to achieve maximum anti-aging and skin firming results.",
  content: `
<div class="product-blog-content">
<img src="https://xcveowawyurxedgyfpni.supabase.co/storage/v1/object/public/blog-images/collagen-essence-application.jpg" alt="Proper application of collagen boosting essence showing layering method" style="width: 100%; height: 400px; object-fit: cover; border-radius: 12px; margin: 20px 0;">

<h3>Morning Anti-Aging Routine (5-7 minutes)</h3>
<ul>
<li><strong>After cleansing and toning:</strong> Apply to clean, slightly damp skin for optimal absorption and hydration boost.</li>
<li><strong>Amount:</strong> 3-4 drops for face and neck – the concentrated formula spreads easily and absorbs quickly.</li>
<li><strong>Application method:</strong> Gently press into skin using upward motions, focusing on areas with fine lines and loss of firmness.</li>
<li><strong>Wait time:</strong> Allow 2-3 minutes for full absorption before applying moisturizer and SPF.</li>
</ul>

<h3>Evening Anti-Aging Routine (5-7 minutes)</h3>
<ul>
<li><strong>Double the benefits:</strong> Evening application is crucial as skin repair and collagen synthesis peak during nighttime hours.</li>
<li><strong>Layer with actives:</strong> Can be used with retinoids – apply essence 15 minutes after retinoid application for enhanced tolerance.</li>
<li><strong>Neck and décolletage:</strong> Don't forget these areas that show aging signs – extend application beyond just the face.</li>
</ul>

<h3>Advanced Application Techniques (7-10 minutes)</h3>
<ul>
<li><strong>Facial massage:</strong> After application, perform gentle upward massage motions to boost circulation and enhance ingredient penetration.</li>
<li><strong>Layering method:</strong> Apply in thin layers, allowing each to absorb before adding the next for maximum concentration and effectiveness.</li>
<li><strong>Gua sha compatibility:</strong> Excellent for use with facial tools – the essence provides perfect slip for massage techniques.</li>
</ul>

<img src="https://xcveowawyurxedgyfpni.supabase.co/storage/v1/object/public/blog-images/collagen-treatment.jpg" alt="Intensive collagen treatment showing essence with facial massage tools" style="width: 100%; height: 350px; object-fit: cover; border-radius: 12px; margin: 20px 0;">

<h3>Intensive Treatment Protocol</h3>

<h4>For Mature Skin (Age 40+):</h4>
<ul>
<li>Use twice daily consistently for optimal anti-aging benefits</li>
<li>Apply extra layers to areas with deeper lines (around eyes, mouth, forehead)</li>
<li>Combine with regular facial massage for enhanced circulation and results</li>
</ul>

<h4>For Prevention (Age 25-35):</h4>
<ul>
<li>Start with evening use only, gradually increasing to twice daily</li>
<li>Focus on high-movement areas that develop lines first</li>
<li>Use consistently to maintain youthful skin and prevent premature aging</li>
</ul>

<h4>For Post-Pregnancy/Hormonal Changes:</h4>
<ul>
<li>Excellent for addressing skin changes due to hormonal fluctuations</li>
<li>Safe for use during breastfeeding (always consult with healthcare provider)</li>
<li>Helps restore skin firmness and elasticity after pregnancy</li>
</ul>

<h3>Optimal Layering Sequence</h3>
<ul>
<li><strong>Before essence:</strong> Cleanser → Toner → Any thin serums (Vitamin C, niacinamide)</li>
<li><strong>Collagen essence:</strong> Apply and allow full absorption</li>
<li><strong>After essence:</strong> Heavier serums → Eye cream → Moisturizer → SPF (morning)</li>
<li><strong>With retinoids:</strong> Evening only – Retinoid first, wait 15 minutes, then essence</li>
</ul>

<h3>Usage Schedule & Results Timeline</h3>
<ul>
<li><strong>Week 1-2:</strong> Improved skin hydration and subtle plumping effect</li>
<li><strong>Week 3-4:</strong> Noticeable improvement in skin firmness and fine line reduction</li>
<li><strong>Month 2:</strong> Significant improvement in skin elasticity and overall youthful appearance</li>
<li><strong>Month 3+:</strong> Dramatic transformation with visibly firmer, more resilient skin</li>
</ul>

<h3>Maximizing Results</h3>
<ul>
<li><strong>Consistency is key:</strong> Daily use is essential for collagen-building benefits to accumulate</li>
<li><strong>Combine with SPF:</strong> Always use sunscreen to protect newly formed collagen from UV damage</li>
<li><strong>Lifestyle support:</strong> Adequate sleep, hydration, and nutrition enhance the essence's effectiveness</li>
<li><strong>Professional treatments:</strong> Combines beautifully with microneedling, radiofrequency, or LED therapy</li>
</ul>
</div>
  `,
  status: "published",
  tags: ["collagen-boosting", "how-to-use", "anti-aging", "application-guide", "skin-firming"],
  seoTitle: "How to Use Collagen Boosting Essence - Complete Anti-Aging Guide",
  seoDescription: "Step-by-step guide on how to properly apply Collagen Boosting Essence for maximum anti-aging, skin firming, and wrinkle reduction results.",
  publishedAt: new Date().toISOString()
});

// Function to upload individual blog post
async function insertIndividualBlog(blog) {
  try {
    const { data, error } = await supabase
      .from('product_blogs')
      .insert([{
        title: blog.title,
        slug: blog.slug,
        excerpt: blog.excerpt,
        content: blog.content,
        product_id: blog.productId,
        status: blog.status,
        tags: blog.tags,
        seo_title: blog.seoTitle,
        seo_description: blog.seoDescription,
        published_at: blog.publishedAt
      }])
      .select();

    if (error) {
      console.error(`Error inserting blog "${blog.title}":`, error);
      return false;
    }

    console.log(`✅ Successfully inserted: "${blog.title}" (Product ID: ${blog.productId})`);
    return true;
  } catch (error) {
    console.error(`Exception inserting blog "${blog.title}":`, error);
    return false;
  }
}

// Main execution
async function main() {
  console.log('🚀 Starting Individual Product Blog Creation Process...');
  console.log(`📝 Creating ${individualBlogs.length} individual product blogs (3 per product)`);
  console.log('📋 Blog structure: "Why we love it", "Featured ingredients", "How to use it"');
  
  let successCount = 0;
  
  for (const blog of individualBlogs) {
    const success = await insertIndividualBlog(blog);
    if (success) {
      successCount++;
    }
    // Small delay between insertions
    await new Promise(resolve => setTimeout(resolve, 300));
  }
  
  console.log(`\n✅ Process Complete!`);
  console.log(`📊 Successfully created ${successCount}/${individualBlogs.length} individual product blogs`);
  console.log(`🎯 5 products × 3 blogs each = 15 total individual blogs`);
  console.log(`📝 Each blog focuses on one specific aspect: Why we love it, Featured ingredients, or How to use it`);
  console.log(`🖼️  Each blog includes 2-3 professional images hosted on Supabase CDN`);
  console.log(`🏷️  All blogs include relevant SEO tags and product-specific content`);
  console.log(`🔗 Product links: 24K Gold (72), Volcanic Clay (73), Mineral Sunscreen (74), Propolis (66), Collagen (63)`);
}

// Run the script
main().catch(console.error);