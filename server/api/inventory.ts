import { Request, Response } from "express";
import InventoryService from "../services/inventoryService";
import { z } from "zod";
import { requireAuth, type AuthenticatedRequest } from "../middleware/auth";

const inventoryUpdateSchema = z.object({
  productId: z.number(),
  quantity: z.number().min(1),
  orderId: z.number().optional(),
  notes: z.string().optional(),
});

const inventoryAdjustmentSchema = z.object({
  productId: z.number(),
  stockAvailable: z.number().min(0),
  stockReserved: z.number().min(0),
  stockSold: z.number().min(0),
  notes: z.string().optional(),
});

/**
 * Get inventory history for a product
 */
export async function getInventoryHistory(req: Request, res: Response) {
  try {
    const productId = parseInt(req.params.productId);
    const limit = parseInt(req.query.limit as string) || 50;

    if (isNaN(productId)) {
      return res.status(400).json({ error: "Invalid product ID" });
    }

    const history = await InventoryService.getInventoryHistory(productId, limit);
    res.json(history);
  } catch (error) {
    console.error("Error getting inventory history:", error);
    res.status(500).json({ error: "Failed to get inventory history" });
  }
}

/**
 * Get inventory summary across all products
 */
export async function getInventorySummary(req: Request, res: Response) {
  try {
    const summary = await InventoryService.getInventorySummary();
    res.json(summary);
  } catch (error) {
    console.error("Error getting inventory summary:", error);
    res.status(500).json({ error: "Failed to get inventory summary" });
  }
}

/**
 * Manual inventory adjustment (admin only)
 */
export async function adjustInventory(req: AuthenticatedRequest, res: Response) {
  try {
    // Check admin role (authentication handled by middleware)
    if (!req.user || !["admin", "system_admin"].includes(req.user.role)) {
      return res.status(403).json({ error: "Admin access required" });
    }

    const validation = inventoryAdjustmentSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({ 
        error: "Invalid request data",
        details: validation.error.errors
      });
    }

    const { productId, stockAvailable, stockReserved, stockSold, notes } = validation.data;

    await InventoryService.adjustInventory(
      productId,
      stockAvailable,
      stockReserved,
      stockSold,
      req.user.id,
      notes
    );

    res.json({ 
      message: "Inventory adjusted successfully",
      productId,
      newInventory: {
        stockAvailable,
        stockReserved,
        stockSold
      }
    });
  } catch (error) {
    console.error("Error adjusting inventory:", error);
    res.status(500).json({ 
      error: "Failed to adjust inventory",
      message: error.message
    });
  }
}

/**
 * Reserve inventory for pending orders (internal use)
 */
export async function reserveInventory(req: Request, res: Response) {
  try {
    const validation = z.array(inventoryUpdateSchema).safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({ 
        error: "Invalid request data",
        details: validation.error.errors
      });
    }

    await InventoryService.reserveInventory(validation.data);
    res.json({ message: "Inventory reserved successfully" });
  } catch (error) {
    console.error("Error reserving inventory:", error);
    res.status(500).json({ 
      error: "Failed to reserve inventory",
      message: error.message
    });
  }
}

/**
 * Release reserved inventory (internal use)
 */
export async function releaseInventory(req: Request, res: Response) {
  try {
    const validation = z.array(inventoryUpdateSchema).safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({ 
        error: "Invalid request data",
        details: validation.error.errors
      });
    }

    await InventoryService.releaseReservedInventory(validation.data);
    res.json({ message: "Inventory released successfully" });
  } catch (error) {
    console.error("Error releasing inventory:", error);
    res.status(500).json({ 
      error: "Failed to release inventory",
      message: error.message
    });
  }
}

/**
 * Finalize inventory for fulfilled orders (internal use)
 */
export async function finalizeInventory(req: Request, res: Response) {
  try {
    const validation = z.array(inventoryUpdateSchema).safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({ 
        error: "Invalid request data",
        details: validation.error.errors
      });
    }

    await InventoryService.finalizeInventory(validation.data);
    res.json({ message: "Inventory finalized successfully" });
  } catch (error) {
    console.error("Error finalizing inventory:", error);
    res.status(500).json({ 
      error: "Failed to finalize inventory",
      message: error.message
    });
  }
}