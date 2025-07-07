import { 
  orders, Order, InsertOrder,
  orderItems, OrderItem, InsertOrderItem,
  fulfillmentBatches, FulfillmentBatch, InsertFulfillmentBatch,
  fulfillmentBatchItems, FulfillmentBatchItem, InsertFulfillmentBatchItem,
  customers, Customer
} from "@shared/schema";
import { db } from "../db";
import { eq, and, sql, inArray, desc } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";

// Order-related interfaces and types
export interface OrderWithCustomer extends Order {
  customer: Customer;
}

export interface OrderItemWithProduct {
  id: number;
  orderId: number;
  productId: number;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  fulfillmentStatus?: string | null;
  trackingNumber?: string | null;
  shippingCarrier?: string | null;
  fulfilledQuantity?: number | null;
  productName?: string;
  productImage?: string;
}

// Orders Storage Interface
export interface IOrdersStorage {
  // Order CRUD operations
  getOrders(): Promise<Order[]>;
  getOrder(id: number): Promise<Order | undefined>;
  getOrdersByCustomerId(customerId: string): Promise<Order[]>;
  createOrder(order: InsertOrder): Promise<Order>;
  updateOrder(id: number, orderData: Partial<InsertOrder>): Promise<Order | undefined>;
  deleteOrder(id: number): Promise<boolean>;
  getRecentOrders(limit?: number): Promise<OrderWithCustomer[]>;

  // Order Items operations
  getOrderItems(orderId: number): Promise<OrderItem[]>;
  getOrderItem(id: number): Promise<OrderItem | undefined>;
  createOrderItem(orderItem: InsertOrderItem): Promise<OrderItem>;
  updateOrderItem(id: number, orderItemData: Partial<InsertOrderItem>): Promise<OrderItem | undefined>;
  updateOrderItemFulfillment(id: number, fulfillmentData: { fulfillmentStatus: string, trackingNumber?: string | null, shippingCarrier?: string | null, fulfilledQuantity?: number }): Promise<OrderItem | undefined>;
  deleteOrderItem(id: number): Promise<boolean>;

  // Fulfillment Batches operations
  getFulfillmentBatches(orderId: number): Promise<FulfillmentBatch[]>;
  getFulfillmentBatch(id: number): Promise<FulfillmentBatch | undefined>;
  createFulfillmentBatch(batchData: InsertFulfillmentBatch): Promise<FulfillmentBatch>;
  updateFulfillmentBatch(id: number, batchData: Partial<InsertFulfillmentBatch>): Promise<FulfillmentBatch | undefined>;

  // Fulfillment Batch Items operations
  getFulfillmentBatchItems(batchId: number): Promise<FulfillmentBatchItem[]>;
  createFulfillmentBatchItem(itemData: InsertFulfillmentBatchItem): Promise<FulfillmentBatchItem>;
  getNextBatchIdentifier(orderId: number): Promise<string>;
}

// Database-backed Orders Storage implementation
export class DatabaseOrdersStorage implements IOrdersStorage {
  // Order CRUD operations
  async getOrders(): Promise<Order[]> {
    return await db.select().from(orders).orderBy(desc(orders.createdAt));
  }

  async getOrder(id: number): Promise<Order | undefined> {
    const [order] = await db.select().from(orders).where(eq(orders.id, id));
    return order || undefined;
  }

  async getOrdersByCustomerId(customerId: string): Promise<Order[]> {
    return await db.select().from(orders).where(eq(orders.customerId, customerId));
  }

  async createOrder(orderData: InsertOrder): Promise<Order> {
    const [order] = await db.insert(orders).values(orderData).returning();
    return order;
  }

  async updateOrder(id: number, orderData: Partial<InsertOrder>): Promise<Order | undefined> {
    const [order] = await db
      .update(orders)
      .set(orderData)
      .where(eq(orders.id, id))
      .returning();
    return order || undefined;
  }

  async deleteOrder(id: number): Promise<boolean> {
    const result = await db.delete(orders).where(eq(orders.id, id));
    return result.rowCount > 0;
  }

  async getRecentOrders(limit = 5): Promise<OrderWithCustomer[]> {
    const orderAlias = alias(orders, 'o');
    const customerAlias = alias(customers, 'c');
    
    const result = await db
      .select({
        id: orderAlias.id,
        orderNumber: orderAlias.orderNumber,
        customerId: orderAlias.customerId,
        status: orderAlias.status,
        totalAmount: orderAlias.totalAmount,
        currency: orderAlias.currency,
        createdAt: orderAlias.createdAt,
        updatedAt: orderAlias.updatedAt,
        fulfillmentStatus: orderAlias.fulfillmentStatus,
        paymentStatus: orderAlias.paymentStatus,
        paymentMethodId: orderAlias.paymentMethodId,
        shippingMethodId: orderAlias.shippingMethodId,
        shippingAddress: orderAlias.shippingAddress,
        billingAddress: orderAlias.billingAddress,
        subtotal: orderAlias.subtotal,
        taxAmount: orderAlias.taxAmount,
        shippingAmount: orderAlias.shippingAmount,
        discountAmount: orderAlias.discountAmount,
        country: orderAlias.country,
        customer: {
          id: customerAlias.id,
          firstName: customerAlias.firstName,
          lastName: customerAlias.lastName,
          name: customerAlias.name,
          email: customerAlias.email,
          phone: customerAlias.phone,
          address: customerAlias.address,
          city: customerAlias.city,
          state: customerAlias.state,
          postalCode: customerAlias.postalCode,
          country: customerAlias.country,
          dateOfBirth: customerAlias.dateOfBirth,
          gender: customerAlias.gender,
          language: customerAlias.language,
          marketingOptIn: customerAlias.marketingOptIn,
          createdAt: customerAlias.createdAt,
          updatedAt: customerAlias.updatedAt,
          totalSpent: customerAlias.totalSpent,
          orderCount: customerAlias.orderCount,
          averageOrderValue: customerAlias.averageOrderValue,
          lastOrderDate: customerAlias.lastOrderDate,
          tags: customerAlias.tags,
          notes: customerAlias.notes,
          acceptsMarketing: customerAlias.acceptsMarketing
        }
      })
      .from(orderAlias)
      .innerJoin(customerAlias, eq(orderAlias.customerId, customerAlias.id))
      .orderBy(desc(orderAlias.createdAt))
      .limit(limit);

    return result as OrderWithCustomer[];
  }

  // Order Items operations
  async getOrderItems(orderId: number): Promise<OrderItem[]> {
    return await db.select().from(orderItems).where(eq(orderItems.orderId, orderId));
  }

  async getOrderItem(id: number): Promise<OrderItem | undefined> {
    const [item] = await db.select().from(orderItems).where(eq(orderItems.id, id));
    return item || undefined;
  }

  async createOrderItem(itemData: InsertOrderItem): Promise<OrderItem> {
    const [item] = await db.insert(orderItems).values(itemData).returning();
    return item;
  }

  async updateOrderItem(id: number, itemData: Partial<InsertOrderItem>): Promise<OrderItem | undefined> {
    const [item] = await db
      .update(orderItems)
      .set(itemData)
      .where(eq(orderItems.id, id))
      .returning();
    return item || undefined;
  }

  async updateOrderItemFulfillment(
    id: number, 
    fulfillmentData: { 
      fulfillmentStatus: string, 
      trackingNumber?: string | null, 
      shippingCarrier?: string | null, 
      fulfilledQuantity?: number 
    }
  ): Promise<OrderItem | undefined> {
    const [item] = await db
      .update(orderItems)
      .set({
        fulfillmentStatus: fulfillmentData.fulfillmentStatus,
        trackingNumber: fulfillmentData.trackingNumber || null,
        shippingCarrier: fulfillmentData.shippingCarrier || null,
        fulfilledQuantity: fulfillmentData.fulfilledQuantity
      })
      .where(eq(orderItems.id, id))
      .returning();
    return item || undefined;
  }

  async deleteOrderItem(id: number): Promise<boolean> {
    const result = await db.delete(orderItems).where(eq(orderItems.id, id));
    return result.rowCount > 0;
  }

  // Fulfillment Batches operations
  async getFulfillmentBatches(orderId: number): Promise<FulfillmentBatch[]> {
    return await db.select().from(fulfillmentBatches).where(eq(fulfillmentBatches.orderId, orderId));
  }

  async getFulfillmentBatch(id: number): Promise<FulfillmentBatch | undefined> {
    const [batch] = await db.select().from(fulfillmentBatches).where(eq(fulfillmentBatches.id, id));
    return batch || undefined;
  }

  async createFulfillmentBatch(batchData: InsertFulfillmentBatch): Promise<FulfillmentBatch> {
    const [batch] = await db.insert(fulfillmentBatches).values(batchData).returning();
    return batch;
  }

  async updateFulfillmentBatch(id: number, batchData: Partial<InsertFulfillmentBatch>): Promise<FulfillmentBatch | undefined> {
    const [batch] = await db
      .update(fulfillmentBatches)
      .set({
        trackingNumber: batchData.trackingNumber,
        shippingCarrier: batchData.shippingCarrier,
        notifyCustomer: batchData.notifyCustomer
      })
      .where(eq(fulfillmentBatches.id, id))
      .returning();
    return batch || undefined;
  }

  // Fulfillment Batch Items operations
  async getFulfillmentBatchItems(batchId: number): Promise<FulfillmentBatchItem[]> {
    return await db.select().from(fulfillmentBatchItems).where(eq(fulfillmentBatchItems.batchId, batchId));
  }

  async createFulfillmentBatchItem(itemData: InsertFulfillmentBatchItem): Promise<FulfillmentBatchItem> {
    const [item] = await db.insert(fulfillmentBatchItems).values(itemData).returning();
    return item;
  }

  async getNextBatchIdentifier(orderId: number): Promise<string> {
    const existingBatches = await this.getFulfillmentBatches(orderId);
    const batchCount = existingBatches.length;
    return `F${batchCount + 1}`;
  }
}

// Memory-based Orders Storage implementation
export class MemoryOrdersStorage implements IOrdersStorage {
  private orders = new Map<number, Order>();
  private orderItems = new Map<number, OrderItem>();
  private fulfillmentBatches = new Map<number, FulfillmentBatch>();
  private fulfillmentBatchItems = new Map<number, FulfillmentBatchItem>();
  private orderCurrentId = 1;
  private orderItemCurrentId = 1;
  private fulfillmentBatchCurrentId = 1;
  private fulfillmentBatchItemCurrentId = 1;

  // Order CRUD operations
  async getOrders(): Promise<Order[]> {
    return Array.from(this.orders.values()).sort((a, b) => 
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  async getOrder(id: number): Promise<Order | undefined> {
    return this.orders.get(id);
  }

  async getOrdersByCustomerId(customerId: string): Promise<Order[]> {
    return Array.from(this.orders.values()).filter(order => order.customerId === customerId);
  }

  async createOrder(orderData: InsertOrder): Promise<Order> {
    const id = this.orderCurrentId++;
    const now = new Date();
    const order: Order = { ...orderData, id, createdAt: now };
    this.orders.set(id, order);
    return order;
  }

  async updateOrder(id: number, orderData: Partial<InsertOrder>): Promise<Order | undefined> {
    const order = this.orders.get(id);
    if (!order) return undefined;

    const updatedOrder = { ...order, ...orderData };
    this.orders.set(id, updatedOrder);
    return updatedOrder;
  }

  async deleteOrder(id: number): Promise<boolean> {
    return this.orders.delete(id);
  }

  async getRecentOrders(limit = 5): Promise<OrderWithCustomer[]> {
    // For memory storage, we'll return basic orders without customer join
    const allOrders = await this.getOrders();
    return allOrders.slice(0, limit).map(order => ({
      ...order,
      customer: {
        id: order.customerId,
        firstName: "Unknown",
        lastName: "Customer",
        name: "Unknown Customer",
        email: "unknown@example.com"
      } as Customer
    })) as OrderWithCustomer[];
  }

  // Order Items operations
  async getOrderItems(orderId: number): Promise<OrderItem[]> {
    return Array.from(this.orderItems.values()).filter(item => item.orderId === orderId);
  }

  async getOrderItem(id: number): Promise<OrderItem | undefined> {
    return this.orderItems.get(id);
  }

  async createOrderItem(orderItemData: InsertOrderItem): Promise<OrderItem> {
    const id = this.orderItemCurrentId++;
    const orderItem: OrderItem = { ...orderItemData, id };
    this.orderItems.set(id, orderItem);
    return orderItem;
  }

  async updateOrderItem(id: number, orderItemData: Partial<InsertOrderItem>): Promise<OrderItem | undefined> {
    const orderItem = this.orderItems.get(id);
    if (!orderItem) return undefined;

    const updatedOrderItem = { ...orderItem, ...orderItemData };
    this.orderItems.set(id, updatedOrderItem);
    return updatedOrderItem;
  }

  async updateOrderItemFulfillment(
    id: number, 
    fulfillmentData: { 
      fulfillmentStatus: string, 
      trackingNumber?: string | null, 
      shippingCarrier?: string | null, 
      fulfilledQuantity?: number 
    }
  ): Promise<OrderItem | undefined> {
    return this.updateOrderItem(id, fulfillmentData);
  }

  async deleteOrderItem(id: number): Promise<boolean> {
    return this.orderItems.delete(id);
  }

  // Fulfillment Batches operations
  async getFulfillmentBatches(orderId: number): Promise<FulfillmentBatch[]> {
    return Array.from(this.fulfillmentBatches.values()).filter(batch => batch.orderId === orderId);
  }

  async getFulfillmentBatch(id: number): Promise<FulfillmentBatch | undefined> {
    return this.fulfillmentBatches.get(id);
  }

  async createFulfillmentBatch(batchData: InsertFulfillmentBatch): Promise<FulfillmentBatch> {
    const id = this.fulfillmentBatchCurrentId++;
    const now = new Date().toISOString();
    const batch: FulfillmentBatch = { ...batchData, id, createdAt: now };
    this.fulfillmentBatches.set(id, batch);
    return batch;
  }

  async updateFulfillmentBatch(id: number, batchData: Partial<InsertFulfillmentBatch>): Promise<FulfillmentBatch | undefined> {
    const batch = this.fulfillmentBatches.get(id);
    if (!batch) return undefined;

    const updatedBatch = { ...batch, ...batchData };
    this.fulfillmentBatches.set(id, updatedBatch);
    return updatedBatch;
  }

  // Fulfillment Batch Items operations
  async getFulfillmentBatchItems(batchId: number): Promise<FulfillmentBatchItem[]> {
    return Array.from(this.fulfillmentBatchItems.values()).filter(item => item.batchId === batchId);
  }

  async createFulfillmentBatchItem(itemData: InsertFulfillmentBatchItem): Promise<FulfillmentBatchItem> {
    const id = this.fulfillmentBatchItemCurrentId++;
    const item: FulfillmentBatchItem = { ...itemData, id };
    this.fulfillmentBatchItems.set(id, item);
    return item;
  }

  async getNextBatchIdentifier(orderId: number): Promise<string> {
    const existingBatches = await this.getFulfillmentBatches(orderId);
    const batchCount = existingBatches.length;
    return `F${batchCount + 1}`;
  }
}

// Create singleton instances
export const databaseOrdersStorage = new DatabaseOrdersStorage();
export const memoryOrdersStorage = new MemoryOrdersStorage();

// Export the default storage (database for production, memory for testing)
export const ordersStorage = process.env.NODE_ENV === 'test' ? memoryOrdersStorage : databaseOrdersStorage;