/**
 * Script to generate membership numbers for existing customer memberships
 * Generates readable and memorable membership numbers with format: LEVEL-YEAR-SEQUENCE
 * Examples: VIP-2025-001, GOLD-2025-002, SILVER-2025-003
 */

import { db } from '../server/db.js';
import { customerMemberships, membershipLevels } from '../shared/schema.js';
import { eq, isNull, asc } from 'drizzle-orm';

async function generateMembershipNumbers() {
  console.log('🎯 Starting membership number generation...');

  try {
    // Get all customer memberships without membership numbers
    const membershipsWithoutNumbers = await db
      .select({
        id: customerMemberships.id,
        customerId: customerMemberships.customerId,
        membershipLevelId: customerMemberships.membershipLevelId,
        createdAt: customerMemberships.createdAt,
        levelName: membershipLevels.name
      })
      .from(customerMemberships)
      .innerJoin(membershipLevels, eq(customerMemberships.membershipLevelId, membershipLevels.id))
      .where(isNull(customerMemberships.membershipNumber))
      .orderBy(asc(customerMemberships.createdAt));

    console.log(`📊 Found ${membershipsWithoutNumbers.length} memberships without numbers`);

    if (membershipsWithoutNumbers.length === 0) {
      console.log('✅ All memberships already have numbers');
      return;
    }

    // Generate membership numbers by level
    const levelCounters = {};
    const currentYear = new Date().getFullYear();

    for (const membership of membershipsWithoutNumbers) {
      const levelPrefix = membership.levelName.toUpperCase().replace(/\s+/g, '');
      
      // Initialize counter for this level if needed
      if (!levelCounters[levelPrefix]) {
        levelCounters[levelPrefix] = 1;
      }

      // Generate membership number: LEVEL-YEAR-SEQUENCE
      const sequence = levelCounters[levelPrefix].toString().padStart(3, '0');
      const membershipNumber = `${levelPrefix}-${currentYear}-${sequence}`;

      // Update the membership with the generated number
      await db
        .update(customerMemberships)
        .set({ membershipNumber })
        .where(eq(customerMemberships.id, membership.id));

      console.log(`📝 Generated membership number: ${membershipNumber} for customer ${membership.customerId}`);
      
      levelCounters[levelPrefix]++;
    }

    console.log('✅ Membership number generation completed successfully');
    console.log('📊 Summary by level:');
    Object.entries(levelCounters).forEach(([level, count]) => {
      console.log(`   ${level}: ${count - 1} numbers generated`);
    });

  } catch (error) {
    console.error('❌ Error generating membership numbers:', error);
    throw error;
  }
}

// Helper function to generate membership number for a specific membership
export function generateMembershipNumber(levelName, sequence = null) {
  const currentYear = new Date().getFullYear();
  const levelPrefix = levelName.toUpperCase().replace(/\s+/g, '');
  
  if (sequence) {
    const sequenceStr = sequence.toString().padStart(3, '0');
    return `${levelPrefix}-${currentYear}-${sequenceStr}`;
  }
  
  // Generate random sequence for new memberships
  const randomSequence = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
  return `${levelPrefix}-${currentYear}-${randomSequence}`;
}

// Run the script if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  generateMembershipNumbers()
    .then(() => {
      console.log('🎉 Script completed successfully');
      process.exit(0);
    })
    .catch((error) => {
      console.error('💥 Script failed:', error);
      process.exit(1);
    });
}