import { db } from "../db";
import { products, inventoryChanges, orders } from "../../shared/schema";
import { eq, and } from "drizzle-orm";
import type { InsertInventoryChange } from "../../shared/schema";

export interface InventoryUpdate {
  productId: number;
  quantity: number;
  orderId?: number;
  adminUserId?: string;
  notes?: string;
}

export interface InventorySnapshot {
  stockAvailable: number;
  stockReserved: number;
  stockSold: number;
}

export class InventoryService {
  /**
   * Reserve inventory when order is placed (pending status)
   * Decreases stock_available, increases stock_reserved
   */
  static async reserveInventory(updates: InventoryUpdate[]): Promise<void> {
    for (const update of updates) {
      await this.processInventoryChange(
        update.productId,
        update.quantity,
        "reserve",
        "order_placed",
        update.orderId,
        update.adminUserId,
        update.notes
      );
    }
  }

  /**
   * Release reserved inventory when order is cancelled
   * Decreases stock_reserved, increases stock_available
   */
  static async releaseReservedInventory(updates: InventoryUpdate[]): Promise<void> {
    for (const update of updates) {
      await this.processInventoryChange(
        update.productId,
        update.quantity,
        "release",
        "order_cancelled",
        update.orderId,
        update.adminUserId,
        update.notes
      );
    }
  }

  /**
   * Finalize inventory when order is fulfilled
   * Decreases stock_reserved, increases stock_sold
   */
  static async finalizeInventory(updates: InventoryUpdate[]): Promise<void> {
    for (const update of updates) {
      await this.processInventoryChange(
        update.productId,
        update.quantity,
        "finalize",
        "order_fulfilled",
        update.orderId,
        update.adminUserId,
        update.notes
      );
    }
  }

  /**
   * Admin manual inventory adjustment
   */
  static async adjustInventory(
    productId: number,
    stockAvailable: number,
    stockReserved: number,
    stockSold: number,
    adminUserId: string,
    notes?: string
  ): Promise<void> {
    // Get current inventory
    const product = await db
      .select()
      .from(products)
      .where(eq(products.id, productId))
      .limit(1);

    if (!product.length) {
      throw new Error(`Product with ID ${productId} not found`);
    }

    const before = {
      stockAvailable: product[0].stockAvailable,
      stockReserved: product[0].stockReserved,
      stockSold: product[0].stockSold,
    };

    const after = {
      stockAvailable,
      stockReserved,
      stockSold,
    };

    // Calculate total quantity changed (sum of all changes)
    const quantityChanged = Math.abs(
      (after.stockAvailable - before.stockAvailable) +
      (after.stockReserved - before.stockReserved) +
      (after.stockSold - before.stockSold)
    );

    // Update product inventory
    await db
      .update(products)
      .set({
        stockAvailable: after.stockAvailable,
        stockReserved: after.stockReserved,
        stockSold: after.stockSold,
      })
      .where(eq(products.id, productId));

    // Log the change
    await this.logInventoryChange({
      productId,
      changeType: "adjustment",
      reason: "admin_adjustment",
      stockAvailableBefore: before.stockAvailable,
      stockReservedBefore: before.stockReserved,
      stockSoldBefore: before.stockSold,
      stockAvailableAfter: after.stockAvailable,
      stockReservedAfter: after.stockReserved,
      stockSoldAfter: after.stockSold,
      quantityChanged,
      adminUserId,
      notes,
    });
  }

  /**
   * Get inventory history for a product
   */
  static async getInventoryHistory(productId: number, limit = 50): Promise<any[]> {
    return await db
      .select()
      .from(inventoryChanges)
      .where(eq(inventoryChanges.productId, productId))
      .orderBy(inventoryChanges.createdAt)
      .limit(limit);
  }

  /**
   * Get total inventory across all products
   */
  static async getInventorySummary(): Promise<{
    totalAvailable: number;
    totalReserved: number;
    totalSold: number;
  }> {
    const result = await db
      .select({
        totalAvailable: products.stockAvailable,
        totalReserved: products.stockReserved,
        totalSold: products.stockSold,
      })
      .from(products);

    return result.reduce(
      (sum: any, item: any) => ({
        totalAvailable: sum.totalAvailable + (item.totalAvailable || 0),
        totalReserved: sum.totalReserved + (item.totalReserved || 0),
        totalSold: sum.totalSold + (item.totalSold || 0),
      }),
      { totalAvailable: 0, totalReserved: 0, totalSold: 0 }
    );
  }

  /**
   * Core inventory change processing
   */
  private static async processInventoryChange(
    productId: number,
    quantity: number,
    changeType: "reserve" | "release" | "finalize",
    reason: string,
    orderId?: number,
    adminUserId?: string,
    notes?: string
  ): Promise<void> {
    // Get current inventory
    const product = await db
      .select()
      .from(products)
      .where(eq(products.id, productId))
      .limit(1);

    if (!product.length) {
      throw new Error(`Product with ID ${productId} not found`);
    }

    if (!product[0].trackQuantity) {
      console.log(`Skipping inventory change for product ${productId} - quantity tracking disabled`);
      return;
    }

    const before = {
      stockAvailable: product[0].stockAvailable,
      stockReserved: product[0].stockReserved,
      stockSold: product[0].stockSold,
    };

    let after = { ...before };

    // Apply inventory changes based on type
    switch (changeType) {
      case "reserve":
        // Order placed: move from available to reserved
        if (before.stockAvailable < quantity) {
          throw new Error(
            `Insufficient inventory for product ${productId}. Available: ${before.stockAvailable}, Required: ${quantity}`
          );
        }
        after.stockAvailable = before.stockAvailable - quantity;
        after.stockReserved = before.stockReserved + quantity;
        break;

      case "release":
        // Order cancelled: move from reserved back to available
        if (before.stockReserved < quantity) {
          throw new Error(
            `Insufficient reserved inventory for product ${productId}. Reserved: ${before.stockReserved}, Release: ${quantity}`
          );
        }
        after.stockReserved = before.stockReserved - quantity;
        after.stockAvailable = before.stockAvailable + quantity;
        break;

      case "finalize":
        // Order fulfilled: move from reserved to sold
        if (before.stockReserved < quantity) {
          throw new Error(
            `Insufficient reserved inventory for product ${productId}. Reserved: ${before.stockReserved}, Finalize: ${quantity}`
          );
        }
        after.stockReserved = before.stockReserved - quantity;
        after.stockSold = before.stockSold + quantity;
        break;
    }

    // Update product inventory
    await db
      .update(products)
      .set({
        stockAvailable: after.stockAvailable,
        stockReserved: after.stockReserved,
        stockSold: after.stockSold,
      })
      .where(eq(products.id, productId));

    // Log the change
    await this.logInventoryChange({
      productId,
      orderId,
      changeType,
      reason,
      stockAvailableBefore: before.stockAvailable,
      stockReservedBefore: before.stockReserved,
      stockSoldBefore: before.stockSold,
      stockAvailableAfter: after.stockAvailable,
      stockReservedAfter: after.stockReserved,
      stockSoldAfter: after.stockSold,
      quantityChanged: quantity,
      adminUserId,
      notes,
    });

    console.log(
      `Inventory ${changeType} for product ${productId}: ${quantity} units. ` +
      `Available: ${before.stockAvailable} → ${after.stockAvailable}, ` +
      `Reserved: ${before.stockReserved} → ${after.stockReserved}, ` +
      `Sold: ${before.stockSold} → ${after.stockSold}`
    );
  }

  /**
   * Log inventory change to audit table
   */
  private static async logInventoryChange(change: InsertInventoryChange): Promise<void> {
    await db.insert(inventoryChanges).values(change);
  }
}

export default InventoryService;