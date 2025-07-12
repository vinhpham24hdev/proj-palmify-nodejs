import { Request, Response } from "express";
import { db } from "../db";
import { menus, menuItems } from "@shared/schema";
import { eq } from "drizzle-orm";
import { insertMenuSchema, insertMenuItemSchema } from "@shared/schema";
import { fromZodError } from "zod-validation-error";
import { requireAuth } from "../middleware/auth";
import { activitiesStorage } from '../storage/activities';

// Get all menus
export async function getAllMenus(req: Request, res: Response) {
  try {
    const allMenus = await db.select().from(menus);
    
    // Get menu items for each menu
    const menusWithItems = await Promise.all(
      allMenus.map(async (menu) => {
        const items = await db.select().from(menuItems).where(eq(menuItems.menuId, menu.id));
        return {
          ...menu,
          items: items
        };
      })
    );
    
    res.json(menusWithItems);
  } catch (error) {
    console.error("Error fetching menus:", error);
    res.status(500).json({ 
      message: "Failed to fetch menus",
      error: error instanceof Error ? error.message : "Unknown error"
    });
  }
}

// Get single menu by ID
export async function getSingleMenu(req: Request, res: Response) {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: "Invalid menu ID" });
    }

    const menu = await db.select().from(menus).where(eq(menus.id, id)).limit(1);
    if (menu.length === 0) {
      return res.status(404).json({ message: "Menu not found" });
    }

    res.json(menu[0]);
  } catch (error) {
    console.error("Error fetching menu:", error);
    res.status(500).json({ 
      message: "Failed to fetch menu",
      error: error instanceof Error ? error.message : "Unknown error"
    });
  }
}

// Create new menu
export async function createMenu(req: Request, res: Response) {
  try {
    const validation = insertMenuSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({
        message: "Validation failed",
        errors: fromZodError(validation.error).toString(),
      });
    }

    const [menu] = await db.insert(menus).values(validation.data).returning();
    res.status(201).json(menu);
  } catch (error) {
    console.error("Error creating menu:", error);
    res.status(500).json({ 
      message: "Failed to create menu",
      error: error instanceof Error ? error.message : "Unknown error"
    });
  }
}

// Update menu
export async function updateMenu(req: Request, res: Response) {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: "Invalid menu ID" });
    }

    const validation = insertMenuSchema.partial().safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({
        message: "Validation failed",
        errors: fromZodError(validation.error).toString(),
      });
    }

    const [menu] = await db.update(menus).set(validation.data).where(eq(menus.id, id)).returning();
    if (!menu) {
      return res.status(404).json({ message: "Menu not found" });
    }

    res.json(menu);
  } catch (error) {
    console.error("Error updating menu:", error);
    res.status(500).json({ 
      message: "Failed to update menu",
      error: error instanceof Error ? error.message : "Unknown error"
    });
  }
}

// Delete menu
export async function deleteMenu(req: Request, res: Response) {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: "Invalid menu ID" });
    }

    const result = await db.delete(menus).where(eq(menus.id, id));
    if (result.rowCount === 0) {
      return res.status(404).json({ message: "Menu not found" });
    }

    res.json({ message: "Menu deleted successfully" });
  } catch (error) {
    console.error("Error deleting menu:", error);
    res.status(500).json({ 
      message: "Failed to delete menu",
      error: error instanceof Error ? error.message : "Unknown error"
    });
  }
}

// Get menu items for a specific menu
export async function getMenuItemsForMenu(req: Request, res: Response) {
  try {
    const menuId = parseInt(req.params.menuId);
    if (isNaN(menuId)) {
      return res.status(400).json({ message: "Invalid menu ID" });
    }

    const items = await db.select().from(menuItems).where(eq(menuItems.menuId, menuId));
    res.json(items);
  } catch (error) {
    console.error("Error fetching menu items:", error);
    res.status(500).json({ message: "Failed to fetch menu items" });
  }
}

// Create new menu item
export async function createMenuItem(req: Request, res: Response) {
  try {
    const menuId = parseInt(req.params.menuId);
    if (isNaN(menuId)) {
      return res.status(400).json({ message: "Invalid menu ID" });
    }

    const validation = insertMenuItemSchema.safeParse({
      ...req.body,
      menuId
    });
    if (!validation.success) {
      return res.status(400).json({
        message: "Validation failed",
        errors: fromZodError(validation.error).toString(),
      });
    }

    const [menuItem] = await db.insert(menuItems).values(validation.data).returning();
    
    // Log activity
    await activitiesStorage.createActivity({
      type: "menu_item_created",
      description: `Created menu item: ${validation.data.name}`,
      entityType: "menu_item",
      entityId: menuItem.id
    });
    
    res.status(201).json(menuItem);
  } catch (error) {
    console.error("Error creating menu item:", error);
    res.status(500).json({ message: "Failed to create menu item" });
  }
}

// Update menu item
export async function updateMenuItem(req: Request, res: Response) {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: "Invalid menu item ID" });
    }

    const validation = insertMenuItemSchema.partial().safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({
        message: "Validation failed",
        errors: fromZodError(validation.error).toString(),
      });
    }

    const [menuItem] = await db.update(menuItems).set(validation.data).where(eq(menuItems.id, id)).returning();
    if (!menuItem) {
      return res.status(404).json({ message: "Menu item not found" });
    }

    // Log activity
    await activitiesStorage.createActivity({
      type: "menu_item_updated",
      description: `Updated menu item with ID: ${id}`,
      entityType: "menu_item",
      entityId: id
    });

    res.json(menuItem);
  } catch (error) {
    console.error("Error updating menu item:", error);
    res.status(500).json({ message: "Failed to update menu item" });
  }
}

// Delete menu item
export async function deleteMenuItem(req: Request, res: Response) {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: "Invalid menu item ID" });
    }

    const result = await db.delete(menuItems).where(eq(menuItems.id, id));
    if (result.rowCount === 0) {
      return res.status(404).json({ message: "Menu item not found" });
    }

    // Log activity
    await activitiesStorage.createActivity({
      type: "menu_item_deleted",
      description: `Deleted menu item with ID: ${id}`,
      entityType: "menu_item",
      entityId: id
    });

    res.json({ message: "Menu item deleted successfully" });
  } catch (error) {
    console.error("Error deleting menu item:", error);
    res.status(500).json({ message: "Failed to delete menu item" });
  }
}

// Register menu routes
export function registerMenuRoutes(app: any) {
  app.get("/api/menus", getAllMenus);
  app.get("/api/menus/:id", getSingleMenu);
  app.post("/api/menus", requireAuth, createMenu);
  app.patch("/api/menus/:id", requireAuth, updateMenu);
  app.delete("/api/menus/:id", requireAuth, deleteMenu);
  app.get("/api/menus/:menuId/items", getMenuItemsForMenu);
  app.post("/api/menus/:menuId/items", requireAuth, createMenuItem);
  app.patch("/api/menu-items/:id", requireAuth, updateMenuItem);
  app.delete("/api/menu-items/:id", requireAuth, deleteMenuItem);
}