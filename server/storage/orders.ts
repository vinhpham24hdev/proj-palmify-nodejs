import { eq, desc, and, sql, or, isNull } from 'drizzle-orm';
import { db } from '../db';
import { orders, orderItems, products, customers, type Order, type OrderItem, type InsertOrder, type InsertOrderItem } from '../../shared/schema';

export interface OrdersQueryOptions {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  fulfillmentStatus?: string;
}

export interface PaginatedOrdersResponse {
  orders: Order[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface IOrdersStorage {
  // Order CRUD
  getOrders(options?: OrdersQueryOptions): Promise<Order[] | PaginatedOrdersResponse>;
  getOrder(id: number): Promise<Order | undefined>;
  createOrder(orderData: InsertOrder): Promise<Order>;
  updateOrder(id: number, orderData: Partial<InsertOrder>): Promise<Order | undefined>;
  deleteOrder(id: number): Promise<boolean>;
  
  // Order Items
  getOrderItems(orderId: number): Promise<any[]>;
  createOrderItem(itemData: InsertOrderItem): Promise<OrderItem>;
  updateOrderItem(id: number, itemData: Partial<InsertOrderItem>): Promise<OrderItem | undefined>;
  deleteOrderItem(id: number): Promise<boolean>;
}

class DatabaseOrdersStorage implements IOrdersStorage {
  async getOrders(options?: OrdersQueryOptions): Promise<Order[] | PaginatedOrdersResponse> {
    // If no pagination options provided, return simple array
    if (!options || (!options.page && !options.limit)) {
      return await db
        .select()
        .from(orders)
        .orderBy(desc(orders.createdAt));
    }

    const page = options.page || 1;
    const limit = options.limit || 10;
    const offset = (page - 1) * limit;

    // Build where conditions
    let whereConditions: any[] = [];
    
    if (options.status) {
      whereConditions.push(eq(orders.status, options.status));
    }
    
    if (options.fulfillmentStatus) {
      whereConditions.push(eq(orders.fulfillmentStatus, options.fulfillmentStatus));
    }
    
    if (options.search) {
      whereConditions.push(
        or(
          sql`${orders.orderNumber} ILIKE ${`%${options.search}%`}`,
          sql`${orders.notes} ILIKE ${`%${options.search}%`}`
        )
      );
    }

    // Build where clause
    const whereClause = whereConditions.length > 0 
      ? whereConditions.length === 1 
        ? whereConditions[0]
        : and(...whereConditions)
      : undefined;

    // Get total count
    const countQuery = whereClause 
      ? db.select({ count: sql<number>`count(*)` }).from(orders).where(whereClause)
      : db.select({ count: sql<number>`count(*)` }).from(orders);
    
    const [{ count: total }] = await countQuery;

    // Get paginated orders
    const ordersQuery = db
      .select()
      .from(orders)
      .orderBy(desc(orders.createdAt))
      .limit(limit)
      .offset(offset);

    const paginatedOrders = whereClause 
      ? await ordersQuery.where(whereClause)
      : await ordersQuery;

    return {
      orders: paginatedOrders,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    };
  }

  async getOrder(id: number): Promise<Order | undefined> {
    const [order] = await db
      .select()
      .from(orders)
      .where(eq(orders.id, id));
    return order || undefined;
  }

  async createOrder(orderData: InsertOrder): Promise<Order> {
    const [order] = await db
      .insert(orders)
      .values(orderData)
      .returning();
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
    const result = await db
      .delete(orders)
      .where(eq(orders.id, id));
    return result.rowCount > 0;
  }

  async getOrderItems(orderId: number): Promise<any[]> {
    return await db
      .select({
        id: orderItems.id,
        orderId: orderItems.orderId,
        productId: orderItems.productId,
        quantity: orderItems.quantity,
        unitPrice: orderItems.unitPrice,
        totalPrice: orderItems.totalPrice,
        fulfillmentStatus: orderItems.fulfillmentStatus,
        fulfilledQuantity: orderItems.fulfilledQuantity,
        trackingNumber: orderItems.trackingNumber,
        shippingCarrier: orderItems.shippingCarrier,
        createdAt: orderItems.createdAt,
        product: {
          id: products.id,
          name: products.name,
          price: products.price,
          comparePrice: products.comparePrice,
          imageUrl: products.imageUrl,
          imageGallery: products.imageGallery,
          sku: products.sku,
          description: products.description
        }
      })
      .from(orderItems)
      .leftJoin(products, eq(orderItems.productId, products.id))
      .where(eq(orderItems.orderId, orderId));
  }

  async createOrderItem(itemData: InsertOrderItem): Promise<OrderItem> {
    const [item] = await db
      .insert(orderItems)
      .values(itemData)
      .returning();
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

  async deleteOrderItem(id: number): Promise<boolean> {
    const result = await db
      .delete(orderItems)
      .where(eq(orderItems.id, id));
    return result.rowCount > 0;
  }
}

class MemoryOrdersStorage implements IOrdersStorage {
  private orders: Map<number, Order> = new Map();
  private orderItems: Map<number, OrderItem> = new Map();
  private currentOrderId = 1;
  private currentOrderItemId = 1;

  async getOrders(options?: OrdersQueryOptions): Promise<Order[] | PaginatedOrdersResponse> {
    let allOrders = Array.from(this.orders.values()).sort((a, b) => 
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    // Apply filters
    if (options?.status) {
      allOrders = allOrders.filter(order => order.status === options.status);
    }
    
    if (options?.fulfillmentStatus) {
      allOrders = allOrders.filter(order => order.fulfillmentStatus === options.fulfillmentStatus);
    }
    
    if (options?.search) {
      const searchLower = options.search.toLowerCase();
      allOrders = allOrders.filter(order => 
        order.orderNumber.toLowerCase().includes(searchLower) ||
        (order.notes && order.notes.toLowerCase().includes(searchLower))
      );
    }

    // If no pagination options provided, return simple array
    if (!options || (!options.page && !options.limit)) {
      return allOrders;
    }

    const page = options.page || 1;
    const limit = options.limit || 10;
    const offset = (page - 1) * limit;
    const total = allOrders.length;

    const paginatedOrders = allOrders.slice(offset, offset + limit);

    return {
      orders: paginatedOrders,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit)
    };
  }

  async getOrder(id: number): Promise<Order | undefined> {
    return this.orders.get(id);
  }

  async createOrder(orderData: InsertOrder): Promise<Order> {
    const order: Order = {
      ...orderData,
      id: this.currentOrderId++,
      createdAt: new Date(),
    };
    this.orders.set(order.id, order);
    return order;
  }

  async updateOrder(id: number, orderData: Partial<InsertOrder>): Promise<Order | undefined> {
    const existing = this.orders.get(id);
    if (!existing) return undefined;

    const updated: Order = { ...existing, ...orderData };
    this.orders.set(id, updated);
    return updated;
  }

  async deleteOrder(id: number): Promise<boolean> {
    return this.orders.delete(id);
  }

  async getOrderItems(orderId: number): Promise<OrderItem[]> {
    return Array.from(this.orderItems.values()).filter(item => item.orderId === orderId);
  }

  async createOrderItem(itemData: InsertOrderItem): Promise<OrderItem> {
    const item: OrderItem = {
      ...itemData,
      id: this.currentOrderItemId++,
      createdAt: new Date(),
    };
    this.orderItems.set(item.id, item);
    return item;
  }

  async updateOrderItem(id: number, itemData: Partial<InsertOrderItem>): Promise<OrderItem | undefined> {
    const existing = this.orderItems.get(id);
    if (!existing) return undefined;

    const updated: OrderItem = { ...existing, ...itemData };
    this.orderItems.set(id, updated);
    return updated;
  }

  async deleteOrderItem(id: number): Promise<boolean> {
    return this.orderItems.delete(id);
  }
}

// Singleton instances
export const ordersStorage: IOrdersStorage = process.env.DATABASE_URL 
  ? new DatabaseOrdersStorage() 
  : new MemoryOrdersStorage();