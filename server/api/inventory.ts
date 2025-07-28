import { Request, Response } from "express";
import InventoryService from "../services/inventoryService";
import { z } from "zod";
import { type AuthenticatedRequest } from "../middleware/auth";
import type { InventoryUpdate } from "../services/inventoryService";
import type {
  GetInventoryHistoryParams,
  GetInventoryHistoryRequestBody,
  GetInventoryHistoryQuery,
  GetInventoryHistoryResponse,
  GetAllInventoryChangesParams,
  GetAllInventoryChangesRequestBody,
  GetAllInventoryChangesQuery,
  GetAllInventoryChangesResponse,
  GetInventorySummaryParams,
  GetInventorySummaryRequestBody,
  GetInventorySummaryQuery,
  GetInventorySummaryResponse,
  PostInventoryAdjustParams,
  PostInventoryAdjustRequestBody,
  PostInventoryAdjustQuery,
  PostInventoryAdjustResponse,
  PostInventoryReserveParams,
  PostInventoryReserveRequestBody,
  PostInventoryReserveQuery,
  PostInventoryReserveResponse,
  PostInventoryReleaseParams,
  PostInventoryReleaseRequestBody,
  PostInventoryReleaseQuery,
  PostInventoryReleaseResponse,
  PostInventoryFinalizeParams,
  PostInventoryFinalizeRequestBody,
  PostInventoryFinalizeQuery,
  PostInventoryFinalizeResponse,
} from "../../types/inventory";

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
export async function getInventoryHistory(
  req: Request<GetInventoryHistoryParams, GetInventoryHistoryResponse, GetInventoryHistoryRequestBody, GetInventoryHistoryQuery>, 
  res: Response<GetInventoryHistoryResponse>
) {
  try {
    const productId = parseInt(req.params.productId);
    const limit = parseInt(req.query.limit as string) || 50;

    if (isNaN(productId)) {
      return res.status(400).json({ error: "Invalid product ID" });
    }

    const history = await InventoryService.getInventoryHistory(productId, limit);
    res.json(history as GetInventoryHistoryResponse);
  } catch (error) {
    console.error("Error getting inventory history:", error);
    res.status(500).json({ error: "Failed to get inventory history" });
  }
}

/**
 * Get all inventory changes (for admin tracking)
 */
export async function getAllInventoryChanges(
  req: AuthenticatedRequest<GetAllInventoryChangesParams, GetAllInventoryChangesResponse, GetAllInventoryChangesRequestBody, GetAllInventoryChangesQuery>, 
  res: Response<GetAllInventoryChangesResponse>
) {
  try {
    const limit = parseInt(req.query.limit as string) || 50;
    const offset = parseInt(req.query.offset as string) || 0;
    const sort = req.query.sort as string || 'desc';

    // Get inventory changes with product information using Drizzle ORM
    const { db } = await import("../db");
    const { inventoryChanges, products } = await import("../../shared/schema");
    const { desc, asc, eq } = await import("drizzle-orm");
    
    const changes = await db
      .select({
        id: inventoryChanges.id,
        product_id: inventoryChanges.productId,
        order_id: inventoryChanges.orderId,
        change_type: inventoryChanges.changeType,
        reason: inventoryChanges.reason,
        stock_available_before: inventoryChanges.stockAvailableBefore,
        stock_reserved_before: inventoryChanges.stockReservedBefore,
        stock_sold_before: inventoryChanges.stockSoldBefore,
        stock_available_after: inventoryChanges.stockAvailableAfter,
        stock_reserved_after: inventoryChanges.stockReservedAfter,
        stock_sold_after: inventoryChanges.stockSoldAfter,
        quantity_changed: inventoryChanges.quantityChanged,
        admin_user_id: inventoryChanges.adminUserId,
        notes: inventoryChanges.notes,
        created_at: inventoryChanges.createdAt,
        product_name: products.name,
        product_sku: products.sku
      })
      .from(inventoryChanges)
      .leftJoin(products, eq(inventoryChanges.productId, products.id))
      .orderBy(sort === 'asc' ? asc(inventoryChanges.createdAt) : desc(inventoryChanges.createdAt))
      .limit(limit)
      .offset(offset);
    
    // Transform the data to match frontend interface
    const transformedChanges = changes.map((change) => ({
      id: change.id,
      productId: change.product_id,
      orderId: change.order_id,
      changeType: change.change_type,
      reason: change.reason,
      stockAvailableBefore: change.stock_available_before,
      stockReservedBefore: change.stock_reserved_before,
      stockSoldBefore: change.stock_sold_before,
      stockAvailableAfter: change.stock_available_after,
      stockReservedAfter: change.stock_reserved_after,
      stockSoldAfter: change.stock_sold_after,
      quantityChanged: change.quantity_changed,
      adminUserId: change.admin_user_id,
      notes: change.notes,
      createdAt: change.created_at,
      product: change.product_name ? {
        name: change.product_name,
        sku: change.product_sku
      } : null
    }));

    res.json(transformedChanges as GetAllInventoryChangesResponse);
  } catch (error) {
    console.error("Error getting inventory changes:", error);
    res.status(500).json({ error: "Failed to get inventory changes" });
  }
}

/**
 * Get inventory summary with product details for admin inventory page
 */
export async function getInventorySummary(
  req: Request<GetInventorySummaryParams, GetInventorySummaryResponse, GetInventorySummaryRequestBody, GetInventorySummaryQuery>, 
  res: Response<GetInventorySummaryResponse>
) {
  try {
    // Import productsStorage for product details
    const { productsStorage } = await import('../storage/products');
    
    // Get all products with inventory data
    const products = await productsStorage.getProducts();
    
    // Transform products to inventory items format expected by frontend
    const inventoryItems = products.map((product) => ({
      id: product.id,
      name: product.name,
      sku: product.sku || `SKU-${product.id}`,
      stockAvailable: product.stockAvailable || 0,
      stockReserved: product.stockReserved || 0,
      stockSold: product.stockSold || 0,
      totalStock: (product.stockAvailable || 0) + (product.stockReserved || 0),
      imageUrl: product.imageUrl,
      category: 'Uncategorized', // Categories handled separately in product management
      price: product.price
    }));
    
    res.json(inventoryItems as GetInventorySummaryResponse);
  } catch (error) {
    console.error("Error getting inventory summary:", error);
    res.status(500).json({ error: "Failed to get inventory summary" });
  }
}

/**
 * Manual inventory adjustment (admin only)
 */
export async function adjustInventory(
  req: AuthenticatedRequest<PostInventoryAdjustParams, PostInventoryAdjustResponse, PostInventoryAdjustRequestBody, PostInventoryAdjustQuery>, 
  res: Response<PostInventoryAdjustResponse>
) {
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
    } as PostInventoryAdjustResponse);
  } catch (error) {
    console.error("Error adjusting inventory:", error);
    res.status(500).json({ 
      error: "Failed to adjust inventory",
      message: error instanceof Error ? error.message : "Unknown error"
    });
  }
}

/**
 * Reserve inventory for pending orders (internal use)
 */
export async function reserveInventory(
  req: Request<PostInventoryReserveParams, PostInventoryReserveResponse, PostInventoryReserveRequestBody, PostInventoryReserveQuery>, 
  res: Response<PostInventoryReserveResponse>
) {
  try {
    const validation = z.array(inventoryUpdateSchema).safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({ 
        error: "Invalid request data",
        details: validation.error.errors
      });
    }

    await InventoryService.reserveInventory(validation.data as InventoryUpdate[]);
    res.json({ message: "Inventory reserved successfully" } as PostInventoryReserveResponse);
  } catch (error) {
    console.error("Error reserving inventory:", error);
    res.status(500).json({ 
      error: "Failed to reserve inventory",
      message: error instanceof Error ? error.message : "Unknown error"
    });
  }
}

/**
 * Release reserved inventory (internal use)
 */
export async function releaseInventory(
  req: Request<PostInventoryReleaseParams, PostInventoryReleaseResponse, PostInventoryReleaseRequestBody, PostInventoryReleaseQuery>, 
  res: Response<PostInventoryReleaseResponse>
) {
  try {
    const validation = z.array(inventoryUpdateSchema).safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({ 
        error: "Invalid request data",
        details: validation.error.errors
      });
    }

    await InventoryService.releaseReservedInventory(validation.data as InventoryUpdate[]);
    res.json({ message: "Inventory released successfully" } as PostInventoryReleaseResponse);
  } catch (error) {
    console.error("Error releasing inventory:", error);
    res.status(500).json({ 
      error: "Failed to release inventory",
      message: error instanceof Error ? error.message : "Unknown error"
    });
  }
}

/**
 * Finalize inventory for fulfilled orders (internal use)
 */
export async function finalizeInventory(
  req: Request<PostInventoryFinalizeParams, PostInventoryFinalizeResponse, PostInventoryFinalizeRequestBody, PostInventoryFinalizeQuery>, 
  res: Response<PostInventoryFinalizeResponse>
) {
  try {
    const validation = z.array(inventoryUpdateSchema).safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({ 
        error: "Invalid request data",
        details: validation.error.errors
      });
    }

    await InventoryService.finalizeInventory(validation.data as InventoryUpdate[]);
    res.json({ message: "Inventory finalized successfully" } as PostInventoryFinalizeResponse);
  } catch (error) {
    console.error("Error finalizing inventory:", error);
    res.status(500).json({ 
      error: "Failed to finalize inventory",
      message: error instanceof Error ? error.message : "Unknown error"
    });
  }
}