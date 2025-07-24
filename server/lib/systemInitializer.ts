import { db } from "../db";
import { 
  profiles, 
  categories, 
  paymentMethods,
  membershipLevels,
  rewardPointsSettings,
  referralSettings,
  systemSettings
} from "@shared/schema";
import { supabaseAdmin } from '../supabase';
import { eq } from "drizzle-orm";

/**
 * Comprehensive system initialization for fresh deployments
 * Ensures all essential data is present for a functional e-commerce system
 */

export async function initializeSystemDefaults(): Promise<void> {
  console.log('🚀 Starting system initialization...');
  
  try {
    // 1. Initialize Admin Account (already implemented)
    await initializeAdminAccount();
    
    // 2. Initialize Default Categories
    await initializeDefaultCategories();
    
    // 3. Initialize Payment Methods
    await initializePaymentMethods();
    
    // 4. Initialize Shipping Methods (Skip - table may not exist)
    // await initializeShippingMethods();
    
    // 5. Initialize Membership Levels
    await initializeMembershipLevels();
    
    // 6. Initialize Reward Points Settings
    await initializeRewardPointsSettings();
    
    // 7. Initialize Referral Settings
    await initializeReferralSettings();
    
    // 8. Initialize System Settings
    await initializeSystemSettings();
    
    console.log('✅ System initialization completed successfully');
    
  } catch (error) {
    console.error('❌ System initialization failed:', (error as Error).message);
    throw error;
  }
}

async function initializeAdminAccount(): Promise<void> {
  const { initializeDefaultAdmin } = await import("./initializeAdmin");
  await initializeDefaultAdmin();
}

async function initializeDefaultCategories(): Promise<void> {
  console.log('📁 Initializing default categories...');
  
  const existingCategories = await db.select().from(categories).limit(1);
  if (existingCategories.length > 0) {
    console.log('   Categories already exist - skipping');
    return;
  }
  
  const defaultCategories = [
    {
      name: 'Skincare',
      description: 'Skincare products and treatments',
      slug: 'skincare',
      isActive: true,
      sortOrder: 1
    },
    {
      name: 'Makeup',
      description: 'Cosmetics and beauty products',
      slug: 'makeup',
      isActive: true,
      sortOrder: 2
    },
    {
      name: 'Hair Care',
      description: 'Hair care and styling products',
      slug: 'hair-care',
      isActive: true,
      sortOrder: 3
    },
    {
      name: 'Bath & Body',
      description: 'Body care and bath products',
      slug: 'bath-body',
      isActive: true,
      sortOrder: 4
    }
  ];
  
  await db.insert(categories).values(defaultCategories);
  console.log(`   Created ${defaultCategories.length} default categories`);
}

async function initializePaymentMethods(): Promise<void> {
  console.log('💳 Initializing payment methods...');
  
  const existingMethods = await db.select().from(paymentMethods).limit(1);
  if (existingMethods.length > 0) {
    console.log('   Payment methods already exist - skipping');
    return;
  }
  
  const defaultPaymentMethods = [
    {
      name: 'Cash',
      description: 'Cash payment on delivery',
      type: 'manual' as const,
      isEnabled: true,
      sortOrder: 1,
      configuration: {}
    },
    {
      name: 'Pay at Local Store',
      description: 'Pay when picking up at local store',
      type: 'manual' as const,
      isEnabled: true,
      sortOrder: 2,
      configuration: {}
    },
    {
      name: 'Stripe',
      description: 'Credit/Debit Card via Stripe',
      type: 'integration' as const,
      isEnabled: false, // Disabled until configured
      sortOrder: 3,
      configuration: {
        provider: 'stripe',
        testMode: true
      }
    }
  ];
  
  await db.insert(paymentMethods).values(defaultPaymentMethods);
  console.log(`   Created ${defaultPaymentMethods.length} payment methods`);
}

// Shipping methods initialization skipped - table not found in current schema
// async function initializeShippingMethods(): Promise<void> {
//   console.log('🚚 Shipping methods table not found in schema');
// }

async function initializeMembershipLevels(): Promise<void> {
  console.log('🏆 Initializing membership levels...');
  
  const existingLevels = await db.select().from(membershipLevels).limit(1);
  if (existingLevels.length > 0) {
    console.log('   Membership levels already exist - skipping');
    return;
  }
  
  const defaultMembershipLevels = [
    {
      name: 'Silver',
      description: 'Entry level membership with basic benefits',
      minimumSpent: 0,
      discountPercentage: 0,
      pointsMultiplier: 1.0,
      benefits: ['Standard support', 'Regular promotions'],
      isActive: true,
      sortOrder: 1
    },
    {
      name: 'Gold',
      description: 'Premium membership with enhanced benefits',
      minimumSpent: 500,
      discountPercentage: 5,
      pointsMultiplier: 1.5,
      benefits: ['Priority support', 'Exclusive promotions', '5% discount'],
      isActive: true,
      sortOrder: 2
    },
    {
      name: 'Black',
      description: 'Elite membership with maximum benefits',
      minimumSpent: 1000,
      discountPercentage: 10,
      pointsMultiplier: 2.0,
      benefits: ['VIP support', 'Early access', '10% discount', '2x points'],
      isActive: true,
      sortOrder: 3
    }
  ];
  
  await db.insert(membershipLevels).values(defaultMembershipLevels);
  console.log(`   Created ${defaultMembershipLevels.length} membership levels`);
}

async function initializeRewardPointsSettings(): Promise<void> {
  console.log('🎁 Initializing reward points settings...');
  
  const existingSettings = await db.select().from(rewardPointsSettings).limit(1);
  if (existingSettings.length > 0) {
    console.log('   Reward points settings already exist - skipping');
    return;
  }
  
  const defaultRewardSettings = {
    pointsPerDollar: 1,
    redemptionRate: 100, // 100 points = $1
    minimumRedemption: 100,
    pointsExpiryDays: 365,
    isEnabled: true,
    description: 'Earn 1 point per $1 spent. Redeem 100 points for $1 off.'
  };
  
  await db.insert(rewardPointsSettings).values(defaultRewardSettings);
  console.log('   Created default reward points settings');
}

async function initializeReferralSettings(): Promise<void> {
  console.log('👥 Initializing referral settings...');
  
  const existingSettings = await db.select().from(referralSettings).limit(1);
  if (existingSettings.length > 0) {
    console.log('   Referral settings already exist - skipping');
    return;
  }
  
  const defaultReferralSettings = {
    referrerReward: 50, // $50 for referrer
    refereeReward: 25,  // $25 for referee
    minimumPurchase: 100, // Minimum $100 purchase to qualify
    isEnabled: true,
    codePrefix: 'REF',
    codeLength: 8,
    description: 'Refer friends and both get rewards!'
  };
  
  await db.insert(referralSettings).values(defaultReferralSettings);
  console.log('   Created default referral settings');
}

async function initializeSystemSettings(): Promise<void> {
  console.log('⚙️ Initializing system settings...');
  
  const existingSettings = await db.select().from(systemSettings).limit(1);
  if (existingSettings.length > 0) {
    console.log('   System settings already exist - skipping');
    return;
  }
  
  const defaultSystemSettings = {
    businessName: 'K-Beauty Shop',
    businessEmail: 'admin@k-beauty-shop.com',
    businessPhone: '+1 (555) 123-4567',
    businessAddress: '123 Beauty Street, Beauty City, BC 12345',
    taxRate: 8.5,
    currency: 'USD',
    timezone: 'America/New_York',
    enableNotifications: true,
    enableInventoryAlerts: true,
    lowStockThreshold: 10,
    enableGuestCheckout: true,
    enableEmailReceipts: true,
    maxLoginAttempts: 5,
    sessionTimeout: 30
  };
  
  await db.insert(systemSettings).values(defaultSystemSettings);
  console.log('   Created default system settings');
}

/**
 * Check if system needs initialization
 */
export async function needsInitialization(): Promise<boolean> {
  try {
    // Check if basic data exists
    const [adminCount, categoryCount, paymentCount] = await Promise.all([
      db.select().from(profiles).where(eq(profiles.role, 'admin')).limit(1),
      db.select().from(categories).limit(1),
      db.select().from(paymentMethods).limit(1)
    ]);
    
    return adminCount.length === 0 || categoryCount.length === 0 || paymentCount.length === 0;
  } catch (error) {
    console.log('Unable to check initialization status:', (error as Error).message);
    return true; // Assume initialization needed if check fails
  }
}

/**
 * Get initialization status report
 */
export async function getInitializationStatus(): Promise<{
  needed: boolean;
  components: Array<{ name: string; status: 'missing' | 'present' | 'error' }>;
}> {
  const components = [
    { name: 'Admin Accounts', table: profiles, condition: eq(profiles.role, 'admin') },
    { name: 'Categories', table: categories },
    { name: 'Payment Methods', table: paymentMethods },
    // { name: 'Shipping Methods', table: shippingMethods }, // Table not found in schema
    { name: 'Membership Levels', table: membershipLevels },
    { name: 'Reward Points Settings', table: rewardPointsSettings },
    { name: 'Referral Settings', table: referralSettings },
    { name: 'System Settings', table: systemSettings }
  ];
  
  const status = await Promise.all(
    components.map(async (component) => {
      try {
        const query = component.condition 
          ? db.select().from(component.table).where(component.condition).limit(1)
          : db.select().from(component.table).limit(1);
        
        const result = await query;
        return {
          name: component.name,
          status: result.length > 0 ? 'present' : 'missing' as const
        };
      } catch (error) {
        return {
          name: component.name,
          status: 'error' as const
        };
      }
    })
  );
  
  const needed = status.some(s => s.status === 'missing' || s.status === 'error');
  
  return { needed, components: status };
}