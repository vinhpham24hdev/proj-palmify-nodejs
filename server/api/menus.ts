import { Request, Response } from "express";
import { storage } from "../storage";
import { insertMenuSchema } from "@shared/schema";
import { fromZodError } from "zod-validation-error";

// Get all menus
export async function getMenus(req: Request, res: Response) {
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
export async function getMenu(req: Request, res: Response) {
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

// Register menu routes
export function registerMenuRoutes(app: any) {
  app.get("/api/menus", getMenus);
  app.get("/api/menus/:id", getMenu);
  app.post("/api/menus", createMenu);
  app.put("/api/menus/:id", updateMenu);
  app.patch("/api/menus/:id", updateMenu);
  app.delete("/api/menus/:id", deleteMenu);
}