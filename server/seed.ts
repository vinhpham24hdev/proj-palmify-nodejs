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
  } catch (error) {
    console.error("Error seeding database:", error);
  }
}