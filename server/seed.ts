import { storage } from "./storage";
import bcrypt from "bcrypt";

export async function seedDatabase() {
  try {
    // Check if admin user already exists
    const existingAdmin = await storage.getUserByUsername("admin");
    if (!existingAdmin) {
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
    } else {
      console.log("Admin user already exists, skipping user creation.");
    }

    // Add order items to existing orders
    await addOrderItemsToExistingOrders();
    console.log("Order items added to existing orders");

    // Create default membership levels
    await createDefaultMembershipLevels();
    console.log("Default membership levels created");

    // Create default menus
    await createDefaultMenus();
    console.log("Default menus created");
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

async function createDefaultMembershipLevels() {
  try {
    // Check if membership levels already exist
    const existingLevels = await storage.getMembershipLevels();
    if (existingLevels.length > 0) {
      console.log("Membership levels already exist, skipping creation");
      return;
    }

    // Create default membership levels
    const membershipLevels = [
      {
        name: "Bronze",
        description: "Entry level membership for new customers",
        minSpendAmount: 0,
        maxSpendAmount: 499.99,
        discountPercentage: 2,
        sortOrder: 1,
        isActive: true,
        benefits: ["2% discount on all purchases", "Priority customer support", "Free shipping on orders over $50"]
      },
      {
        name: "Silver", 
        description: "Mid-tier membership for regular customers",
        minSpendAmount: 500,
        maxSpendAmount: 1499.99,
        discountPercentage: 5,
        sortOrder: 2,
        isActive: true,
        benefits: ["5% discount on all purchases", "Priority customer support", "Free shipping on all orders", "Early access to sales"]
      },
      {
        name: "Gold",
        description: "Premium membership for valued customers", 
        minSpendAmount: 1500,
        maxSpendAmount: 4999.99,
        discountPercentage: 8,
        sortOrder: 3,
        isActive: true,
        benefits: ["8% discount on all purchases", "VIP customer support", "Free shipping and returns", "Early access to new products", "Birthday rewards"]
      },
      {
        name: "Platinum",
        description: "Elite membership for our most loyal customers",
        minSpendAmount: 5000,
        maxSpendAmount: null, // No upper limit
        discountPercentage: 12,
        sortOrder: 4,
        isActive: true,
        benefits: ["12% discount on all purchases", "Dedicated account manager", "Free shipping and returns", "Exclusive product access", "Personal shopping assistance", "VIP event invitations"]
      }
    ];

    for (const levelData of membershipLevels) {
      await storage.createMembershipLevel(levelData);
    }

    console.log(`Created ${membershipLevels.length} default membership levels`);
  } catch (error) {
    console.error("Error creating default membership levels:", error);
  }
}

async function createDefaultMenus() {
  try {
    // Check if menus already exist
    const existingMenus = await storage.getMenus();
    if (existingMenus.length > 0) {
      console.log("Menus already exist, skipping creation");
      return;
    }

    // Create default menus
    const mainMenu = await storage.createMenu({
      name: "Main Menu",
      handle: "main",
      description: "Primary navigation menu for the website",
      isActive: true
    });

    const footerMenu = await storage.createMenu({
      name: "Footer Menu",
      handle: "footer",
      description: "Links displayed in the website footer",
      isActive: true
    });

    const customerAccountMenu = await storage.createMenu({
      name: "Customer Account Menu",
      handle: "customer-account",
      description: "Navigation menu for customer account pages",
      isActive: true
    });

    // Create default menu items for main menu
    const mainMenuItems = [
      { title: "Home", url: "/", sortOrder: 1 },
      { title: "Products", url: "/products", sortOrder: 2 },
      { title: "About", url: "/about", sortOrder: 3 },
      { title: "Contact", url: "/contact", sortOrder: 4 }
    ];

    for (const item of mainMenuItems) {
      await storage.createMenuItem({
        menuId: mainMenu.id,
        title: item.title,
        url: item.url,
        sortOrder: item.sortOrder,
        isActive: true,
        openInNewTab: false
      });
    }

    // Create default menu items for footer menu
    const footerMenuItems = [
      { title: "Privacy Policy", url: "/privacy", sortOrder: 1 },
      { title: "Terms of Service", url: "/terms", sortOrder: 2 },
      { title: "Support", url: "/support", sortOrder: 3 },
      { title: "FAQ", url: "/faq", sortOrder: 4 }
    ];

    for (const item of footerMenuItems) {
      await storage.createMenuItem({
        menuId: footerMenu.id,
        title: item.title,
        url: item.url,
        sortOrder: item.sortOrder,
        isActive: true,
        openInNewTab: false
      });
    }

    // Create default menu items for customer account menu
    const accountMenuItems = [
      { title: "Dashboard", url: "/account", sortOrder: 1 },
      { title: "Orders", url: "/account/orders", sortOrder: 2 },
      { title: "Profile", url: "/account/profile", sortOrder: 3 },
      { title: "Settings", url: "/account/settings", sortOrder: 4 }
    ];

    for (const item of accountMenuItems) {
      await storage.createMenuItem({
        menuId: customerAccountMenu.id,
        title: item.title,
        url: item.url,
        sortOrder: item.sortOrder,
        isActive: true,
        openInNewTab: false
      });
    }

    console.log("Created 3 default menus with menu items");
  } catch (error) {
    console.error("Error creating default menus:", error);
  }
}