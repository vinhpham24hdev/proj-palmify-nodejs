import { storage } from "./storage";

export interface CartItemWithProduct {
  id: number;
  customerId: string;
  productId: number;
  quantity: number;
  product?: {
    id: number;
    name: string;
    price: number;
    comparePrice?: number | null;
  };
}

export interface PriceCalculationResult {
  totalItemsValue: number;
  productDiscount: number;
  salesDiscount: number; // Added dedicated sales discount tracking
  promoDiscount: number;
  totalDiscount: number;
  subtotal: number;
  shippingCost: number;
  taxAmount: number;
  finalTotal: number;
  // Additional sales discount details
  salesDiscountDetails: {
    itemsOnSale: number;
    totalSavings: number;
    averageDiscountPercentage: number;
  };
}

export interface ShippingZone {
  id: number;
  name: string;
  regions?: Array<{
    id: number;
    name: string;
    countryCode?: string;
  }>;
  methods?: Array<{
    id: number;
    name: string;
    price: string | number;
  }>;
}

export interface PromoCode {
  id: number;
  code: string;
  type: 'percentage' | 'fixed';
  discount: number;
  isActive: boolean;
  minimumAmount?: number;
}

/**
 * Calculate total items value using original prices (compare prices when available)
 */
export function calculateTotalItemsValue(cartItems: CartItemWithProduct[]): number {
  return cartItems.reduce((total, item) => {
    if (!item.product) return total;
    const originalPrice = item.product.comparePrice || item.product.price;
    return total + (originalPrice * item.quantity);
  }, 0);
}

/**
 * Calculate product-level discounts (sale prices)
 */
export function calculateProductDiscount(cartItems: CartItemWithProduct[]): number {
  return cartItems.reduce((total, item) => {
    if (!item.product || !item.product.comparePrice) return total;
    if (item.product.comparePrice > item.product.price) {
      const discount = item.product.comparePrice - item.product.price;
      return total + (discount * item.quantity);
    }
    return total;
  }, 0);
}

/**
 * Calculate detailed sales discount information
 */
export function calculateSalesDiscountDetails(cartItems: CartItemWithProduct[]) {
  let itemsOnSale = 0;
  let totalOriginalValue = 0;
  let totalDiscountValue = 0;

  cartItems.forEach(item => {
    if (!item.product) return;
    
    const hasDiscount = item.product.comparePrice && item.product.comparePrice > item.product.price;
    if (hasDiscount) {
      itemsOnSale += item.quantity;
      const originalPrice = item.product.comparePrice!;
      const discountPerItem = originalPrice - item.product.price;
      totalOriginalValue += originalPrice * item.quantity;
      totalDiscountValue += discountPerItem * item.quantity;
    }
  });

  const averageDiscountPercentage = totalOriginalValue > 0 
    ? Math.round((totalDiscountValue / totalOriginalValue) * 100)
    : 0;

  return {
    itemsOnSale,
    totalSavings: totalDiscountValue,
    averageDiscountPercentage
  };
}

/**
 * Calculate promo code discounts
 */
export function calculatePromoDiscount(
  cartItems: CartItemWithProduct[], 
  promoCodes: PromoCode[]
): number {
  const subtotal = calculateTotalItemsValue(cartItems) - calculateProductDiscount(cartItems);
  
  return promoCodes.reduce((total, promo) => {
    if (!promo.isActive) return total;
    
    // Check minimum amount requirement
    if (promo.minimumAmount && subtotal < promo.minimumAmount) {
      return total;
    }
    
    if (promo.type === 'percentage') {
      return total + (subtotal * promo.discount / 100);
    } else {
      return total + promo.discount;
    }
  }, 0);
}

/**
 * Calculate shipping cost based on country and shipping zones
 */
export async function calculateShippingCost(
  country: string, 
  shippingMethod?: string
): Promise<number> {
  // Hong Kong specific rates
  if (country === "HK") {
    return shippingMethod === "free" ? 0 : 10;
  }

  // Fetch shipping zones from database
  const shippingZones = await storage.getShippingZones();
  
  // Country code mapping
  const countryMap: { [key: string]: string } = {
    'AF': 'Afghanistan',
    'GB': 'United Kingdom', 
    'US': 'United States',
    'AU': 'Australia',
    'NL': 'Netherlands'
  };

  const countryName = countryMap[country];
  if (!countryName) {
    return 0; // No shipping available
  }

  // Find matching shipping zone and method
  for (const zone of shippingZones) {
    const zoneRegions = await storage.getShippingRegions(zone.id);
    const region = zoneRegions.find((r: any) => r.name === countryName);
    
    if (region) {
      const zoneMethods = await storage.getShippingMethods(zone.id);
      if (zoneMethods && zoneMethods.length > 0) {
        const method = zoneMethods[0]; // Use first available method
        return parseFloat(method.price?.toString() || '0');
      }
    }
  }

  return 0; // No shipping method found
}

/**
 * Calculate tax amount (placeholder for future tax integration)
 */
export function calculateTaxAmount(
  subtotal: number, 
  shippingCost: number, 
  country: string
): number {
  // Tax calculation would be implemented based on business rules
  // For now, return 0 as the current system doesn't include taxes
  return 0;
}

/**
 * Main function to calculate complete order pricing
 */
export async function calculateOrderTotal(
  cartItems: CartItemWithProduct[],
  country: string,
  promoCodes: PromoCode[] = [],
  shippingMethod?: string
): Promise<PriceCalculationResult> {
  // Enrich cart items with product data
  const enrichedCartItems = await Promise.all(
    cartItems.map(async (item) => {
      if (!item.product) {
        const product = await storage.getProduct(item.productId);
        return { ...item, product };
      }
      return item;
    })
  );

  const totalItemsValue = calculateTotalItemsValue(enrichedCartItems);
  const productDiscount = calculateProductDiscount(enrichedCartItems);
  const salesDiscount = productDiscount; // Sales discount is same as product discount
  const promoDiscount = calculatePromoDiscount(enrichedCartItems, promoCodes);
  const totalDiscount = productDiscount + promoDiscount;
  const subtotal = totalItemsValue - totalDiscount;
  const shippingCost = await calculateShippingCost(country, shippingMethod);
  const taxAmount = calculateTaxAmount(subtotal, shippingCost, country);
  const finalTotal = subtotal + shippingCost + taxAmount;
  const salesDiscountDetails = calculateSalesDiscountDetails(enrichedCartItems);

  return {
    totalItemsValue,
    productDiscount,
    salesDiscount,
    promoDiscount,
    totalDiscount,
    subtotal,
    shippingCost,
    taxAmount,
    finalTotal,
    salesDiscountDetails
  };
}

/**
 * Validate frontend calculation against server calculation
 */
export async function validatePriceCalculation(
  cartItems: CartItemWithProduct[],
  country: string,
  clientCalculation: {
    totalAmount: number;
    subtotalAmount: number;
    shippingAmount: number;
    discountAmount: number;
    taxAmount?: number;
  },
  promoCodes: PromoCode[] = [],
  shippingMethod?: string,
  tolerance: number = 0.01
): Promise<{
  isValid: boolean;
  serverCalculation: PriceCalculationResult;
  clientCalculation: typeof clientCalculation;
  differences?: {
    totalAmount?: number;
    subtotalAmount?: number;
    shippingAmount?: number;
    discountAmount?: number;
  };
}> {
  const serverCalculation = await calculateOrderTotal(
    cartItems,
    country,
    promoCodes,
    shippingMethod
  );

  const differences: any = {};
  let isValid = true;

  // Check total amount
  const totalDiff = Math.abs(serverCalculation.finalTotal - clientCalculation.totalAmount);
  if (totalDiff > tolerance) {
    differences.totalAmount = totalDiff;
    isValid = false;
  }

  // Check subtotal
  const subtotalDiff = Math.abs(serverCalculation.subtotal - clientCalculation.subtotalAmount);
  if (subtotalDiff > tolerance) {
    differences.subtotalAmount = subtotalDiff;
    isValid = false;
  }

  // Check shipping
  const shippingDiff = Math.abs(serverCalculation.shippingCost - clientCalculation.shippingAmount);
  if (shippingDiff > tolerance) {
    differences.shippingAmount = shippingDiff;
    isValid = false;
  }

  // Check discount
  const discountDiff = Math.abs(serverCalculation.totalDiscount - clientCalculation.discountAmount);
  if (discountDiff > tolerance) {
    differences.discountAmount = discountDiff;
    isValid = false;
  }

  return {
    isValid,
    serverCalculation,
    clientCalculation,
    ...(Object.keys(differences).length > 0 && { differences })
  };
}