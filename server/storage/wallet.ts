import { db } from '../db';
import { walletPassTemplates, walletPassInstances, membershipLevels, type WalletPassTemplate, type WalletPassInstance } from '../../shared/schema';
import { eq, and } from 'drizzle-orm';
import { 
  WalletPassModel, 
  WalletPassCustomerModel, 
  CreateWalletPassRequestBody, 
  UpdateWalletPassRequestBody,
  CreateCustomerPassRequestBody,
  UpdateCustomerPassRequestBody,
  IWalletStorage 
} from '../../types/wallet';
import { randomBytes } from 'crypto';

export class DatabaseWalletStorage implements IWalletStorage {
  // Wallet Pass Templates
  async getWalletPasses(): Promise<WalletPassModel[]> {
    const passes = await db
      .select({
        id: walletPassTemplates.id,
        passType: walletPassTemplates.passType,
        membershipLevelId: walletPassTemplates.membershipLevelId,
        membershipLevelName: membershipLevels.name,
        passHeader: walletPassTemplates.passHeader,
        cardColor: walletPassTemplates.cardColor,
        regularTextColor: walletPassTemplates.regularTextColor,
        secondaryTextColor: walletPassTemplates.secondaryTextColor,
        logoUrl: walletPassTemplates.logoUrl,
        bannerUrl: walletPassTemplates.bannerUrl,
        isActive: walletPassTemplates.isActive,
        activateForGiftCards: walletPassTemplates.activateForGiftCards,
        createdAt: walletPassTemplates.createdAt,
        updatedAt: walletPassTemplates.updatedAt,
      })
      .from(walletPassTemplates)
      .leftJoin(membershipLevels, eq(walletPassTemplates.membershipLevelId, membershipLevels.id));
    
    return passes.map(pass => ({
      id: pass.id,
      passType: pass.passType as 'gift_card' | 'loyalty_card' | 'coupon' | 'store_card',
      membershipLevelId: pass.membershipLevelId ?? undefined,
      membershipLevelName: pass.membershipLevelName ?? undefined,
      passHeader: pass.passHeader,
      cardColor: pass.cardColor,
      regularTextColor: pass.regularTextColor,
      secondaryTextColor: pass.secondaryTextColor,
      logoUrl: pass.logoUrl ?? undefined,
      bannerUrl: pass.bannerUrl ?? undefined,
      isActive: pass.isActive,
      activateForGiftCards: pass.activateForGiftCards,
      createdAt: pass.createdAt?.toISOString() || '',
      updatedAt: pass.updatedAt?.toISOString() || '',
    }));
  }

  async getWalletPass(id: number): Promise<WalletPassModel | null> {
    const result = await db
      .select({
        id: walletPassTemplates.id,
        passType: walletPassTemplates.passType,
        membershipLevelId: walletPassTemplates.membershipLevelId,
        membershipLevelName: membershipLevels.name,
        passHeader: walletPassTemplates.passHeader,
        cardColor: walletPassTemplates.cardColor,
        regularTextColor: walletPassTemplates.regularTextColor,
        secondaryTextColor: walletPassTemplates.secondaryTextColor,
        logoUrl: walletPassTemplates.logoUrl,
        bannerUrl: walletPassTemplates.bannerUrl,
        isActive: walletPassTemplates.isActive,
        activateForGiftCards: walletPassTemplates.activateForGiftCards,
        createdAt: walletPassTemplates.createdAt,
        updatedAt: walletPassTemplates.updatedAt,
      })
      .from(walletPassTemplates)
      .leftJoin(membershipLevels, eq(walletPassTemplates.membershipLevelId, membershipLevels.id))
      .where(eq(walletPassTemplates.id, id))
      .limit(1);
    
    if (!result[0]) return null;
    
    const pass = result[0];
    return {
      id: pass.id,
      passType: pass.passType as 'gift_card' | 'loyalty_card' | 'coupon' | 'store_card',
      membershipLevelId: pass.membershipLevelId ?? undefined,
      membershipLevelName: pass.membershipLevelName ?? undefined,
      passHeader: pass.passHeader,
      cardColor: pass.cardColor,
      regularTextColor: pass.regularTextColor,
      secondaryTextColor: pass.secondaryTextColor,
      logoUrl: pass.logoUrl ?? undefined,
      bannerUrl: pass.bannerUrl ?? undefined,
      isActive: pass.isActive,
      activateForGiftCards: pass.activateForGiftCards,
      createdAt: pass.createdAt?.toISOString() || '',
      updatedAt: pass.updatedAt?.toISOString() || '',
    };
  }

  async createWalletPass(data: CreateWalletPassRequestBody): Promise<WalletPassModel> {
    const [walletPass] = await db
      .insert(walletPassTemplates)
      .values({
        passType: data.passType,
        membershipLevelId: data.membershipLevelId || null,
        passHeader: data.passHeader,
        cardColor: data.cardColor,
        regularTextColor: data.regularTextColor,
        secondaryTextColor: data.secondaryTextColor,
        logoUrl: data.logoUrl || null,
        bannerUrl: data.bannerUrl || null,
        isActive: data.isActive ?? true,
        activateForGiftCards: data.activateForGiftCards ?? false,
        updatedAt: new Date(),
      })
      .returning();

    return this.mapWalletPassToModel(walletPass);
  }

  async updateWalletPass(id: number, data: UpdateWalletPassRequestBody): Promise<WalletPassModel | null> {
    const updateData: Partial<WalletPassTemplate> = {
      updatedAt: new Date(),
    };

    if (data.passType !== undefined) updateData.passType = data.passType;
    if (data.membershipLevelId !== undefined) updateData.membershipLevelId = data.membershipLevelId || null;
    if (data.passHeader !== undefined) updateData.passHeader = data.passHeader;
    if (data.cardColor !== undefined) updateData.cardColor = data.cardColor;
    if (data.regularTextColor !== undefined) updateData.regularTextColor = data.regularTextColor;
    if (data.secondaryTextColor !== undefined) updateData.secondaryTextColor = data.secondaryTextColor;
    if (data.logoUrl !== undefined) updateData.logoUrl = data.logoUrl || null;
    if (data.bannerUrl !== undefined) updateData.bannerUrl = data.bannerUrl || null;
    if (data.isActive !== undefined) updateData.isActive = data.isActive;
    if (data.activateForGiftCards !== undefined) updateData.activateForGiftCards = data.activateForGiftCards;

    const [updated] = await db
      .update(walletPassTemplates)
      .set(updateData)
      .where(eq(walletPassTemplates.id, id))
      .returning();

    return updated ? this.mapWalletPassToModel(updated) : null;
  }

  async deleteWalletPass(id: number): Promise<boolean> {
    const result = await db
      .delete(walletPassTemplates)
      .where(eq(walletPassTemplates.id, id))
      .returning();
    
    return result.length > 0;
  }

  // Customer Passes
  async getCustomerPasses(customerId?: string): Promise<WalletPassCustomerModel[]> {
    let query = db.select().from(walletPassInstances);
    
    if (customerId) {
      query = query.where(eq(walletPassInstances.customerId, customerId));
    }

    const passes = await query;
    return passes.map(this.mapCustomerPassToModel);
  }

  async getCustomerPass(id: number): Promise<WalletPassCustomerModel | null> {
    const result = await db
      .select()
      .from(walletPassInstances)
      .where(eq(walletPassInstances.id, id))
      .limit(1);
    
    return result[0] ? this.mapCustomerPassToModel(result[0]) : null;
  }

  async createCustomerPass(data: CreateCustomerPassRequestBody): Promise<WalletPassCustomerModel> {
    const serialNumber = this.generateSerialNumber();
    const authenticationToken = this.generateAuthToken();

    const [customerPass] = await db
      .insert(walletPassInstances)
      .values({
        customerId: data.customerId,
        templateId: data.passId,
        serialNumber,
        authenticationToken,
        passData: data.passData || {},
        updatedAt: new Date(),
      })
      .returning();

    return this.mapCustomerPassToModel(customerPass);
  }

  async updateCustomerPass(id: number, data: UpdateCustomerPassRequestBody): Promise<WalletPassCustomerModel | null> {
    const updateData: Partial<WalletPassInstance> = {
      updatedAt: new Date(),
    };

    if (data.passData !== undefined) updateData.passData = data.passData;
    if (data.isActive !== undefined) updateData.isActive = data.isActive;

    const [updated] = await db
      .update(walletPassInstances)
      .set(updateData)
      .where(eq(walletPassInstances.id, id))
      .returning();

    return updated ? this.mapCustomerPassToModel(updated) : null;
  }

  async deleteCustomerPass(id: number): Promise<boolean> {
    const result = await db
      .delete(walletPassInstances)
      .where(eq(walletPassInstances.id, id))
      .returning();
    
    return result.length > 0;
  }

  // Utility methods
  async getActiveWalletPasses(): Promise<WalletPassModel[]> {
    const passes = await db
      .select()
      .from(walletPassTemplates)
      .where(eq(walletPassTemplates.isActive, true));
    
    return passes.map(this.mapWalletPassToModel);
  }

  async getCustomerPassesByPassId(passId: number): Promise<WalletPassCustomerModel[]> {
    const passes = await db
      .select()
      .from(walletPassInstances)
      .where(eq(walletPassInstances.templateId, passId));
    
    return passes.map(this.mapCustomerPassToModel);
  }

  // Helper methods
  private mapWalletPassToModel(pass: WalletPassTemplate): WalletPassModel {
    return {
      id: pass.id,
      passType: pass.passType as 'gift_card' | 'loyalty_card' | 'coupon' | 'store_card',
      membershipLevelId: pass.membershipLevelId || undefined,
      passHeader: pass.passHeader,
      cardColor: pass.cardColor,
      regularTextColor: pass.regularTextColor,
      secondaryTextColor: pass.secondaryTextColor,
      logoUrl: pass.logoUrl || undefined,
      bannerUrl: pass.bannerUrl || undefined,
      isActive: pass.isActive,
      activateForGiftCards: pass.activateForGiftCards,
      createdAt: pass.createdAt?.toISOString() || new Date().toISOString(),
      updatedAt: pass.updatedAt?.toISOString() || new Date().toISOString(),
    };
  }

  private mapCustomerPassToModel(pass: WalletPassInstance): WalletPassCustomerModel {
    return {
      id: pass.id,
      customerId: pass.customerId,
      passId: pass.templateId,
      serialNumber: pass.serialNumber,
      authenticationToken: pass.authenticationToken,
      passData: (pass.passData as Record<string, unknown>) || {},
      isActive: pass.isActive,
      createdAt: pass.createdAt?.toISOString() || new Date().toISOString(),
      updatedAt: pass.updatedAt?.toISOString() || new Date().toISOString(),
    };
  }

  private generateSerialNumber(): string {
    return `WP-${Date.now()}-${randomBytes(4).toString('hex').toUpperCase()}`;
  }

  private generateAuthToken(): string {
    return randomBytes(32).toString('hex');
  }
}

// Memory storage implementation for testing
export class MemoryWalletStorage implements IWalletStorage {
  private walletPasses: Map<number, WalletPassModel> = new Map();
  private customerPasses: Map<number, WalletPassCustomerModel> = new Map();
  private nextId = 1;
  private nextCustomerPassId = 1;

  async getWalletPasses(): Promise<WalletPassModel[]> {
    return Array.from(this.walletPasses.values());
  }

  async getWalletPass(id: number): Promise<WalletPassModel | null> {
    return this.walletPasses.get(id) || null;
  }

  async createWalletPass(data: CreateWalletPassRequestBody): Promise<WalletPassModel> {
    const walletPass: WalletPassModel = {
      id: this.nextId++,
      passType: data.passType,
      membershipLevelId: data.membershipLevelId,
      passHeader: data.passHeader,
      cardColor: data.cardColor,
      regularTextColor: data.regularTextColor,
      secondaryTextColor: data.secondaryTextColor,
      logoUrl: data.logoUrl,
      bannerUrl: data.bannerUrl,
      isActive: data.isActive ?? true,
      activateForGiftCards: data.activateForGiftCards ?? false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.walletPasses.set(walletPass.id, walletPass);
    return walletPass;
  }

  async updateWalletPass(id: number, data: UpdateWalletPassRequestBody): Promise<WalletPassModel | null> {
    const existing = this.walletPasses.get(id);
    if (!existing) return null;

    const updated: WalletPassModel = {
      ...existing,
      ...data,
      id,
      updatedAt: new Date().toISOString(),
    };

    this.walletPasses.set(id, updated);
    return updated;
  }

  async deleteWalletPass(id: number): Promise<boolean> {
    return this.walletPasses.delete(id);
  }

  async getCustomerPasses(customerId?: string): Promise<WalletPassCustomerModel[]> {
    const passes = Array.from(this.customerPasses.values());
    return customerId ? passes.filter(p => p.customerId === customerId) : passes;
  }

  async getCustomerPass(id: number): Promise<WalletPassCustomerModel | null> {
    return this.customerPasses.get(id) || null;
  }

  async createCustomerPass(data: CreateCustomerPassRequestBody): Promise<WalletPassCustomerModel> {
    const customerPass: WalletPassCustomerModel = {
      id: this.nextCustomerPassId++,
      customerId: data.customerId,
      passId: data.passId,
      serialNumber: `WP-${Date.now()}-${Math.random().toString(36).substr(2, 8).toUpperCase()}`,
      authenticationToken: randomBytes(32).toString('hex'),
      passData: data.passData || {},
      isActive: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.customerPasses.set(customerPass.id, customerPass);
    return customerPass;
  }

  async updateCustomerPass(id: number, data: UpdateCustomerPassRequestBody): Promise<WalletPassCustomerModel | null> {
    const existing = this.customerPasses.get(id);
    if (!existing) return null;

    const updated: WalletPassCustomerModel = {
      ...existing,
      ...data,
      id,
      updatedAt: new Date().toISOString(),
    };

    this.customerPasses.set(id, updated);
    return updated;
  }

  async deleteCustomerPass(id: number): Promise<boolean> {
    return this.customerPasses.delete(id);
  }

  async getActiveWalletPasses(): Promise<WalletPassModel[]> {
    return Array.from(this.walletPasses.values()).filter(p => p.isActive);
  }

  async getCustomerPassesByPassId(passId: number): Promise<WalletPassCustomerModel[]> {
    return Array.from(this.customerPasses.values()).filter(p => p.passId === passId);
  }
}

// Export storage instance
export const walletStorage = new DatabaseWalletStorage();