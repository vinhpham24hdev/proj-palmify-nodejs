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
 * Calculate shipping cost by looking up shipping method directly by ID
 */
export async function calculateShippingCostById(
  shippingMethodId: string | number
): Promise<number> {
  try {
    console.log(`DEBUG SHIPPING - Looking up method ID: ${shippingMethodId}`);
    
    // Get shipping method directly by ID
    const allShippingMethods = await storage.getMarketShippingMethods();
    const shippingMethod = allShippingMethods.find((method: any) => 
      method.id.toString() === shippingMethodId.toString() && method.isActive
    );
    
    if (!shippingMethod) {
      console.log(`DEBUG SHIPPING - Method ID ${shippingMethodId} not found or inactive`);
      return 0;
    }
    
    console.log(`DEBUG SHIPPING - Found method: ${shippingMethod.name}, type: ${shippingMethod.type}, price: ${shippingMethod.price}`);
    
    const shippingPrice = parseFloat(shippingMethod.price?.toString() || '0');
    console.log(`DEBUG SHIPPING - Returning shipping price: ${shippingPrice}`);
    
    return shippingPrice;
  } catch (error) {
    console.error('Error calculating shipping cost by ID:', error);
    return 0;
  }
}

/**
 * Calculate shipping cost based on country and market shipping methods (legacy)
 * @param country - Country code (e.g., 'HK', 'US')
 * @param shippingMethodId - Specific shipping method ID to use for calculation
 * @param selectedRegion - Region name for market matching (legacy fallback)
 * @param orderSubtotal - Order subtotal to check free shipping qualification
 * @param marketId - Market ID for direct market lookup (preferred method)
 */
export async function calculateShippingCost(
  country: string, 
  shippingMethodId?: string | number,
  selectedRegion?: string,
  orderSubtotal?: number,
  marketId?: string | number
): Promise<number> {
  try {
    // Get markets and their shipping methods
    const markets = await storage.getMarkets();
    const allShippingMethods = await storage.getMarketShippingMethods();
    
    let market = null;
    
    // If marketId is provided, use it directly for market lookup
    if (marketId) {
      market = markets.find((m: any) => m.id.toString() === marketId.toString());
      if (market) {
        console.log(`Found market by marketId: ${market.name}`);
      }
    }
    
    // Fallback: Find market by country code if no marketId or market not found
    if (!market) {
      market = markets.find((m: any) => 
        m.countries && m.countries.includes(country)
      );
      if (market) {
        console.log(`Found market by country code: ${market.name}`);
      }
    }
    
    if (!market) {
      console.log(`No market found for country: ${country}, marketId: ${marketId}`);
      return 0;
    }
    
    // Get shipping methods for this market
    const marketMethods = allShippingMethods.filter((method: any) => 
      method.marketId === market.id && method.isActive
    );
    
    if (marketMethods.length === 0) {
      console.log(`No active shipping methods found for market: ${market.name}`);
      return 0;
    }
    
    // If a specific shipping method ID is provided, find it by ID
    if (shippingMethodId) {
      console.log(`DEBUG SHIPPING - Looking for method ID: ${shippingMethodId}`);
      console.log(`DEBUG SHIPPING - Available methods:`, marketMethods.map((m: any) => ({id: m.id, name: m.name, type: m.type, price: m.price})));
      
      const selectedMethod = marketMethods.find((method: any) => 
        method.id.toString() === shippingMethodId.toString()
      );
      
      if (selectedMethod) {
        console.log(`DEBUG SHIPPING - Found selected method:`, {id: selectedMethod.id, name: selectedMethod.name, type: selectedMethod.type, price: selectedMethod.price});
        
        // Check if it's free shipping and if order qualifies
        if (selectedMethod.type === 'free_shipping') {
          const minAmount = parseFloat(selectedMethod.minAmount?.toString() || '0');
          console.log(`DEBUG SHIPPING - Free shipping method, minAmount: ${minAmount}, orderSubtotal: ${orderSubtotal}`);
          if (orderSubtotal && orderSubtotal >= minAmount) {
            console.log(`DEBUG SHIPPING - Qualified for free shipping, returning 0`);
            return 0; // Qualified for free shipping
          } else {
            console.log(`DEBUG SHIPPING - Not qualified for free shipping, order amount too low`);
            // Find the cheapest non-free shipping method as fallback
            const fallbackMethods = marketMethods.filter((method: any) => 
              method.type !== 'free_shipping' && method.isActive
            );
            if (fallbackMethods.length > 0) {
              const cheapestMethod = fallbackMethods.reduce((min: any, current: any) => 
                parseFloat(current.price) < parseFloat(min.price) ? current : min
              );
              const fallbackPrice = parseFloat(cheapestMethod.price?.toString() || '0');
              console.log(`DEBUG SHIPPING - Using fallback method: ${cheapestMethod.name}, price: ${fallbackPrice}`);
              return fallbackPrice;
            } else {
              console.log(`DEBUG SHIPPING - No fallback methods available, returning 0`);
              return 0; // No fallback available
            }
          }
        }
        const shippingPrice = parseFloat(selectedMethod.price?.toString() || '0');
        console.log(`DEBUG SHIPPING - Returning shipping price: ${shippingPrice}`);
        return shippingPrice;
      } else {
        console.log(`DEBUG SHIPPING - Method ID ${shippingMethodId} not found in available methods`);
      }
    }
    
    // If no specific method selected, use the first non-free shipping method
    // or the cheapest method if all are free shipping
    const nonFreeMethod = marketMethods.find((method: any) => method.type !== 'free_shipping');
    if (nonFreeMethod) {
      return parseFloat(nonFreeMethod.price?.toString() || '0');
    }
    
    // If only free shipping methods available, check qualification
    const freeMethod = marketMethods[0];
    if (freeMethod && freeMethod.type === 'free_shipping') {
      const minAmount = parseFloat(freeMethod.minAmount?.toString() || '0');
      if (orderSubtotal && orderSubtotal >= minAmount) {
        return 0; // Qualified for free shipping
      } else {
        return parseFloat(freeMethod.price?.toString() || '0'); // Not qualified, use backup price
      }
    }
    
    return 0;
  } catch (error) {
    console.error('Error calculating shipping cost:', error);
    return 0;
  }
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
  shippingMethodId?: string | number,
  selectedRegion?: string,
  marketId?: string | number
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
  
  // Calculate shipping cost only if shipping method is selected (for checkout)
  // Use simplified shipping cost calculation based on method ID
  const shippingCost = shippingMethodId ? 
    await calculateShippingCostById(shippingMethodId) : 0;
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
  shippingMethodId?: string,
  selectedRegion?: string,
  regionId?: string | number,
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
    shippingMethodId,
    selectedRegion,
    regionId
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