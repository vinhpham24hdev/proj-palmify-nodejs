// Simple script to add order items to existing orders
const express = require('express');
const app = express();

// Import storage from the running application
const { storage } = require('./server/storage.ts');

async function addOrderItems() {
  try {
    console.log('Adding order items to existing orders...');
    
    // Get all orders
    const orders = await storage.getOrders();
    console.log(`Found ${orders.length} orders`);
    
    // Get all products
    const products = await storage.getProducts();
    console.log(`Found ${products.length} products`);
    
    if (products.length === 0) {
      console.log('No products found, creating sample products first...');
      // Create some sample products
      const sampleProducts = [
        { name: 'Wireless Headphones', sku: 'WH-001', price: 99.99, description: 'High-quality wireless headphones' },
        { name: 'Smartphone Case', sku: 'SC-002', price: 24.99, description: 'Protective smartphone case' },
        { name: 'USB Cable', sku: 'UC-003', price: 12.99, description: 'Fast charging USB cable' },
        { name: 'Portable Charger', sku: 'PC-004', price: 39.99, description: '10000mAh portable power bank' },
        { name: 'Bluetooth Speaker', sku: 'BS-005', price: 79.99, description: 'Compact Bluetooth speaker' }
      ];
      
      for (const product of sampleProducts) {
        await storage.createProduct(product);
      }
      
      // Refresh products list
      const newProducts = await storage.getProducts();
      console.log(`Created ${newProducts.length} products`);
      products = newProducts;
    }
    
    // Add items to each order that doesn't have any
    for (const order of orders) {
      const existingItems = await storage.getOrderItems(order.id);
      if (existingItems.length > 0) {
        console.log(`Order ${order.orderNumber} already has ${existingItems.length} items, skipping`);
        continue;
      }
      
      // Add 1-3 random products to the order
      const numItems = Math.floor(Math.random() * 3) + 1;
      let orderSubtotal = 0;
      
      console.log(`Adding ${numItems} items to order ${order.orderNumber}`);
      
      for (let i = 0; i < numItems; i++) {
        const randomProduct = products[Math.floor(Math.random() * products.length)];
        const quantity = Math.floor(Math.random() * 3) + 1;
        const unitPrice = randomProduct.price;
        const totalPrice = unitPrice * quantity;
        
        orderSubtotal += totalPrice;
        
        await storage.createOrderItem({
          orderId: order.id,
          productId: randomProduct.id,
          quantity: quantity,
          unitPrice: unitPrice,
          totalPrice: totalPrice
        });
        
        console.log(`  - Added ${quantity}x ${randomProduct.name} ($${totalPrice.toFixed(2)})`);
      }
      
      // Update order with correct total (subtotal + shipping)
      const shippingCost = 10;
      const newTotal = orderSubtotal + shippingCost;
      
      await storage.updateOrder(order.id, {
        totalAmount: newTotal
      });
      
      console.log(`Updated order ${order.orderNumber} total to $${newTotal.toFixed(2)}`);
    }
    
    console.log('Order items addition completed!');
  } catch (error) {
    console.error('Error adding order items:', error);
  }
}

// Export the function
module.exports = { addOrderItems };