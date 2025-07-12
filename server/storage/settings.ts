import { eq } from 'drizzle-orm';
import { db } from '../db';
import { 
  membershipSettings, 
  rewardPointsSettings, 
  referralSettings, 
  systemSettings,
  type MembershipSettings,
  type RewardPointsSettings,
  type ReferralSettings,
  type SystemSettings,
  type InsertMembershipSettings,
  type InsertRewardPointsSettings,
  type InsertReferralSettings,
  type InsertSystemSettings
} from '../../shared/schema';

export interface ISettingsStorage {
  // Membership Settings
  getMembershipSettings(): Promise<MembershipSettings | null>;
  updateMembershipSettings(settings: InsertMembershipSettings): Promise<MembershipSettings>;
  
  // Reward Points Settings
  getRewardPointsSettings(): Promise<RewardPointsSettings | null>;
  createRewardPointsSettings(settings: InsertRewardPointsSettings): Promise<RewardPointsSettings>;
  
  // Referral Settings
  getReferralSettings(): Promise<ReferralSettings | null>;
  updateReferralSettings(settings: Partial<InsertReferralSettings>): Promise<ReferralSettings>;
  
  // System Settings
  getSystemSettings(): Promise<SystemSettings | null>;
  updateSystemSettings(settings: Partial<InsertSystemSettings>): Promise<SystemSettings>;
}

export class DatabaseSettingsStorage implements ISettingsStorage {
  // Membership Settings
  async getMembershipSettings(): Promise<MembershipSettings | null> {
    const [settings] = await db.select().from(membershipSettings).limit(1);
    return settings || null;
  }

  async updateMembershipSettings(settingsData: InsertMembershipSettings): Promise<MembershipSettings> {
    // Check if settings exist
    const existing = await this.getMembershipSettings();
    
    if (existing) {
      // Update existing settings
      const [updated] = await db
        .update(membershipSettings)
        .set(settingsData)
        .where(eq(membershipSettings.id, existing.id))
        .returning();
      return updated;
    } else {
      // Create new settings
      const [created] = await db
        .insert(membershipSettings)
        .values(settingsData)
        .returning();
      return created;
    }
  }

  // Reward Points Settings
  async getRewardPointsSettings(): Promise<RewardPointsSettings | null> {
    const [settings] = await db.select().from(rewardPointsSettings).limit(1);
    return settings || null;
  }

  async createRewardPointsSettings(settingsData: InsertRewardPointsSettings): Promise<RewardPointsSettings> {
    const [settings] = await db
      .insert(rewardPointsSettings)
      .values(settingsData)
      .returning();
    return settings;
  }

  // Referral Settings
  async getReferralSettings(): Promise<ReferralSettings | null> {
    const [settings] = await db.select().from(referralSettings).limit(1);
    return settings || null;
  }

  async updateReferralSettings(settingsData: Partial<InsertReferralSettings>): Promise<ReferralSettings> {
    // Check if settings exist
    const existing = await this.getReferralSettings();
    
    if (existing) {
      // Update existing settings
      const [updated] = await db
        .update(referralSettings)
        .set(settingsData)
        .where(eq(referralSettings.id, existing.id))
        .returning();
      return updated;
    } else {
      // Create new settings if none exist
      const [created] = await db
        .insert(referralSettings)
        .values(settingsData as InsertReferralSettings)
        .returning();
      return created;
    }
  }

  // System Settings
  async getSystemSettings(): Promise<SystemSettings | null> {
    const [settings] = await db.select().from(systemSettings).limit(1);
    return settings || null;
  }

  async updateSystemSettings(settingsData: Partial<InsertSystemSettings>): Promise<SystemSettings> {
    // Check if settings exist
    const existing = await this.getSystemSettings();
    
    if (existing) {
      // Update existing settings
      const [updated] = await db
        .update(systemSettings)
        .set(settingsData)
        .where(eq(systemSettings.id, existing.id))
        .returning();
      return updated;
    } else {
      // Create new settings if none exist
      const [created] = await db
        .insert(systemSettings)
        .values(settingsData as InsertSystemSettings)
        .returning();
      return created;
    }
  }
}

export const settingsStorage = new DatabaseSettingsStorage();