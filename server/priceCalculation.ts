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
  buyXGetYDiscount: number; // Buy X Get Y discount amount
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
  // Applied discounts for individual products
  appliedDiscounts: ProductDiscountResult[];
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

export interface BuyXGetYDiscount {
  id: number;
  code: string;
  category: string;
  customerBuys?: string;
  customerBuysValue?: number;
  customerGets?: string;
  customerGetsValue?: number;
  customerGetsProductIds?: number[];
  maxUsesPerOrder?: number;
  isActive: boolean;
}

export interface ProductDiscountResult {
  productId: number;
  originalPrice: number;
  discountedPrice: number;
  discountAmount: number;
  discountType: 'sale' | 'buy_x_get_y' | 'promo';
  discountName?: string;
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
 * Calculate Buy X Get Y discount for cart items
 */
export function calculateBuyXGetYDiscount(
  cartItems: CartItemWithProduct[], 
  buyXGetYDiscounts: BuyXGetYDiscount[]
): { discountAmount: number; appliedDiscounts: ProductDiscountResult[] } {
  let totalDiscountAmount = 0;
  const appliedDiscounts: ProductDiscountResult[] = [];

  for (const discount of buyXGetYDiscounts) {
    if (!discount.isActive) continue;

    // Check if customer meets the "buys" requirement
    let qualifiesForDiscount = false;
    
    if (discount.customerBuys === 'minimum_quantity') {
      const totalQuantity = cartItems.reduce((sum, item) => sum + item.quantity, 0);
      qualifiesForDiscount = totalQuantity >= (discount.customerBuysValue || 0);
    } else if (discount.customerBuys === 'minimum_amount') {
      const totalValue = calculateTotalItemsValue(cartItems);
      qualifiesForDiscount = totalValue >= (discount.customerBuysValue || 0);
    }

    if (!qualifiesForDiscount) continue;

    // Apply discount to "customer gets" products
    const targetProductIds = discount.customerGetsProductIds || [];
    
    for (const item of cartItems) {
      if (!item.product) continue;
      
      // Check if this product is eligible for the discount
      const isEligibleProduct = targetProductIds.length === 0 || targetProductIds.includes(item.productId);
      if (!isEligibleProduct) continue;

      let discountPerItem = 0;
      
      if (discount.customerGets === 'percentage_off') {
        discountPerItem = item.product.price * ((discount.customerGetsValue || 0) / 100);
      } else if (discount.customerGets === 'amount_off') {
        discountPerItem = Math.min(discount.customerGetsValue || 0, item.product.price);
      } else if (discount.customerGets === 'free') {
        // Free = 100% discount
        discountPerItem = item.product.price;
      }

      const itemDiscountAmount = discountPerItem * item.quantity;
      totalDiscountAmount += itemDiscountAmount;
      
      appliedDiscounts.push({
        productId: item.productId,
        originalPrice: item.product.price,
        discountedPrice: item.product.price - discountPerItem,
        discountAmount: discountPerItem,
        discountType: 'buy_x_get_y',
        discountName: discount.code
      });
    }
  }

  return { discountAmount: totalDiscountAmount, appliedDiscounts };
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

      
      const selectedMethod = marketMethods.find((method: any) => 
        method.id.toString() === shippingMethodId.toString()
      );
      
      if (selectedMethod) {

        
        // Check if it's free shipping and if order qualifies
        if (selectedMethod.type === 'free_shipping') {
          const minAmount = parseFloat(selectedMethod.minAmount?.toString() || '0');
          if (orderSubtotal && orderSubtotal >= minAmount) {
            return 0; // Qualified for free shipping
          } else {
            // Find the cheapest non-free shipping method as fallback
            const fallbackMethods = marketMethods.filter((method: any) => 
              method.type !== 'free_shipping' && method.isActive
            );
            if (fallbackMethods.length > 0) {
              const cheapestMethod = fallbackMethods.reduce((min: any, current: any) => 
                parseFloat(current.price) < parseFloat(min.price) ? current : min
              );
              const fallbackPrice = parseFloat(cheapestMethod.price?.toString() || '0');
              return fallbackPrice;
            } else {
              return 0; // No fallback available
            }
          }
        }
        const shippingPrice = parseFloat(selectedMethod.price?.toString() || '0');
        return shippingPrice;
      } else {
      }
    }
    
    // If no specific shipping method ID is provided, don't calculate shipping costs
    // This prevents unexpected shipping charges when only viewing cart/price breakdown
    return 0;
    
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
 * Calculate automatic amount off products discount
 */
function calculateAutomaticAmountOffProductsDiscount(cartItems: CartItemWithProduct[], discounts: any[]): number {
  if (!discounts.length) return 0;
  
  let totalDiscount = 0;
  
  for (const discount of discounts) {
    // Check if discount applies to products in cart
    const appliesTo = discount.appliesTo || 'all_products';
    const applicableItems = cartItems.filter(item => {
      if (appliesTo === 'all_products') return true;
      if (appliesTo === 'specific_products') {
        const productIds = Array.isArray(discount.productIds) ? discount.productIds : 
          (discount.productIds ? Object.values(discount.productIds) : []);
        return productIds.includes(item.productId);
      }
      if (appliesTo === 'specific_collections') {
        const collections = Array.isArray(discount.collectionIds) ? discount.collectionIds : 
          (discount.collectionIds ? Object.values(discount.collectionIds) : []);
        return collections.some((collection: any) => item.product?.collections?.includes(collection));
      }
      return false;
    });
    
    if (applicableItems.length === 0) continue;
    
    // Calculate discount value
    const discountType = discount.type || 'fixed_amount';
    const discountValue = discount.value || 0;
    
    for (const item of applicableItems) {
      const itemSubtotal = item.product.price * item.quantity;
      let itemDiscount = 0;
      
      if (discountType === 'fixed_amount') {
        itemDiscount = Math.min(discountValue, itemSubtotal);
      } else if (discountType === 'percentage') {
        itemDiscount = itemSubtotal * (discountValue / 100);
      }
      
      totalDiscount += itemDiscount;
    }
  }
  
  return totalDiscount;
}

/**
 * Calculate automatic amount off order discount
 */
function calculateAutomaticAmountOffOrderDiscount(cartItems: CartItemWithProduct[], discounts: any[]): number {
  if (!discounts.length) return 0;
  
  let totalDiscount = 0;
  const orderSubtotal = cartItems.reduce((sum, item) => sum + (item.product.price * item.quantity), 0);
  
  for (const discount of discounts) {
    // Check minimum requirements
    const minimumRequirement = discount.minimumRequirement;
    const minimumAmount = discount.minimumAmount || 0;
    const minimumQuantity = discount.minimumQuantity || 0;
    
    let qualifies = true;
    
    if (minimumRequirement === 'minimum_purchase_amount' && orderSubtotal < minimumAmount) {
      qualifies = false;
    }
    
    if (minimumRequirement === 'minimum_quantity' && cartItems.reduce((sum, item) => sum + item.quantity, 0) < minimumQuantity) {
      qualifies = false;
    }
    
    if (!qualifies) continue;
    
    // Calculate discount value
    const discountType = discount.type || 'fixed_amount';
    const discountValue = discount.value || 0;
    
    let orderDiscount = 0;
    
    if (discountType === 'fixed_amount') {
      orderDiscount = Math.min(discountValue, orderSubtotal);
    } else if (discountType === 'percentage') {
      orderDiscount = orderSubtotal * (discountValue / 100);
    }
    
    totalDiscount += orderDiscount;
  }
  
  return totalDiscount;
}

/**
 * Calculate automatic free shipping discount
 */
function calculateAutomaticFreeShippingDiscount(cartItems: CartItemWithProduct[], discounts: any[]): number {
  // Free shipping discounts don't directly reduce the order total
  // They affect shipping calculation, which is handled elsewhere
  // For now, return 0 as this affects shipping cost calculation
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
  
  // Get ALL active automatic discounts from database (all categories)
  console.log("Fetching automatic discounts from database...");
  const allDiscounts = await storage.getDiscounts();
  
  // Get all automatic discounts (where code is null) for all categories
  const automaticDiscounts = allDiscounts
    .filter(discount => 
      discount.isActive && 
      !discount.code // automatic discounts don't have a code
    );
  
  console.log(`Found ${automaticDiscounts.length} automatic discounts across all categories`);
  
  // Get promo code discounts for all categories
  const promoCodeDiscounts = allDiscounts
    .filter(discount => 
      discount.isActive && 
      discount.code && // promo code discounts have a code
      promoCodes.some(promo => promo.code === discount.code)
    );
  
  console.log(`Found ${promoCodeDiscounts.length} promo code discounts across all categories`);
  
  // Combine automatic and promo code discounts
  const allActiveDiscounts = [...automaticDiscounts, ...promoCodeDiscounts];
  
  // Process Buy X Get Y discounts (automatic + promo codes)
  const buyXGetYDiscounts = allActiveDiscounts
    .filter(discount => discount.category === 'buy_x_get_y')
    .map(discount => ({
      id: discount.id,
      code: discount.code || '',
      category: discount.category,
      customerBuys: discount.customerBuys || '',
      customerBuysValue: discount.customerBuysValue || 0,
      customerGets: discount.customerGets || '',
      customerGetsValue: discount.customerGetsValue || 0,
      customerGetsProductIds: Array.isArray(discount.customerGetsProductIds) ? discount.customerGetsProductIds : (discount.customerGetsProductIds ? Object.values(discount.customerGetsProductIds) : []),
      maxUsesPerOrder: discount.maxUsesPerOrder || 0,
      isActive: discount.isActive || false
    }));
  
  console.log(`Processing ${buyXGetYDiscounts.length} Buy X Get Y discounts (automatic + promo codes)`);
  
  // Calculate Buy X Get Y discounts
  const { discountAmount: buyXGetYDiscount, appliedDiscounts } = calculateBuyXGetYDiscount(enrichedCartItems, buyXGetYDiscounts);
  
  // Process other automatic discount types
  const automaticAmountOffProducts = allActiveDiscounts.filter(discount => discount.category === 'amount_off_products');
  const automaticAmountOffOrder = allActiveDiscounts.filter(discount => discount.category === 'amount_off_order');
  const automaticFreeShipping = allActiveDiscounts.filter(discount => discount.category === 'free_shipping');
  
  console.log(`Processing ${automaticAmountOffProducts.length} amount_off_products discounts (automatic + promo codes)`);
  console.log(`Processing ${automaticAmountOffOrder.length} amount_off_order discounts (automatic + promo codes)`);
  console.log(`Processing ${automaticFreeShipping.length} free_shipping discounts (automatic + promo codes)`);
  
  // Calculate automatic discounts for different categories
  const automaticAmountOffProductsDiscount = calculateAutomaticAmountOffProductsDiscount(enrichedCartItems, automaticAmountOffProducts);
  const automaticAmountOffOrderDiscount = calculateAutomaticAmountOffOrderDiscount(enrichedCartItems, automaticAmountOffOrder);
  const automaticFreeShippingDiscount = calculateAutomaticFreeShippingDiscount(enrichedCartItems, automaticFreeShipping);
  
  const totalDiscount = productDiscount + promoDiscount + buyXGetYDiscount + automaticAmountOffProductsDiscount + automaticAmountOffOrderDiscount + automaticFreeShippingDiscount;
  const subtotal = totalItemsValue - totalDiscount;
  
  // Calculate shipping cost using the same approach as /api/shop/calculate-price
  const shippingCost = await calculateShippingCost(
    country,
    shippingMethodId,
    selectedRegion,
    subtotal,
    marketId
  );
  const taxAmount = calculateTaxAmount(subtotal, shippingCost, country);
  const finalTotal = subtotal + shippingCost + taxAmount;
  const salesDiscountDetails = calculateSalesDiscountDetails(enrichedCartItems);

  return {
    totalItemsValue,
    productDiscount,
    salesDiscount,
    promoDiscount,
    buyXGetYDiscount,
    totalDiscount,
    subtotal,
    shippingCost,
    taxAmount,
    finalTotal,
    salesDiscountDetails,
    appliedDiscounts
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

