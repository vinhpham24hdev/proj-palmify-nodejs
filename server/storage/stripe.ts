import { 
  stripeSettings, 
  StripeSettings, 
  InsertStripeSettings 
} from "@shared/schema";
import { db } from "../db";
import { eq } from "drizzle-orm";

// Stripe Storage Interface
export interface IStripeStorage {
  getStripeSettings(): Promise<StripeSettings | undefined>;
  updateStripeSettings(settingsData: Partial<InsertStripeSettings>): Promise<StripeSettings | undefined>;
}

// Stripe Storage Implementation
export class StripeStorage implements IStripeStorage {
  async getStripeSettings(): Promise<StripeSettings | undefined> {
    const [settings] = await db.select().from(stripeSettings).limit(1);
    return settings || undefined;
  }

  async updateStripeSettings(settingsData: Partial<InsertStripeSettings>): Promise<StripeSettings | undefined> {
    const settings = await this.getStripeSettings();
    if (settings) {
      const [updated] = await db
        .update(stripeSettings)
        .set({ ...settingsData, updatedAt: new Date() })
        .where(eq(stripeSettings.id, settings.id))
        .returning();
      return updated;
    } else {
      // Create new settings record if none exists
      const [newSettings] = await db.insert(stripeSettings).values(settingsData as InsertStripeSettings).returning();
      return newSettings;
    }
  }
}

// Export singleton instance
export const stripeStorage = new StripeStorage();