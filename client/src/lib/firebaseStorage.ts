import { 
  collection, 
  doc, 
  getDocs, 
  getDoc, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  query, 
  where, 
  orderBy, 
  limit,
  Timestamp,
  writeBatch
} from "firebase/firestore";
import { db } from "./firebase";

// Product operations
export const productService = {
  async getAll() {
    const snapshot = await getDocs(collection(db, 'products'));
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  },

  async getById(id: string) {
    const docRef = doc(db, 'products', id);
    const docSnap = await getDoc(docRef);
    return docSnap.exists() ? { id: docSnap.id, ...docSnap.data() } : null;
  },

  async getProduct(id: string) {
    const docRef = doc(db, 'products', id);
    const docSnap = await getDoc(docRef);
    return docSnap.exists() ? { id: docSnap.id, ...docSnap.data() } : null;
  },

  async create(productData: any) {
    const docRef = await addDoc(collection(db, 'products'), {
      ...productData,
      createdAt: Timestamp.now(),
      isActive: true
    });
    return { id: docRef.id, ...productData };
  },

  async update(id: string, updates: any) {
    const docRef = doc(db, 'products', id);
    await updateDoc(docRef, updates);
    return { id, ...updates };
  },

  async delete(id: string) {
    await deleteDoc(doc(db, 'products', id));
    return true;
  },

  async getByCategory(category: string) {
    const q = query(collection(db, 'products'), where('category', '==', category));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  }
};

// Category operations
export const categoryService = {
  async getAll() {
    const snapshot = await getDocs(collection(db, 'categories'));
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  },

  async create(categoryData: any) {
    const docRef = await addDoc(collection(db, 'categories'), {
      ...categoryData,
      createdAt: Timestamp.now(),
      isActive: true
    });
    return { id: docRef.id, ...categoryData };
  },

  async update(id: string, updates: any) {
    const docRef = doc(db, 'categories', id);
    await updateDoc(docRef, updates);
    return { id, ...updates };
  },

  async delete(id: string) {
    await deleteDoc(doc(db, 'categories', id));
    return true;
  }
};

// Customer operations
export const customerService = {
  async getAll() {
    const snapshot = await getDocs(collection(db, 'customers'));
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  },

  async getById(id: string) {
    const docRef = doc(db, 'customers', id);
    const docSnap = await getDoc(docRef);
    return docSnap.exists() ? { id: docSnap.id, ...docSnap.data() } : null;
  },

  async create(customerData: any) {
    const docRef = await addDoc(collection(db, 'customers'), {
      ...customerData,
      createdAt: Timestamp.now(),
      isActive: true
    });
    return { id: docRef.id, ...customerData };
  },

  async update(id: string, updates: any) {
    const docRef = doc(db, 'customers', id);
    await updateDoc(docRef, updates);
    return { id, ...updates };
  },

  async delete(id: string) {
    await deleteDoc(doc(db, 'customers', id));
    return true;
  },

  async getByEmail(email: string) {
    const q = query(collection(db, 'customers'), where('email', '==', email));
    const snapshot = await getDocs(q);
    return snapshot.empty ? null : { id: snapshot.docs[0].id, ...snapshot.docs[0].data() };
  }
};

// Cart operations
export const cartService = {
  async getByCustomerId(customerId: string) {
    const q = query(collection(db, 'cart'), where('customerId', '==', customerId));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  },

  async getCartItems(userId: string) {
    const q = query(collection(db, 'cart'), where('userId', '==', userId));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  },

  async addItem(cartData: any) {
    // Check if item already exists in cart
    const q = query(
      collection(db, 'cart'), 
      where('customerId', '==', cartData.customerId),
      where('productId', '==', cartData.productId)
    );
    const snapshot = await getDocs(q);
    
    if (!snapshot.empty) {
      // Update existing item
      const existingDoc = snapshot.docs[0];
      const newQuantity = existingDoc.data().quantity + cartData.quantity;
      await updateDoc(existingDoc.ref, { quantity: newQuantity });
      return { id: existingDoc.id, ...existingDoc.data(), quantity: newQuantity };
    } else {
      // Add new item
      const docRef = await addDoc(collection(db, 'cart'), cartData);
      return { id: docRef.id, ...cartData };
    }
  },

  async updateCartItem(userId: string, itemId: string, quantity: number) {
    const docRef = doc(db, 'cart', itemId);
    await updateDoc(docRef, { quantity });
    return true;
  },

  async updateItem(id: string, updates: any) {
    const docRef = doc(db, 'cart', id);
    await updateDoc(docRef, updates);
    return { id, ...updates };
  },

  async removeFromCart(userId: string, itemId: string) {
    await deleteDoc(doc(db, 'cart', itemId));
    return true;
  },

  async removeItem(id: string) {
    await deleteDoc(doc(db, 'cart', id));
    return true;
  },

  async clearCart(userId: string) {
    const q = query(collection(db, 'cart'), where('userId', '==', userId));
    const snapshot = await getDocs(q);
    
    const batch = writeBatch(db);
    snapshot.docs.forEach(doc => {
      batch.delete(doc.ref);
    });
    
    await batch.commit();
    return true;
  }
};

// Order operations
export const orderService = {
  async getAll() {
    const q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'));
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  },

  async getById(id: string) {
    const docRef = doc(db, 'orders', id);
    const docSnap = await getDoc(docRef);
    return docSnap.exists() ? { id: docSnap.id, ...docSnap.data() } : null;
  },

  async create(orderData: any) {
    const docRef = await addDoc(collection(db, 'orders'), {
      ...orderData,
      createdAt: Timestamp.now(),
      status: 'pending'
    });
    return { id: docRef.id, ...orderData };
  },

  async update(id: string, updates: any) {
    const docRef = doc(db, 'orders', id);
    await updateDoc(docRef, updates);
    return { id, ...updates };
  },

  async getByCustomerId(customerId: string) {
    const q = query(
      collection(db, 'orders'), 
      where('customerId', '==', customerId),
      orderBy('createdAt', 'desc')
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  }
};

// Analytics operations
export const analyticsService = {
  async getDashboardStats() {
    const [ordersSnap, customersSnap, productsSnap] = await Promise.all([
      getDocs(collection(db, 'orders')),
      getDocs(collection(db, 'customers')),
      getDocs(collection(db, 'products'))
    ]);

    const orders = ordersSnap.docs.map(doc => doc.data());
    const totalSales = orders.reduce((sum, order) => sum + (order.totalAmount || 0), 0);

    return {
      totalSales,
      ordersCount: orders.length,
      customersCount: customersSnap.size,
      productsCount: productsSnap.size
    };
  },

  async getRecentOrders(limitCount = 5) {
    const q = query(
      collection(db, 'orders'), 
      orderBy('createdAt', 'desc'), 
      limit(limitCount)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  },

  async getLowStockProducts(threshold = 10) {
    const q = query(
      collection(db, 'products'), 
      where('stockQuantity', '<=', threshold),
      where('isActive', '==', true)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
  }
};