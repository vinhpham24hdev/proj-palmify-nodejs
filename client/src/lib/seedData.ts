import { productService, categoryService } from "./firebaseStorage";

export const seedInitialData = async () => {
  try {
    // Check if data already exists
    const existingProducts = await productService.getAll();
    if (existingProducts.length > 0) {
      console.log("Data already exists, skipping seed");
      return;
    }

    // Seed categories
    const electronicsCategory = await categoryService.create({
      name: "Electronics",
      description: "Electronic gadgets and devices",
    });

    const clothingCategory = await categoryService.create({
      name: "Clothing",
      description: "Fashion and apparel",
    });

    // Seed products
    await productService.create({
      name: "Wireless Headphones",
      description: "High-quality wireless headphones with noise cancellation",
      sku: "WH001",
      price: 199.99,
      stockQuantity: 25,
      category: "Electronics",
    });

    await productService.create({
      name: "Premium T-Shirt",
      description: "100% cotton premium t-shirt with comfortable fit",
      sku: "TS001",
      price: 29.99,
      stockQuantity: 50,
      category: "Clothing",
    });

    await productService.create({
      name: "Smartphone Case",
      description: "Protective case for smartphones with premium materials",
      sku: "SC001",
      price: 24.99,
      stockQuantity: 100,
      category: "Electronics",
    });

    console.log("Initial data seeded successfully");
  } catch (error) {
    console.error("Error seeding data:", error);
  }
};