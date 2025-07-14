import { discountsStorage } from "../storage/discounts";
import { marketsStorage } from "../storage/markets";
import { productsStorage } from "../storage/products";

// Import discount validation interfaces from discountValidation service
import type { 
  DiscountValidationContext, 
  AppliedDiscount, 
  IgnoredDiscount, 
  DiscountValidationResult, 
  CartItemWithProduct 
} from './discountValidation';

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
  // All discount information moved to validatedDiscounts
  validatedDiscounts: DiscountValidationResult;
}

// Interface removed - discount information now handled by validatedDiscounts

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
  type: "percentage" | "fixed";
  discount: number;
  isActive: boolean;
  minimumAmount?: number;
}

// Interface removed - discount information now handled by validatedDiscounts

// Interface removed - discount information now handled by validatedDiscounts

/**
 * Calculate total items value using original prices (compare prices when available)
 */
export function calculateTotalItemsValue(
  cartItems: CartItemWithProduct[],
): number {
  return cartItems.reduce((total, item) => {
    if (!item.product) return total;
    const originalPrice = item.product.comparePrice || item.product.price;
    return total + originalPrice * item.quantity;
  }, 0);
}

/**
 * Calculate product-level discounts (sale prices)
 */
export function calculateProductDiscount(
  cartItems: CartItemWithProduct[],
): number {
  return cartItems.reduce((total, item) => {
    if (!item.product || !item.product.comparePrice) return total;
    if (item.product.comparePrice > item.product.price) {
      const discount = item.product.comparePrice - item.product.price;
      return total + discount * item.quantity;
    }
    return total;
  }, 0);
}

// Function removed - now handled by discount validation service

/**
 * Calculate detailed sales discount information
 */
export function calculateSalesDiscountDetails(
  cartItems: CartItemWithProduct[],
) {
  let itemsOnSale = 0;
  let totalOriginalValue = 0;
  let totalDiscountValue = 0;

  cartItems.forEach((item) => {
    if (!item.product) return;

    const hasDiscount =
      item.product.comparePrice &&
      item.product.comparePrice > item.product.price;
    if (hasDiscount) {
      itemsOnSale += item.quantity;
      const originalPrice = item.product.comparePrice!;
      const discountPerItem = originalPrice - item.product.price;
      totalOriginalValue += originalPrice * item.quantity;
      totalDiscountValue += discountPerItem * item.quantity;
    }
  });

  const averageDiscountPercentage =
    totalOriginalValue > 0
      ? Math.round((totalDiscountValue / totalOriginalValue) * 100)
      : 0;

  return {
    itemsOnSale,
    totalSavings: totalDiscountValue,
    averageDiscountPercentage,
  };
}

/**
 * Calculate promo code discounts
 */
export function calculatePromoDiscount(
  cartItems: CartItemWithProduct[],
  promoCodes: string[] = [],
): number {
  // For now, return 0 as promo code calculation is handled in the new validation system
  // This function is kept for backward compatibility but actual discount calculation
  // is done through the processDiscountValidation function
  return 0;
}

/**
 * Calculate shipping cost based on market shipping methods
 * @param shippingMethodId - Specific shipping method ID to use for calculation
 * @param orderSubtotal - Order subtotal to check free shipping qualification
 * @param marketId - Market ID for direct market lookup (required)
 */
export async function calculateShippingCost(
  shippingMethodId?: string | number,
  orderSubtotal?: number,
  marketId?: string | number,
): Promise<number> {
  try {
    // Require marketId for shipping calculation
    if (!marketId) {
      console.log("No marketId provided, cannot calculate shipping cost");
      return 0;
    }

    // Get markets and their shipping methods
    const markets = await marketsStorage.getMarkets();
    const allShippingMethods = await marketsStorage.getMarketShippingMethods();

    // Find market by marketId
    const market = markets.find(
      (m: any) => m.id.toString() === marketId.toString(),
    );

    if (!market) {
      console.log(`No market found for marketId: ${marketId}`);
      return 0;
    }

    // Get shipping methods for this market
    const marketMethods = allShippingMethods.filter(
      (method: any) => method.marketId === market.id && method.isActive,
    );

    if (marketMethods.length === 0) {
      console.log(
        `No active shipping methods found for market: ${market.name}`,
      );
      return 0;
    }

    // If a specific shipping method ID is provided, find it by ID
    if (shippingMethodId) {
      const selectedMethod = marketMethods.find(
        (method: any) => method.id.toString() === shippingMethodId.toString(),
      );

      if (selectedMethod) {
        // Check if it's free shipping and if order qualifies
        if (selectedMethod.type === "free_shipping") {
          const minAmount = parseFloat(
            selectedMethod.minAmount?.toString() || "0",
          );
          if (orderSubtotal && orderSubtotal >= minAmount) {
            return 0; // Qualified for free shipping
          } else {
            // Find the cheapest non-free shipping method as fallback
            const fallbackMethods = marketMethods.filter(
              (method: any) =>
                method.type !== "free_shipping" && method.isActive,
            );
            if (fallbackMethods.length > 0) {
              const cheapestMethod = fallbackMethods.reduce(
                (min: any, current: any) =>
                  parseFloat(current.price) < parseFloat(min.price)
                    ? current
                    : min,
              );
              const fallbackPrice = parseFloat(
                cheapestMethod.price?.toString() || "0",
              );
              return fallbackPrice;
            } else {
              return 0; // No fallback available
            }
          }
        }
        const shippingPrice = parseFloat(
          selectedMethod.price?.toString() || "0",
        );
        return shippingPrice;
      } else {
      }
    }

    // If no specific shipping method ID is provided, don't calculate shipping costs
    // This prevents unexpected shipping charges when only viewing cart/price breakdown
    return 0;
  } catch (error) {
    console.error("Error calculating shipping cost:", error);
    return 0;
  }
}

/**
 * Calculate tax amount (placeholder for future tax integration)
 */
export function calculateTaxAmount(
  subtotal: number,
  shippingCost: number,
  marketId?: string | number,
): number {
  // Tax calculation would be implemented based on market-specific business rules
  // For now, return 0 as the current system doesn't include taxes
  return 0;
}

// Function removed - now handled by discount validation service

// Function removed - now handled by discount validation service

// Function removed - now handled by discount validation service

/**
 * Check if a discount qualifies for the current cart
 */
function checkDiscountQualification(
  cartItems: CartItemWithProduct[],
  discount: any,
): { qualifies: boolean; requirements: string[] } {
  const requirements: string[] = [];
  let qualifies = true;

  // Check minimum requirements
  const minimumRequirement = discount.minimumRequirement;
  const minimumAmount = discount.minimumAmount || 0;
  const minimumQuantity = discount.minimumQuantity || 0;

  const orderSubtotal = cartItems.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0,
  );
  const totalQuantity = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  if (minimumRequirement === "minimum_purchase_amount" && minimumAmount > 0) {
    requirements.push(`Minimum purchase amount: HK$${minimumAmount}`);
    if (orderSubtotal < minimumAmount) {
      qualifies = false;
    }
  }

  if (minimumRequirement === "minimum_quantity" && minimumQuantity > 0) {
    requirements.push(`Minimum quantity: ${minimumQuantity} items`);
    if (totalQuantity < minimumQuantity) {
      qualifies = false;
    }
  }

  // Check product/collection requirements
  if (discount.appliesTo === "specific_products" && discount.productIds) {
    const productIds = Array.isArray(discount.productIds)
      ? discount.productIds
      : Object.values(discount.productIds || {});
    const hasApplicableProducts = cartItems.some((item) =>
      productIds.includes(item.productId),
    );
    if (!hasApplicableProducts) {
      qualifies = false;
      requirements.push("Applies to specific products only");
    }
  }

  if (discount.appliesTo === "specific_collections" && discount.collectionIds) {
    const collectionIds = Array.isArray(discount.collectionIds)
      ? discount.collectionIds
      : Object.values(discount.collectionIds || {});
    // This would need product collection data to properly check
    requirements.push("Applies to specific collections only");
  }

  return { qualifies, requirements };
}

// Function removed - automatic discount handling moved to discount validation service



/**
 * Main function to calculate complete order pricing
 */
export async function calculateOrderTotal(
  cartItems: CartItemWithProduct[],
  promoCodes: string[] = [],
  shippingMethodId?: string | number,
  marketId?: string | number,
  selectedAutomaticDiscountIds: number[] = [],
  validationContext?: DiscountValidationContext
): Promise<PriceCalculationResult> {
  // Enrich cart items with product data
  const enrichedCartItems = await Promise.all(
    cartItems.map(async (item) => {
      if (!item.product) {
        const product = await productsStorage.getProduct(item.productId);
        return { ...item, product };
      }
      return item;
    }),
  );

  const totalItemsValue = calculateTotalItemsValue(enrichedCartItems);
  const productDiscount = calculateProductDiscount(enrichedCartItems);
  const salesDiscount = productDiscount; // Sales discount is same as product discount
  
  // All promo code and automatic discount processing is now handled by discount validation service
  const promoDiscount = 0; // Simplified - now handled by validatedDiscounts

  const totalDiscount = productDiscount + promoDiscount;
  const subtotal = totalItemsValue - totalDiscount;

  // Calculate shipping cost using marketId and shippingMethodId
  const shippingCost = await calculateShippingCost(
    shippingMethodId,
    subtotal,
    marketId,
  );
  const taxAmount = calculateTaxAmount(subtotal, shippingCost, marketId);
  const finalTotal = subtotal + shippingCost + taxAmount;
  const salesDiscountDetails = calculateSalesDiscountDetails(enrichedCartItems);

  // Process discount validation - always process to get proper discount information
  let validatedDiscounts: DiscountValidationResult;
  if (validationContext) {
    try {
      const { processDiscountValidation } = await import('./discountValidation');
      validatedDiscounts = await processDiscountValidation(
        enrichedCartItems,
        promoCodes,
        validationContext
      );
    } catch (discountError) {
      console.error("Error processing discount validation:", discountError);
      validatedDiscounts = {
        appliedDiscounts: [],
        ignoredDiscounts: []
      };
    }
  } else {
    // Default empty validation result when no context provided
    validatedDiscounts = {
      appliedDiscounts: [],
      ignoredDiscounts: []
    };
  }

  // Calculate free shipping qualification using market-based configuration
  let qualifiesForFreeShipping = false;
  let amountForFreeShipping = 0;
  let freeShippingSupported = false;

  if (subtotal > 0 && marketId) {
    try {
      const markets = await marketsStorage.getMarkets();
      const marketMethods = await marketsStorage.getMarketShippingMethods();

      // Find market by marketId
      const market = markets.find(
        (m: any) => m.id.toString() === marketId.toString(),
      );

      if (market) {
        // Get free shipping methods for this specific market
        const marketFreeShippingMethods = marketMethods.filter(
          (method) =>
            method.marketId === market.id &&
            method.type === "free_shipping" &&
            method.isActive &&
            method.minAmount &&
            method.minAmount > 0,
        );

        if (marketFreeShippingMethods.length > 0) {
          freeShippingSupported = true;
          const freeShippingThreshold = Math.min(
            ...marketFreeShippingMethods.map((method) => method.minAmount || 0),
          );

          qualifiesForFreeShipping = subtotal >= freeShippingThreshold;
          if (!qualifiesForFreeShipping) {
            amountForFreeShipping = freeShippingThreshold - subtotal;
          }

        }
      }
    } catch (error) {
      console.error("Error calculating free shipping qualification:", error);
    }
  }

  // Get currency symbol from market configuration
  let currencySymbol = "HK$"; // default
  if (marketId) {
    try {
      const markets = await marketsStorage.getMarkets();
      const market = markets.find(
        (m: any) => m.id.toString() === marketId.toString(),
      );
      if (market && market.currency) {
        currencySymbol = market.currency;
      }
    } catch (error) {
      // Use default currency
    }
  }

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
    salesDiscountDetails,
    validatedDiscounts,
    currency: currencySymbol,
    breakdown: {
      totalItemsValue,
      productDiscount,
      salesDiscount,
      promoDiscount,
      totalDiscount,
      subtotal,
      shippingCost,
      taxAmount,
      finalTotal,
    },
    display: {
      subtotal: `${currencySymbol}${subtotal.toFixed(2)}`,
      finalTotal: `${currencySymbol}${finalTotal.toFixed(2)}`,
      totalItemsValue: `${currencySymbol}${totalItemsValue.toFixed(2)}`,
      shippingCost:
        shippingCost > 0
          ? `${currencySymbol}${shippingCost.toFixed(2)}`
          : "Free",
      productDiscount:
        productDiscount > 0
          ? `-${currencySymbol}${productDiscount.toFixed(2)}`
          : null,
      promoDiscount:
        promoDiscount > 0
          ? `-${currencySymbol}${promoDiscount.toFixed(2)}`
          : null,
      totalDiscount:
        totalDiscount > 0
          ? `-${currencySymbol}${totalDiscount.toFixed(2)}`
          : null,
    },
    shipping: {
      qualifiesForFreeShipping,
      amountForFreeShipping: freeShippingSupported 
        ? (qualifiesForFreeShipping ? 0 : amountForFreeShipping) 
        : null,
      freeShippingSupported,
    },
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
  tolerance: number = 0.01,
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
    regionId,
  );

  const differences: any = {};
  let isValid = true;

  // Check total amount
  const totalDiff = Math.abs(
    serverCalculation.finalTotal - clientCalculation.totalAmount,
  );
  if (totalDiff > tolerance) {
    differences.totalAmount = totalDiff;
    isValid = false;
  }

  // Check subtotal
  const subtotalDiff = Math.abs(
    serverCalculation.subtotal - clientCalculation.subtotalAmount,
  );
  if (subtotalDiff > tolerance) {
    differences.subtotalAmount = subtotalDiff;
    isValid = false;
  }

  // Check shipping
  const shippingDiff = Math.abs(
    serverCalculation.shippingCost - clientCalculation.shippingAmount,
  );
  if (shippingDiff > tolerance) {
    differences.shippingAmount = shippingDiff;
    isValid = false;
  }

  // Check discount
  const discountDiff = Math.abs(
    serverCalculation.totalDiscount - clientCalculation.discountAmount,
  );
  if (discountDiff > tolerance) {
    differences.discountAmount = discountDiff;
    isValid = false;
  }

  return {
    isValid,
    serverCalculation,
    clientCalculation,
    ...(Object.keys(differences).length > 0 && { differences }),
  };
}
