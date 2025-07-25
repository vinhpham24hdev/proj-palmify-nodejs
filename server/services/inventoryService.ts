import { db } from "../db";
import { products, inventoryChanges, orders } from "../../shared/schema";
import { eq, and } from "drizzle-orm";
import type { InsertInventoryChange } from "../../shared/schema";
import type { PgTransaction } from "drizzle-orm/pg-core";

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
  static async reserveInventory(updates: InventoryUpdate[], tx?: PgTransaction<any, any, any>): Promise<void> {
    for (const update of updates) {
      await this.processInventoryChange(
        update.productId,
        update.quantity,
        "reserve",
        "order_placed",
        update.orderId,
        update.adminUserId,
        update.notes,
        tx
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
    notes?: string,
    tx?: PgTransaction<any, any, any>
  ): Promise<void> {
    const dbInstance = tx || db;
    
    // Get current inventory
    const product = await dbInstance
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
          // Check if product allows overselling (continue selling when out of stock)
          if (!product[0].continueSelling) {
            throw new Error(
              `Insufficient inventory for product ${productId}. Available: ${before.stockAvailable}, Required: ${quantity}. Continue selling is disabled.`
            );
          }
          // Allow overselling by going into negative available stock
          console.log(`Warning: Product ${productId} overselling. Available: ${before.stockAvailable}, Required: ${quantity}. Continue selling enabled.`);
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

    // Update product inventory using transaction
    await dbInstance
      .update(products)
      .set({
        stockAvailable: after.stockAvailable,
        stockReserved: after.stockReserved,
        stockSold: after.stockSold,
      })
      .where(eq(products.id, productId));

    // Log the change using transaction
    // Note: orderId may be null during transaction if order hasn't been committed yet
    await this.logInventoryChange({
      productId,
      orderId: tx ? null : orderId, // Set orderId to null when in transaction to avoid FK constraint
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
    }, tx);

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
  private static async logInventoryChange(change: InsertInventoryChange, tx?: PgTransaction<any, any, any>): Promise<void> {
    const dbInstance = tx || db;
    await dbInstance.insert(inventoryChanges).values(change);
  }

  /**
   * Get current inventory for a product
   */
  private static async getProductInventory(productId: number, tx?: PgTransaction<any, any, any>): Promise<InventorySnapshot | null> {
    const dbInstance = tx || db;
    const product = await dbInstance
      .select({
        stockAvailable: products.stockAvailable,
        stockReserved: products.stockReserved,
        stockSold: products.stockSold,
      })
      .from(products)
      .where(eq(products.id, productId))
      .limit(1);

    if (!product.length) {
      return null;
    }

    return {
      stockAvailable: product[0].stockAvailable,
      stockReserved: product[0].stockReserved,
      stockSold: product[0].stockSold,
    };
  }

  /**
   * Decrease available stock and increase reserved stock
   * Used for integration payments (Stripe) during initial payment processing
   */
  static async decreaseAvailableIncreaseReserved(updates: InventoryUpdate[], tx?: PgTransaction<any, any, any>): Promise<void> {
    const dbInstance = tx || db;
    
    for (const update of updates) {
      try {
        // Get current inventory
        const currentInventory = await this.getProductInventory(update.productId, tx);
        if (!currentInventory) {
          console.warn(`Product ${update.productId} not found during available/reserved adjustment`);
          continue;
        }

        // Get product details to check continueSelling setting
        const product = await dbInstance
          .select()
          .from(products)
          .where(eq(products.id, update.productId))
          .limit(1);
        
        if (!product.length) {
          throw new Error(`Product with ID ${update.productId} not found`);
        }
        
        // Check if we have enough available stock or allow overselling
        if (currentInventory.stockAvailable < update.quantity) {
          if (!product[0].continueSelling) {
            throw new Error(`Insufficient stock available for product ${update.productId}. Required: ${update.quantity}, Available: ${currentInventory.stockAvailable}. Continue selling is disabled.`);
          }
          console.log(`Warning: Product ${update.productId} overselling. Available: ${currentInventory.stockAvailable}, Required: ${update.quantity}. Continue selling enabled.`);
        }

        // Calculate new values
        const newStockAvailable = currentInventory.stockAvailable - update.quantity;
        const newStockReserved = currentInventory.stockReserved + update.quantity;

        // Update the database using transaction
        await dbInstance.update(products)
          .set({
            stockAvailable: newStockAvailable,
            stockReserved: newStockReserved
          })
          .where(eq(products.id, update.productId));

        // Log the inventory change using transaction
        await this.logInventoryChange({
          productId: update.productId,
          changeType: 'integration_payment_init',
          quantityChanged: update.quantity,
          stockAvailableBefore: currentInventory.stockAvailable,
          stockReservedBefore: currentInventory.stockReserved,
          stockSoldBefore: currentInventory.stockSold,
          stockAvailableAfter: newStockAvailable,
          stockReservedAfter: newStockReserved,
          stockSoldAfter: currentInventory.stockSold,
          reason: newStockAvailable < 0 ? 'Integration payment initiated - overselling allowed' : 'Integration payment initiated',
          notes: update.notes,
          orderId: tx ? null : update.orderId // Set to null in transaction to avoid FK constraint
        }, tx);

        console.log(`Integration payment init: Decreased available/increased reserved ${update.quantity} units for product ${update.productId} (Available: ${currentInventory.stockAvailable} → ${newStockAvailable}, Reserved: ${currentInventory.stockReserved} → ${newStockReserved})`);
      } catch (error) {
        console.error(`Error adjusting available/reserved stock for product ${update.productId}:`, error);
        throw error;
      }
    }
  }

  /**
   * Move reserved stock to sold stock
   * Used when Stripe webhook confirms payment success
   */
  static async moveReservedToSold(updates: InventoryUpdate[], tx?: PgTransaction<any, any, any>): Promise<void> {
    const dbInstance = tx || db;
    
    for (const update of updates) {
      try {
        // Get current inventory using transaction or db instance
        const currentInventory = await this.getProductInventory(update.productId, tx);
        if (!currentInventory) {
          console.warn(`Product ${update.productId} not found during reserved to sold transfer`);
          continue;
        }

        // Check if we have enough reserved stock
        if (currentInventory.stockReserved < update.quantity) {
          console.warn(`Insufficient reserved stock for product ${update.productId}. Required: ${update.quantity}, Reserved: ${currentInventory.stockReserved}`);
          continue;
        }

        // Calculate new values - move from reserved to sold
        const newStockReserved = currentInventory.stockReserved - update.quantity;
        const newStockSold = currentInventory.stockSold + update.quantity;

        // Update the database using transaction or db instance
        await dbInstance.update(products)
          .set({
            stockReserved: newStockReserved,
            stockSold: newStockSold
          })
          .where(eq(products.id, update.productId));

        // Log the inventory change using transaction or db instance
        await this.logInventoryChange({
          productId: update.productId,
          changeType: 'payment_success',
          quantityChanged: update.quantity,
          stockAvailableBefore: currentInventory.stockAvailable,
          stockReservedBefore: currentInventory.stockReserved,
          stockSoldBefore: currentInventory.stockSold,
          stockAvailableAfter: currentInventory.stockAvailable,
          stockReservedAfter: newStockReserved,
          stockSoldAfter: newStockSold,
          reason: 'Payment confirmed via webhook',
          notes: update.notes,
          orderId: tx ? null : update.orderId
        }, tx);

        console.log(`Payment success: Moved reserved to sold ${update.quantity} units for product ${update.productId} (Reserved: ${currentInventory.stockReserved} → ${newStockReserved}, Sold: ${currentInventory.stockSold} → ${newStockSold})`);
      } catch (error) {
        console.error(`Error moving reserved to sold for product ${update.productId}:`, error);
        throw error;
      }
    }
  }

  /**
   * Move reserved stock back to available stock
   * Used when payment fails or times out
   */
  static async moveReservedToAvailable(updates: InventoryUpdate[], tx?: PgTransaction<any, any, any>): Promise<void> {
    const dbInstance = tx || db;
    
    for (const update of updates) {
      try {
        // Get current inventory using transaction or db instance
        const currentInventory = await this.getProductInventory(update.productId, tx);
        if (!currentInventory) {
          console.warn(`Product ${update.productId} not found during reserved to available recovery`);
          continue;
        }

        // Calculate new values - move from reserved back to available
        const quantityToRestore = Math.min(update.quantity, currentInventory.stockReserved);
        const newStockReserved = currentInventory.stockReserved - quantityToRestore;
        const newStockAvailable = currentInventory.stockAvailable + quantityToRestore;

        // Update the database using transaction or db instance
        await dbInstance.update(products)
          .set({
            stockAvailable: newStockAvailable,
            stockReserved: newStockReserved
          })
          .where(eq(products.id, update.productId));

        // Log the inventory change using transaction or db instance
        await this.logInventoryChange({
          productId: update.productId,
          changeType: 'payment_failed',
          quantityChanged: quantityToRestore,
          stockAvailableBefore: currentInventory.stockAvailable,
          stockReservedBefore: currentInventory.stockReserved,
          stockSoldBefore: currentInventory.stockSold,
          stockAvailableAfter: newStockAvailable,
          stockReservedAfter: newStockReserved,
          stockSoldAfter: currentInventory.stockSold,
          reason: 'Payment failed or timed out',
          notes: update.notes,
          orderId: tx ? null : update.orderId
        }, tx);

        console.log(`Payment failed: Moved reserved to available ${quantityToRestore} units for product ${update.productId} (Reserved: ${currentInventory.stockReserved} → ${newStockReserved}, Available: ${currentInventory.stockAvailable} → ${newStockAvailable})`);
      } catch (error) {
        console.error(`Error moving reserved to available for product ${update.productId}:`, error);
        throw error;
      }
    }
  }
}

export default InventoryService;