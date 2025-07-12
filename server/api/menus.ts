import { Request, Response } from "express";
import { storage } from "../storage";
import { insertMenuSchema, insertMenuItemSchema } from "@shared/schema";
import { fromZodError } from "zod-validation-error";
import { requireAuth } from "../middleware/auth";

// Get all menus
export async function getAllMenus(req: Request, res: Response) {
  try {
    const menus = await storage.getMenus();
    
    // Get menu items for each menu
    const menusWithItems = await Promise.all(
      menus.map(async (menu) => {
        const items = await storage.getMenuItems(menu.id);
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

    const menu = await storage.getMenu(id);
    if (!menu) {
      return res.status(404).json({ message: "Menu not found" });
    }

    res.json(menu);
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

    const menu = await storage.createMenu(validation.data);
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

    const menu = await storage.updateMenu(id, validation.data);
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

    const success = await storage.deleteMenu(id);
    if (!success) {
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

    const items = await storage.getMenuItems(menuId);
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

    const menuItem = await storage.createMenuItem(validation.data);
    
    // Log activity
    await storage.createActivity({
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

    const menuItem = await storage.updateMenuItem(id, validation.data);
    if (!menuItem) {
      return res.status(404).json({ message: "Menu item not found" });
    }

    // Log activity
    await storage.createActivity({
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

    const success = await storage.deleteMenuItem(id);
    if (!success) {
      return res.status(404).json({ message: "Menu item not found" });
    }

    // Log activity
    await storage.createActivity({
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