import { storage } from "./storage";
import bcrypt from "bcrypt";

export async function seedDatabase() {
  try {
    // Check if admin user already exists
    const existingAdmin = await storage.getUserByUsername("admin");
    if (existingAdmin) {
      console.log("Admin user already exists, skipping seed.");
      return;
    }

    // Create default admin user
    const adminUser = {
      username: "admin",
      password: "admin123",
      name: "System Administrator",
      email: "admin@example.com",
      role: "system_admin" as const,
      firstName: "Admin",
      lastName: "User",
      isActive: true,
      phone: "+1 (555) 123-4567",
      notes: "Default system administrator account"
    };

    await storage.createUser(adminUser);
    console.log("Default admin user created successfully");
    console.log("Username: admin");
    console.log("Password: admin123");

    // Add order items to existing orders
    await addOrderItemsToExistingOrders();
    console.log("Order items added to existing orders");
  } catch (error) {
    console.error("Error seeding database:", error);
  }
}

async function addOrderItemsToExistingOrders() {
  try {
    // Get all existing orders
    const orders = await storage.getOrders();
    
    // Get some products to associate with orders
    const products = await storage.getProducts();
    
    if (products.length === 0) {
      console.log("No products found, skipping order items creation");
      return;
    }

    // Add order items to each existing order
    for (const order of orders) {
      // Check if order already has items
      const existingItems = await storage.getOrderItems(order.id);
      if (existingItems.length > 0) {
        continue; // Skip if order already has items
      }

      // Add 1-3 random products to each order
      const numItems = Math.floor(Math.random() * 3) + 1;
      let orderTotal = 0;

      for (let i = 0; i < numItems; i++) {
        const randomProduct = products[Math.floor(Math.random() * products.length)];
        const quantity = Math.floor(Math.random() * 3) + 1;
        const unitPrice = randomProduct.price;
        const totalPrice = unitPrice * quantity;
        
        orderTotal += totalPrice;

        await storage.createOrderItem({
          orderId: order.id,
          productId: randomProduct.id,
          quantity: quantity,
          unitPrice: unitPrice,
          totalPrice: totalPrice
        });
      }

      // Update order total to match the items
      await storage.updateOrder(order.id, {
        totalAmount: orderTotal + 10 // Add $10 for shipping
      });
    }
  } catch (error) {
    console.error("Error adding order items:", error);
  }
}