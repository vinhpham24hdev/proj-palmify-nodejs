import { db } from '../db';
import { paymentMethods, type PaymentMethod, type InsertPaymentMethod } from '@shared/schema';
import { eq } from 'drizzle-orm';
import { PaymentMethodModel } from '../../types/payments';

// Payment methods storage interface
export interface IPaymentMethodsStorage {
  getPaymentMethods(): Promise<PaymentMethodModel[]>;
  getPaymentMethod(id: number): Promise<PaymentMethodModel | undefined>;
  createPaymentMethod(methodData: InsertPaymentMethod): Promise<PaymentMethodModel>;
  updatePaymentMethod(id: number, methodData: Partial<InsertPaymentMethod>): Promise<PaymentMethodModel | undefined>;
  deletePaymentMethod(id: number): Promise<boolean>;
}

// Database implementation for payment methods storage
export class DatabasePaymentMethodsStorage implements IPaymentMethodsStorage {
  async getPaymentMethods(): Promise<PaymentMethodModel[]> {
    const methods = await db.select().from(paymentMethods).orderBy(paymentMethods.id);
    return methods as PaymentMethodModel[];
  }

  async getPaymentMethod(id: number): Promise<PaymentMethodModel | undefined> {
    const [method] = await db.select().from(paymentMethods).where(eq(paymentMethods.id, id));
    return (method || undefined) as PaymentMethodModel | undefined;
  }

  async createPaymentMethod(methodData: InsertPaymentMethod): Promise<PaymentMethodModel> {
    const [method] = await db.insert(paymentMethods).values(methodData).returning();
    return method as PaymentMethodModel;
  }

  async updatePaymentMethod(id: number, methodData: Partial<InsertPaymentMethod>): Promise<PaymentMethodModel | undefined> {
    const [method] = await db
      .update(paymentMethods)
      .set(methodData)
      .where(eq(paymentMethods.id, id))
      .returning();
    return (method || undefined) as PaymentMethodModel | undefined;
  }

  async deletePaymentMethod(id: number): Promise<boolean> {
    const result = await db.delete(paymentMethods).where(eq(paymentMethods.id, id));
    return result.rowCount > 0;
  }
}

// Create payment methods storage singleton
export const paymentMethodsStorage = new DatabasePaymentMethodsStorage();