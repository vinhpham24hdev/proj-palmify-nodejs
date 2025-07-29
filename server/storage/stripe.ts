import { 
  stripeSettings, 
  StripeSettings, 
  InsertStripeSettings 
} from "@shared/schema";
import { db } from "../db";
import { eq } from "drizzle-orm";
import { StripeStorageInterface, StripeSettingsModel, UpdateStripeSettingsRequestBody } from "../../types/stripe";

// Stripe Storage Interface with TypeScript enhancement
export interface IStripeStorage extends StripeStorageInterface {
  getStripeSettings(): Promise<StripeSettingsModel | undefined>;
  updateStripeSettings(settingsData: Partial<UpdateStripeSettingsRequestBody>): Promise<StripeSettingsModel | undefined>;
}

// Stripe Storage Implementation
export class StripeStorage implements IStripeStorage {
  async getStripeSettings(): Promise<StripeSettingsModel | undefined> {
    const [settings] = await db.select().from(stripeSettings).limit(1);
    return settings as unknown as StripeSettingsModel | undefined;
  }

  async updateStripeSettings(settingsData: Partial<UpdateStripeSettingsRequestBody>): Promise<StripeSettingsModel | undefined> {
    const settings = await this.getStripeSettings();
    if (settings) {
      const [updated] = await db
        .update(stripeSettings)
        .set({ ...settingsData, updatedAt: new Date() })
        .where(eq(stripeSettings.id, settings.id))
        .returning();
      return updated as unknown as StripeSettingsModel;
    } else {
      // Create new settings record if none exists
      const [newSettings] = await db.insert(stripeSettings).values(settingsData as InsertStripeSettings).returning();
      return newSettings as unknown as StripeSettingsModel;
    }
  }
}

// Export singleton instance
export const stripeStorage = new StripeStorage();