import { db } from '../db';
import { products, inventoryChanges } from '@shared/schema';
import { eq } from 'drizzle-orm';
import type { InsertInventoryChange } from '@shared/schema';

export interface InventoryUpdate {
  productId: number;
  quantity: number;
  orderId?: number;
  adminUserId?: string;
  notes?: string;
}

/**
 * Inventory Service - Manages product stock levels and tracks changes
 */
class InventoryService {
  /**
   * Get product inventory details
   */
  static async getProductInventory(productId: number): Promise<{
    stockAvailable: number;
    stockReserved: number;
    stockSold: number;
    trackQuantity: boolean;
  } | null> {
    const product = await db
      .select({
        stockAvailable: products.stockAvailable,
        stockReserved: products.stockReserved,
        stockSold: products.stockSold,
        trackQuantity: products.trackQuantity,
      })
      .from(products)
      .where(eq(products.id, productId))
      .limit(1);

    return product.length > 0 ? product[0] : null;
  }

  /**
   * Log inventory change to audit table
   */
  private static async logInventoryChange(change: InsertInventoryChange): Promise<void> {
    await db.insert(inventoryChanges).values(change);
  }

  /**
   * Move available stock to reserved stock
   * Used for integration payments during order creation
   */
  static async moveAvailableToReserved(updates: InventoryUpdate[]): Promise<void> {
    for (const update of updates) {
      try {
        const currentInventory = await this.getProductInventory(update.productId);
        if (!currentInventory) {
          console.warn(`Product ${update.productId} not found during available to reserved transfer`);
          continue;
        }

        if (!currentInventory.trackQuantity) {
          console.log(`Skipping inventory change for product ${update.productId} - quantity tracking disabled`);
          continue;
        }

        if (currentInventory.stockAvailable < update.quantity) {
          throw new Error(`Insufficient available stock for product ${update.productId}`);
        }

        const newStockAvailable = currentInventory.stockAvailable - update.quantity;
        const newStockReserved = currentInventory.stockReserved + update.quantity;

        await db.update(products)
          .set({
            stockAvailable: newStockAvailable,
            stockReserved: newStockReserved,
          })
          .where(eq(products.id, update.productId));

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
          reason: 'Integration payment initiated',
          notes: update.notes,
          orderId: update.orderId
        });

        console.log(`Integration payment init: Moved available to reserved ${update.quantity} units for product ${update.productId}`);
      } catch (error) {
        console.error(`Error moving available to reserved for product ${update.productId}:`, error);
        throw error;
      }
    }
  }

  /**
   * Decrease available stock and increase reserved stock (backward compatibility)
   */
  static async decreaseAvailableIncreaseReserved(updates: InventoryUpdate[]): Promise<void> {
    return await this.moveAvailableToReserved(updates);
  }

  /**
   * Move reserved stock to sold stock
   */
  static async moveReservedToSold(updates: InventoryUpdate[]): Promise<void> {
    for (const update of updates) {
      try {
        const currentInventory = await this.getProductInventory(update.productId);
        if (!currentInventory) {
          console.warn(`Product ${update.productId} not found during reserved to sold transfer`);
          continue;
        }

        if (currentInventory.stockReserved < update.quantity) {
          console.warn(`Insufficient reserved stock for product ${update.productId}`);
          continue;
        }

        const newStockReserved = currentInventory.stockReserved - update.quantity;
        const newStockSold = currentInventory.stockSold + update.quantity;

        await db.update(products)
          .set({
            stockReserved: newStockReserved,
            stockSold: newStockSold,
          })
          .where(eq(products.id, update.productId));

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
          orderId: update.orderId
        });

        console.log(`Payment success: Moved reserved to sold ${update.quantity} units for product ${update.productId}`);
      } catch (error) {
        console.error(`Error moving reserved to sold for product ${update.productId}:`, error);
        throw error;
      }
    }
  }

  /**
   * Move reserved stock back to available stock
   */
  static async moveReservedToAvailable(updates: InventoryUpdate[]): Promise<void> {
    for (const update of updates) {
      try {
        const currentInventory = await this.getProductInventory(update.productId);
        if (!currentInventory) {
          console.warn(`Product ${update.productId} not found during reserved to available recovery`);
          continue;
        }

        const quantityToRestore = Math.min(update.quantity, currentInventory.stockReserved);
        const newStockReserved = currentInventory.stockReserved - quantityToRestore;
        const newStockAvailable = currentInventory.stockAvailable + quantityToRestore;

        await db.update(products)
          .set({
            stockAvailable: newStockAvailable,
            stockReserved: newStockReserved,
          })
          .where(eq(products.id, update.productId));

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
          orderId: update.orderId
        });

        console.log(`Payment failed: Moved reserved to available ${quantityToRestore} units for product ${update.productId}`);
      } catch (error) {
        console.error(`Error moving reserved to available for product ${update.productId}:`, error);
        throw error;
      }
    }
  }

  /**
   * Finalize inventory (for fulfillment)
   */
  static async finalizeInventory(updates: InventoryUpdate[]): Promise<void> {
    for (const update of updates) {
      console.log(`Finalizing inventory for product ${update.productId} - fulfillment process`);
    }
  }

  /**
   * Reserve inventory for orders
   */
  static async reserveInventory(updates: InventoryUpdate[]): Promise<void> {
    for (const update of updates) {
      console.log(`Reserving inventory for product ${update.productId} - manual payment order`);
    }
  }

  /**
   * Release reserved inventory
   */
  static async releaseInventory(updates: InventoryUpdate[]): Promise<void> {
    for (const update of updates) {
      console.log(`Releasing inventory for product ${update.productId} - order cancelled`);
    }
  }
}

export default InventoryService;