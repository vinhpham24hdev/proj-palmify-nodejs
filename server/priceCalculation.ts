import { discountsStorage } from "./storage/discounts";
import { marketsStorage } from "./storage/markets";
import { productsStorage } from "./storage/products";

// Discount validation interfaces
export interface DiscountValidationContext {
  customerId?: string;
  cartItems: Array<{
    productId: number;
    quantity: number;
    price: number;
  }>;
  cartTotal: number;
  shippingCountry?: string;
}

export interface AppliedDiscount {
  id?: number;
  code: string;
  type: 'percentage' | 'fixed_amount' | 'free_shipping' | 'buy_x_get_y';
  value: number;
  combinable: boolean;
  description: string;
  discountAmount?: number;
}

export interface IgnoredDiscount {
  code: string;
  reason: string;
}

export interface DiscountValidationResult {
  appliedDiscounts: AppliedDiscount[];
  ignoredDiscounts: IgnoredDiscount[];
}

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
  // Available automatic discounts for user selection
  availableAutomaticDiscounts?: AutomaticDiscountResult[];
  // Discount validation results
  validatedDiscounts?: DiscountValidationResult;
}

export interface AutomaticDiscountResult {
  id: number;
  title: string;
  code?: string;
  category: string;
  type: string;
  value: number;
  discountAmount: number;
  description: string;
  qualifies: boolean;
  requirements?: string[];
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
  type: "percentage" | "fixed";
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
  discountType: "sale" | "buy_x_get_y" | "promo";
  discountName?: string;
}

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

/**
 * Calculate Buy X Get Y discount for cart items
 */
export function calculateBuyXGetYDiscount(
  cartItems: CartItemWithProduct[],
  buyXGetYDiscounts: BuyXGetYDiscount[],
): { discountAmount: number; appliedDiscounts: ProductDiscountResult[] } {
  let totalDiscountAmount = 0;
  const appliedDiscounts: ProductDiscountResult[] = [];

  for (const discount of buyXGetYDiscounts) {
    if (!discount.isActive) continue;

    // Check if customer meets the "buys" requirement
    let qualifiesForDiscount = false;

    if (discount.customerBuys === "minimum_quantity") {
      const totalQuantity = cartItems.reduce(
        (sum, item) => sum + item.quantity,
        0,
      );
      qualifiesForDiscount = totalQuantity >= (discount.customerBuysValue || 0);
    } else if (discount.customerBuys === "minimum_amount") {
      const totalValue = calculateTotalItemsValue(cartItems);
      qualifiesForDiscount = totalValue >= (discount.customerBuysValue || 0);
    }

    if (!qualifiesForDiscount) continue;

    // Apply discount to "customer gets" products
    const targetProductIds = discount.customerGetsProductIds || [];

    for (const item of cartItems) {
      if (!item.product) continue;

      // Check if this product is eligible for the discount
      const isEligibleProduct =
        targetProductIds.length === 0 ||
        targetProductIds.includes(item.productId);
      if (!isEligibleProduct) continue;

      let discountPerItem = 0;

      if (discount.customerGets === "percentage_off") {
        discountPerItem =
          item.product.price * ((discount.customerGetsValue || 0) / 100);
      } else if (discount.customerGets === "amount_off") {
        discountPerItem = Math.min(
          discount.customerGetsValue || 0,
          item.product.price,
        );
      } else if (discount.customerGets === "free") {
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
        discountType: "buy_x_get_y",
        discountName: discount.code,
      });
    }
  }

  return { discountAmount: totalDiscountAmount, appliedDiscounts };
}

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
  promoCodes: PromoCode[] = [],
): number {
  const subtotal =
    calculateTotalItemsValue(cartItems) - calculateProductDiscount(cartItems);

  // Ensure promoCodes is an array
  if (!promoCodes) {
    return 0;
  }

  const codesArray = Array.isArray(promoCodes) ? promoCodes : [];

  if (codesArray.length === 0) {
    return 0;
  }

  return codesArray.reduce((total, promo) => {
    if (!promo.isActive) return total;

    // Check minimum amount requirement
    if (promo.minimumAmount && subtotal < promo.minimumAmount) {
      return total;
    }

    if (promo.type === "percentage") {
      return total + (subtotal * promo.discount) / 100;
    } else {
      return total + promo.discount;
    }
  }, 0);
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

/**
 * Calculate automatic amount off products discount
 */
function calculateAutomaticAmountOffProductsDiscount(
  cartItems: CartItemWithProduct[],
  discounts: any[],
): number {
  if (!discounts.length) return 0;

  let totalDiscount = 0;

  for (const discount of discounts) {
    // Check if discount applies to products in cart
    const appliesTo = discount.appliesTo || "all_products";
    const applicableItems = cartItems.filter((item) => {
      if (appliesTo === "all_products") return true;
      if (appliesTo === "specific_products") {
        const productIds = Array.isArray(discount.productIds)
          ? discount.productIds
          : discount.productIds
            ? Object.values(discount.productIds)
            : [];
        return productIds.includes(item.productId);
      }
      if (appliesTo === "specific_collections") {
        const collections = Array.isArray(discount.collectionIds)
          ? discount.collectionIds
          : discount.collectionIds
            ? Object.values(discount.collectionIds)
            : [];
        return collections.some((collection: any) =>
          item.product?.collections?.includes(collection),
        );
      }
      return false;
    });

    if (applicableItems.length === 0) continue;

    // Calculate discount value
    const discountType = discount.type || "fixed_amount";
    const discountValue = discount.value || 0;

    for (const item of applicableItems) {
      const itemSubtotal = item.product.price * item.quantity;
      let itemDiscount = 0;

      if (discountType === "fixed_amount") {
        itemDiscount = Math.min(discountValue, itemSubtotal);
      } else if (discountType === "percentage") {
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
function calculateAutomaticAmountOffOrderDiscount(
  cartItems: CartItemWithProduct[],
  discounts: any[],
): number {
  if (!discounts.length) return 0;

  let totalDiscount = 0;
  const orderSubtotal = cartItems.reduce(
    (sum, item) => sum + item.product.price * item.quantity,
    0,
  );

  for (const discount of discounts) {
    // Check minimum requirements
    const minimumRequirement = discount.minimumRequirement;
    const minimumAmount = discount.minimumAmount || 0;
    const minimumQuantity = discount.minimumQuantity || 0;

    let qualifies = true;

    if (
      minimumRequirement === "minimum_purchase_amount" &&
      orderSubtotal < minimumAmount
    ) {
      qualifies = false;
    }

    if (
      minimumRequirement === "minimum_quantity" &&
      cartItems.reduce((sum, item) => sum + item.quantity, 0) < minimumQuantity
    ) {
      qualifies = false;
    }

    if (!qualifies) continue;

    // Calculate discount value
    const discountType = discount.type || "fixed_amount";
    const discountValue = discount.value || 0;

    let orderDiscount = 0;

    if (discountType === "fixed_amount") {
      orderDiscount = Math.min(discountValue, orderSubtotal);
    } else if (discountType === "percentage") {
      orderDiscount = orderSubtotal * (discountValue / 100);
    }

    totalDiscount += orderDiscount;
  }

  return totalDiscount;
}

/**
 * Calculate automatic free shipping discount
 */
function calculateAutomaticFreeShippingDiscount(
  cartItems: CartItemWithProduct[],
  discounts: any[],
): number {
  // Free shipping discounts don't directly reduce the order total
  // They affect shipping calculation, which is handled elsewhere
  // For now, return 0 as this affects shipping cost calculation
  return 0;
}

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

/**
 * Get available automatic discounts for user selection
 */
export async function getAvailableAutomaticDiscounts(
  cartItems: CartItemWithProduct[],
): Promise<AutomaticDiscountResult[]> {
  const automaticDiscounts = await discountsStorage.getActiveAutomaticDiscounts();
  const availableDiscounts: AutomaticDiscountResult[] = [];

  for (const discount of automaticDiscounts) {
    const { qualifies, requirements } = checkDiscountQualification(
      cartItems,
      discount,
    );

    // Calculate potential discount amount
    let discountAmount = 0;
    let description = "";

    if (discount.category === "amount_off_products") {
      const applicableItems = cartItems.filter((item) => {
        if (discount.appliesTo === "all_products") return true;
        if (discount.appliesTo === "specific_products") {
          if (!discount.productIds) return false;

          let productIds: number[] = [];
          try {
            if (Array.isArray(discount.productIds)) {
              productIds = discount.productIds;
            } else if (
              discount.productIds &&
              typeof discount.productIds === "object"
            ) {
              productIds = Object.values(discount.productIds);
            }
          } catch (e) {
            console.error(
              "Error processing productIds for discount",
              discount.id,
              ":",
              e,
            );
            return false;
          }

          return productIds.includes(item.productId);
        }
        return false;
      });

      for (const item of applicableItems) {
        const itemSubtotal = item.product.price * item.quantity;
        if (discount.type === "fixed_amount") {
          discountAmount += Math.min(discount.value, itemSubtotal);
        } else if (discount.type === "percentage") {
          discountAmount += itemSubtotal * (discount.value / 100);
        }
      }

      description =
        discount.type === "percentage"
          ? `${discount.value}% off products`
          : `HK$${discount.value} off products`;
    } else if (discount.category === "amount_off_order") {
      const orderSubtotal = cartItems.reduce(
        (sum, item) => sum + item.product.price * item.quantity,
        0,
      );

      if (discount.type === "fixed_amount") {
        discountAmount = Math.min(discount.value, orderSubtotal);
      } else if (discount.type === "percentage") {
        discountAmount = orderSubtotal * (discount.value / 100);
      }

      description =
        discount.type === "percentage"
          ? `${discount.value}% off order`
          : `HK$${discount.value} off order`;
    } else if (discount.category === "buy_x_get_y") {
      // Simplified Buy X Get Y calculation for display
      description = `Buy ${discount.customerBuysValue} get ${discount.customerGetsValue} free`;
      // Calculate actual discount would require more complex logic
      discountAmount = 0; // Placeholder for now
    } else if (discount.category === "free_shipping") {
      description = "Free shipping";
      discountAmount = 0; // Affects shipping, not order total
    }

    availableDiscounts.push({
      id: discount.id,
      title: discount.title || discount.code || `${discount.category} discount`,
      code: discount.code,
      category: discount.category,
      type: discount.type,
      value: discount.value,
      discountAmount: Math.round(discountAmount * 100) / 100,
      description,
      qualifies,
      requirements,
    });
  }

  return availableDiscounts;
}

/**
 * Process and validate discount codes with automatic discount detection
 */
export async function processDiscountValidation(
  cartItems: CartItemWithProduct[],
  promoCodes: string[] = [],
  validationContext: DiscountValidationContext
): Promise<DiscountValidationResult> {
  let appliedDiscounts: AppliedDiscount[] = [];
  let ignoredDiscounts: IgnoredDiscount[] = [];

  // Process promo codes
  if (promoCodes.length > 0) {
    const promoCodeStrings = promoCodes.filter(Boolean);

    if (promoCodeStrings.length > 0) {
      const { NewDiscountValidationService } = await import('./services/newDiscountValidation');
      const promoResult = await NewDiscountValidationService.validateDiscounts(
        promoCodeStrings, 
        validationContext
      );

      appliedDiscounts = [...appliedDiscounts, ...promoResult.appliedDiscounts];
      ignoredDiscounts = [...ignoredDiscounts, ...promoResult.ignoredDiscounts];
    }
  }

  // Find and process automatic discounts
  const automaticDiscounts = await discountsStorage.getActiveAutomaticDiscounts();
  const eligibleAutomaticDiscounts = automaticDiscounts.filter((discount) => {
    // Check if discount applies to current cart
    if (discount.category === 'amount_off_products') {
      const appliesTo = discount.appliesTo || 'all_products';
      if (appliesTo === 'all_products') return true;
      if (appliesTo === 'specific_products' && discount.productIds) {
        const productIds = Array.isArray(discount.productIds) 
          ? discount.productIds 
          : Object.values(discount.productIds || {});
        return cartItems.some(item => productIds.includes(item.productId));
      }
    }
    return discount.category === 'amount_off_order' || 
           discount.category === 'free_shipping' || 
           discount.category === 'buy_x_get_y';
  });

  // Process automatic discounts
  if (eligibleAutomaticDiscounts.length > 0) {
    const automaticCodes = eligibleAutomaticDiscounts.map(d => d.code).filter(Boolean);
    
    if (automaticCodes.length > 0) {
      const { NewDiscountValidationService } = await import('./services/newDiscountValidation');
      const automaticResult = await NewDiscountValidationService.validateDiscounts(
        automaticCodes, 
        validationContext
      );

      // Merge automatic discounts with promo code discounts
      appliedDiscounts = [...appliedDiscounts, ...automaticResult.appliedDiscounts];
      ignoredDiscounts = [...ignoredDiscounts, ...automaticResult.ignoredDiscounts];
    }
  }

  return {
    appliedDiscounts,
    ignoredDiscounts
  };
}

/**
 * Main function to calculate complete order pricing
 */
export async function calculateOrderTotal(
  cartItems: CartItemWithProduct[],
  promoCodes: PromoCode[] | string[] = [],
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
  // Ensure promoCodes is properly handled
  const codesArray = Array.isArray(promoCodes) ? promoCodes : [];
  const promoDiscount = calculatePromoDiscount(enrichedCartItems, codesArray);

  // Get selected automatic discounts (if any selected)
  let selectedAutomaticDiscounts: any[] = [];
  if (selectedAutomaticDiscountIds.length > 0) {
    const automaticDiscounts = await discountsStorage.getActiveAutomaticDiscounts();
    selectedAutomaticDiscounts = automaticDiscounts.filter((discount) =>
      selectedAutomaticDiscountIds.includes(discount.id),
    );
    console.log(
      `Found ${selectedAutomaticDiscounts.length} selected automatic discounts`,
    );
  }

  // Get promo code discounts (if any promo codes provided)
  let promoCodeDiscounts: any[] = [];
  if (promoCodes.length > 0) {
    const allDiscounts = await discountsStorage.getDiscounts();
    promoCodeDiscounts = allDiscounts.filter(
      (discount) =>
        discount.isActive &&
        discount.code && // promo code discounts have a code
        promoCodes.some((promo) => promo.code === discount.code),
    );
  }

  console.log(
    `Found ${promoCodeDiscounts.length} promo code discounts, ${selectedAutomaticDiscounts.length} selected automatic discounts`,
  );

  // Combine selected automatic and promo code discounts
  const allActiveDiscounts = [
    ...selectedAutomaticDiscounts,
    ...promoCodeDiscounts,
  ];

  // Only calculate discounts when explicitly requested
  let buyXGetYDiscount = 0;
  let appliedDiscounts: ProductDiscountResult[] = [];
  let automaticAmountOffProductsDiscount = 0;
  let automaticAmountOffOrderDiscount = 0;
  let automaticFreeShippingDiscount = 0;

  // Process discounts only if explicitly selected or promo codes provided
  if (allActiveDiscounts.length > 0) {
    // Process Buy X Get Y discounts
    const buyXGetYDiscounts = allActiveDiscounts
      .filter((discount) => discount.category === "buy_x_get_y")
      .map((discount) => ({
        id: discount.id,
        code: discount.code || "",
        category: discount.category,
        customerBuys: discount.customerBuys || "",
        customerBuysValue: discount.customerBuysValue || 0,
        customerGets: discount.customerGets || "",
        customerGetsValue: discount.customerGetsValue || 0,
        customerGetsProductIds: Array.isArray(discount.customerGetsProductIds)
          ? discount.customerGetsProductIds
          : discount.customerGetsProductIds
            ? Object.values(discount.customerGetsProductIds)
            : [],
        maxUsesPerOrder: discount.maxUsesPerOrder || 0,
        isActive: discount.isActive || false,
      }));

    if (buyXGetYDiscounts.length > 0) {
      const result = calculateBuyXGetYDiscount(enrichedCartItems, buyXGetYDiscounts);
      buyXGetYDiscount = result.discountAmount;
      appliedDiscounts = result.appliedDiscounts;
    }

    // Process other discount categories
    const automaticAmountOffProducts = allActiveDiscounts.filter(
      (discount) => discount.category === "amount_off_products",
    );
    const automaticAmountOffOrder = allActiveDiscounts.filter(
      (discount) => discount.category === "amount_off_order",
    );
    const automaticFreeShipping = allActiveDiscounts.filter(
      (discount) => discount.category === "free_shipping",
    );

    automaticAmountOffProductsDiscount = calculateAutomaticAmountOffProductsDiscount(
      enrichedCartItems,
      automaticAmountOffProducts,
    );
    automaticAmountOffOrderDiscount = calculateAutomaticAmountOffOrderDiscount(
      enrichedCartItems,
      automaticAmountOffOrder,
    );
    automaticFreeShippingDiscount = calculateAutomaticFreeShippingDiscount(
      enrichedCartItems,
      automaticFreeShipping,
    );
  }

  const totalDiscount =
    productDiscount +
    promoDiscount +
    buyXGetYDiscount +
    automaticAmountOffProductsDiscount +
    automaticAmountOffOrderDiscount +
    automaticFreeShippingDiscount;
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

  // Process discount validation if context is provided
  let validatedDiscounts: DiscountValidationResult | undefined;
  if (validationContext) {
    try {
      // Extract promo codes from different formats
      const promoCodeStrings = promoCodes.map(p => 
        typeof p === 'string' ? p : (p as PromoCode).code || ''
      ).filter(Boolean);
      
      validatedDiscounts = await processDiscountValidation(
        enrichedCartItems,
        promoCodeStrings,
        validationContext
      );
    } catch (discountError) {
      console.error("Error processing discount validation:", discountError);
      validatedDiscounts = {
        appliedDiscounts: [],
        ignoredDiscounts: []
      };
    }
  }

  // Get available automatic discounts for user selection (only if no automatic discounts selected)
  let availableAutomaticDiscounts: AutomaticDiscountResult[] = [];
  if (selectedAutomaticDiscountIds.length === 0) {
    try {
      availableAutomaticDiscounts =
        await getAvailableAutomaticDiscounts(enrichedCartItems);
    } catch (discountError) {
      console.error(
        "Error fetching available automatic discounts:",
        discountError,
      );
      availableAutomaticDiscounts = [];
    }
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
    buyXGetYDiscount,
    totalDiscount,
    subtotal,
    shippingCost,
    taxAmount,
    finalTotal,
    salesDiscountDetails,
    appliedDiscounts,
    availableAutomaticDiscounts,
    validatedDiscounts,
    currency: currencySymbol,
    breakdown: {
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
      buyXGetYDiscount:
        buyXGetYDiscount > 0
          ? `-${currencySymbol}${buyXGetYDiscount.toFixed(2)}`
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
