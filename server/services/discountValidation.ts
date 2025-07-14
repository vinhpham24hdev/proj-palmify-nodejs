import { Discount } from '../../shared/schema';
import { discountsStorage } from '../storage/discounts';
import { productsStorage } from '../storage/products';

export interface CartItem {
  productId: number;
  quantity: number;
  price?: number;
}

export interface ValidationContext {
  customerId?: string;
  cartItems: CartItem[];
  cartTotal: number;
  shippingCountry?: string;
}

export interface ValidationResult {
  valid: boolean;
  message?: string;
  discount?: {
    id: number;
    code: string;
    type: string;
    value: number;
    appliesTo?: string;
    category?: string;
  };
  requirements?: string[];
}

export interface BatchValidationResult {
  valid: boolean;
  applicableDiscounts: Discount[];
  conflictingDiscounts: Discount[];
  invalidDiscounts: { code: string; message: string }[];
  combinabilityRules: {
    maxDiscountsPerOrder: number;
    allowMultipleAmountOff: boolean;
    allowMultipleBuyXGetY: boolean;
    allowMultipleFreeShipping: boolean;
  };
}

/**
 * Comprehensive discount validation service
 * Batch validation approach for multi-discount system
 */
export class DiscountValidationService {
  
  /**
   * Main batch validation entry point
   * Step 1: Get all discounts from codes and automatic IDs
   * Step 2: Validate all discounts together considering combinability rules
   * Throws error if validation fails
   */
  static async validateDiscountsBatch(
    discountCodes: string[],
    automaticDiscountIds: number[],
    context: ValidationContext
  ): Promise<BatchValidationResult> {
    try {
      // Step 1: Get all discounts first
      const allDiscounts = await this.getAllDiscounts(discountCodes, automaticDiscountIds);
      
      // Step 2: Get discount settings for combinability rules based on actual discounts
      const combinabilityRules = await this.getCombinabilityRules(allDiscounts.validDiscounts);
      
      // Step 3: Validate all discounts together - throws error if invalid
      return this.validateDiscountCombination(allDiscounts, combinabilityRules, context);
    } catch (error) {
      // Re-throw with clear error message
      throw new Error(error instanceof Error ? error.message : 'Discount validation failed');
    }
  }
  
  /**
   * Get all discounts from codes and automatic IDs
   */
  private static async getAllDiscounts(
    codes: string[],
    automaticIds: number[]
  ): Promise<{
    validDiscounts: Discount[];
    invalidCodes: { code: string; message: string }[];
  }> {
    const validDiscounts: Discount[] = [];
    const invalidCodes: { code: string; message: string }[] = [];
    
    // Get discounts from codes
    for (const code of codes) {
      const discount = await discountsStorage.getDiscountByCode(code);
      if (discount && discount.isActive) {
        validDiscounts.push(discount);
      } else {
        invalidCodes.push({ code, message: "Invalid or inactive discount code" });
      }
    }
    
    // Get automatic discounts by IDs
    for (const id of automaticIds) {
      const discount = await discountsStorage.getDiscount(id);
      if (discount && discount.isActive && (!discount.code || discount.code === '')) {
        validDiscounts.push(discount);
      } else {
        invalidCodes.push({ code: `AUTO_${id}`, message: "Invalid automatic discount" });
      }
    }
    
    return { validDiscounts, invalidCodes };
  }
  
  /**
   * Get combinability rules based on individual discount settings
   * Rule: Maximum one discount per category (4 total max)
   */
  private static async getCombinabilityRules(discounts: Discount[]) {
    // Fixed rules: one discount per category
    const rules = {
      maxDiscountsPerOrder: 4, // One from each category maximum
      allowMultipleAmountOff: false, // Only one amount_off_products
      allowMultipleBuyXGetY: false, // Only one buy_x_get_y
      allowMultipleFreeShipping: false, // Only one free_shipping
      allowMultipleAmountOffOrder: false // Only one amount_off_order
    };

    // Note: Individual combination settings determine if different categories can combine
    // but within each category, only one discount is allowed
    return rules;
  }
  
  /**
   * Validate discount combination based on individual discount settings
   * Rule: Maximum one discount per category (4 total max)
   * Throws error if conditions not met
   */
  private static async validateDiscountCombination(
    allDiscounts: { validDiscounts: Discount[]; invalidCodes: { code: string; message: string }[] },
    rules: any,
    context: ValidationContext
  ): Promise<BatchValidationResult> {
    const { validDiscounts, invalidCodes } = allDiscounts;
    
    // Throw error if any invalid codes
    if (invalidCodes.length > 0) {
      throw new Error(`Invalid discount codes: ${invalidCodes.map(c => c.code).join(', ')}`);
    }
    
    // Track one discount per category (max 4 total)
    const categorySlots = {
      amount_off_products: null as Discount | null,
      buy_x_get_y: null as Discount | null,
      amount_off_order: null as Discount | null,
      free_shipping: null as Discount | null
    };
    
    const applicableDiscounts: Discount[] = [];
    
    // Process each discount
    for (const discount of validDiscounts) {
      const category = discount.category as keyof typeof categorySlots;
      
      // Check if this category slot is already filled
      if (categorySlots[category] !== null) {
        throw new Error(`Only one ${category.replace(/_/g, ' ')} discount allowed per order`);
      }
      
      // Individual discount validation (includes customer usage limit check)
      const isValid = await this.validateIndividualDiscount(discount, context);
      if (!isValid) {
        throw new Error(`Discount ${discount.code || discount.name} validation failed`);
      }
      
      // Check if this discount can combine with others already selected
      for (const selectedDiscount of applicableDiscounts) {
        if (!this.canDiscountsCombine(discount, selectedDiscount)) {
          throw new Error(`Discount ${discount.code || discount.name} cannot be combined with ${selectedDiscount.code || selectedDiscount.name}`);
        }
      }
      
      // All validations passed - add to applicable discounts
      categorySlots[category] = discount;
      applicableDiscounts.push(discount);
    }
    
    // Empty discount array is valid (no discounts applied)
    // Only throw errors for actual validation failures
    
    return {
      valid: true,
      applicableDiscounts,
      conflictingDiscounts: [],
      invalidDiscounts: [],
      combinabilityRules: rules
    };
  }
  
  /**
   * Check if two discounts can combine based on their individual settings
   */
  private static canDiscountsCombine(discount1: Discount, discount2: Discount): boolean {
    // If either discount is not combinable, they can't combine
    if (!discount1.combinable || !discount2.combinable) {
      return false;
    }
    
    // Check specific combination rules based on categories
    const canCombine = this.checkCategoryCombination(discount1, discount2) && 
                      this.checkCategoryCombination(discount2, discount1);
    
    return canCombine;
  }
  
  /**
   * Check if discount1 can combine with discount2 based on discount1's settings
   */
  private static checkCategoryCombination(discount1: Discount, discount2: Discount): boolean {
    // Product discounts (amount_off_products) can combine if combineWithProductDiscounts is true
    if (discount2.category === 'amount_off_products' && !discount1.combineWithProductDiscounts) {
      return false;
    }
    
    // Order discounts (amount_off_order) can combine if combineWithOrderDiscounts is true
    if (discount2.category === 'amount_off_order' && !discount1.combineWithOrderDiscounts) {
      return false;
    }
    
    // Shipping discounts (free_shipping) can combine if combineWithShippingDiscounts is true
    if (discount2.category === 'free_shipping' && !discount1.combineWithShippingDiscounts) {
      return false;
    }
    
    // Buy X Get Y discounts can combine if combineWithProductDiscounts is true
    if (discount2.category === 'buy_x_get_y' && !discount1.combineWithProductDiscounts) {
      return false;
    }
    
    return true;
  }
  
  /**
   * Check if category allows multiple discounts
   */
  private static allowsMultipleForCategory(category: string, rules: any): boolean {
    switch (category) {
      case 'amount_off_products':
      case 'amount_off_order':
        return rules.allowMultipleAmountOff;
      case 'buy_x_get_y':
        return rules.allowMultipleBuyXGetY;
      case 'free_shipping':
        return rules.allowMultipleFreeShipping;
      default:
        return false;
    }
  }
  
  /**
   * Validate individual discount against context
   */
  private static async validateIndividualDiscount(
    discount: Discount,
    context: ValidationContext
  ): Promise<boolean> {
    // Basic date validation
    const now = new Date();
    if (discount.startsAt && new Date(discount.startsAt) > now) return false;
    if (discount.expiresAt && new Date(discount.expiresAt) < now) return false;
    
    // Customer usage limit validation
    if (context.customerId && discount.usageLimitPerCustomer) {
      const { discountsStorage } = await import('../storage/discounts');
      const customerUsageCount = await discountsStorage.getCustomerDiscountUsageCount(
        discount.id, 
        context.customerId
      );
      if (customerUsageCount >= discount.usageLimitPerCustomer) {
        return false; // Customer has already used this discount the maximum allowed times per customer
      }
    }
    
    // Type-specific validation
    switch (discount.category) {
      case 'amount_off_products':
        return this.validateAmountOffProductsLogic(discount, context);
      case 'buy_x_get_y':
        return this.validateBuyXGetYLogic(discount, context);
      case 'amount_off_order':
        return this.validateAmountOffOrderLogic(discount, context);
      case 'free_shipping':
        return this.validateFreeShippingLogic(discount, context);
      default:
        return true;
    }
  }
  
  /**
   * Legacy single discount validation (for backward compatibility)
   */
  static async validateDiscount(
    discountCode: string, 
    context: ValidationContext
  ): Promise<ValidationResult> {
    
    // Step 1: Basic validation
    const basicValidation = await this.performBasicValidation(discountCode);
    if (!basicValidation.valid || !basicValidation.discount) {
      return basicValidation;
    }

    const discount = basicValidation.discount;

    // Step 2: Type-specific validation
    switch (discount.category) {
      case 'amount_off_products':
        return this.validateAmountOffProducts(discount, context);
      
      case 'buy_x_get_y':
        return this.validateBuyXGetY(discount, context);
      
      case 'amount_off_order':
        return this.validateAmountOffOrder(discount, context);
      
      case 'free_shipping':
        return this.validateFreeShipping(discount, context);
      
      default:
        return this.createSuccessResult(discount);
    }
  }

  /**
   * Validation logic methods for different discount types
   */
  private static async validateAmountOffProductsLogic(discount: Discount, context: ValidationContext): Promise<boolean> {
    // Check minimum purchase amount
    if (discount.minimumPurchaseAmount && context.cartTotal < discount.minimumPurchaseAmount) {
      return false;
    }
    
    // Check specific products if appliesTo is "specific_products"
    if (discount.appliesTo === 'specific_products' && discount.specificProducts?.length) {
      const hasValidProduct = context.cartItems.some(item => 
        discount.specificProducts?.includes(item.productId)
      );
      if (!hasValidProduct) return false;
    }
    
    return true;
  }
  
  private static async validateBuyXGetYLogic(discount: Discount, context: ValidationContext): Promise<boolean> {
    // Check customer buys requirement (quantity or amount)
    if (discount.customerBuysValue && discount.customerBuys) {
      if (discount.customerBuys === "minimum_quantity") {
        // Check minimum quantity
        const totalQuantity = context.cartItems.reduce((sum, item) => sum + item.quantity, 0);
        if (totalQuantity < discount.customerBuysValue) {
          return false;
        }
      } else if (discount.customerBuys === "minimum_amount") {
        // Check minimum purchase amount
        if (context.cartTotal < discount.customerBuysValue) {
          return false;
        }
      }
    }
    
    // Check target products
    if (discount.customerGetsProducts?.length) {
      const hasTargetProduct = context.cartItems.some(item => 
        discount.customerGetsProducts?.includes(item.productId)
      );
      if (!hasTargetProduct) return false;
    }
    
    return true;
  }
  
  private static async validateAmountOffOrderLogic(discount: Discount, context: ValidationContext): Promise<boolean> {
    // Check minimum order amount
    if (discount.minimumPurchaseAmount && context.cartTotal < discount.minimumPurchaseAmount) {
      return false;
    }
    
    return true;
  }
  
  private static async validateFreeShippingLogic(discount: Discount, context: ValidationContext): Promise<boolean> {
    // Check minimum order amount
    if (discount.minimumPurchaseAmount && context.cartTotal < discount.minimumPurchaseAmount) {
      return false;
    }
    
    // Check shipping country restrictions
    if (discount.shippingCountries?.length && context.shippingCountry) {
      if (!discount.shippingCountries.includes(context.shippingCountry)) {
        return false;
      }
    }
    
    return true;
  }

  /**
   * Basic validation checks (applies to all discount types)
   */
  private static async performBasicValidation(discountCode: string): Promise<ValidationResult> {
    if (!discountCode?.trim()) {
      return this.createErrorResult("Discount code is required");
    }

    // Handle automatic discount codes (generated temporarily)
    if (discountCode.startsWith('AUTO_')) {
      const discountId = parseInt(discountCode.replace('AUTO_', ''));
      if (isNaN(discountId)) {
        return this.createErrorResult("Invalid automatic discount code");
      }
      
      // Find the automatic discount by ID
      const { discountsStorage } = await import('../storage/discounts');
      const discount = await discountsStorage.getDiscount(discountId);
      
      if (!discount || !discount.isActive || discount.code !== null) {
        return this.createErrorResult("Invalid automatic discount");
      }
      
      return this.createSuccessResult(discount);
    }

    const discount = await discountsStorage.getDiscountByCode(discountCode);
    if (!discount) {
      return this.createErrorResult("Invalid discount code");
    }

    if (!discount.isActive) {
      return this.createErrorResult("This discount code is no longer active");
    }

    const now = new Date();
    
    if (discount.startsAt && new Date(discount.startsAt) > now) {
      return this.createErrorResult("This discount code is not yet active");
    }

    if (discount.expiresAt && new Date(discount.expiresAt) < now) {
      return this.createErrorResult("This discount code has expired");
    }

    return {
      valid: true,
      discount: discount
    };
  }

  /**
   * Validate "Amount off products" discounts
   */
  private static async validateAmountOffProducts(
    discount: Discount, 
    context: ValidationContext
  ): Promise<ValidationResult> {
    
    const requirements: string[] = [];

    // Check minimum purchase amount
    if (discount.minimumOrderAmount && context.cartTotal < discount.minimumOrderAmount) {
      return this.createErrorResult(
        `Minimum order of $${discount.minimumOrderAmount} required for this discount`
      );
    }

    // Check product eligibility
    if (discount.appliesTo === 'specific_products' && discount.eligibleProductIds?.length) {
      const hasEligibleProducts = context.cartItems.some(item =>
        discount.eligibleProductIds?.includes(item.productId)
      );

      if (!hasEligibleProducts) {
        return this.createErrorResult(
          "This discount only applies to specific products not in your cart"
        );
      }

      requirements.push(`Applies to ${discount.eligibleProductIds.length} specific products`);
    }

    // Check collection eligibility
    if (discount.appliesTo === 'specific_collections' && discount.eligibleCollectionIds?.length) {
      const eligibleProducts = await this.getProductsInCollections(discount.eligibleCollectionIds);
      const hasEligibleProducts = context.cartItems.some(item =>
        eligibleProducts.includes(item.productId)
      );

      if (!hasEligibleProducts) {
        return this.createErrorResult(
          "This discount only applies to specific product collections not in your cart"
        );
      }

      requirements.push(`Applies to ${discount.eligibleCollectionIds.length} collections`);
    }

    // Add minimum amount requirement info
    if (discount.minimumOrderAmount) {
      requirements.push(`Minimum order: $${discount.minimumOrderAmount}`);
    }

    return this.createSuccessResult(discount, requirements);
  }

  /**
   * Validate "Buy X Get Y" discounts
   */
  private static async validateBuyXGetY(
    discount: Discount, 
    context: ValidationContext
  ): Promise<ValidationResult> {
    
    const requirements: string[] = [];

    // Check customer buys requirement (quantity or amount)
    if (discount.customerBuys && discount.customerBuysValue) {
      if (discount.customerBuys === 'minimum_quantity') {
        const totalQuantity = context.cartItems.reduce((sum, item) => sum + item.quantity, 0);
        
        if (totalQuantity < discount.customerBuysValue) {
          return this.createErrorResult(
            `You need to buy at least ${discount.customerBuysValue} items to use this discount`
          );
        }

        requirements.push(`Buy minimum ${discount.customerBuysValue} items`);
      } else if (discount.customerBuys === 'minimum_amount') {
        if (context.cartTotal < discount.customerBuysValue) {
          return this.createErrorResult(
            `You need to spend at least $${discount.customerBuysValue.toFixed(2)} to use this discount`
          );
        }

        requirements.push(`Minimum purchase: $${discount.customerBuysValue.toFixed(2)}`);
      }
    }

    // Check target product availability
    if (discount.customerGetsProductIds?.length) {
      const hasTargetProducts = context.cartItems.some(item =>
        discount.customerGetsProductIds?.includes(item.productId)
      );

      if (!hasTargetProducts) {
        return this.createErrorResult(
          "You need to add eligible products to your cart to receive the discount"
        );
      }

      requirements.push(`Get discount on ${discount.customerGetsProductIds.length} specific products`);
    }

    // Add discount value info
    if (discount.customerGets === 'percentage_off') {
      requirements.push(`Get ${discount.customerGetsValue}% off qualifying items`);
    } else if (discount.customerGets === 'amount_off') {
      requirements.push(`Get $${discount.customerGetsValue} off qualifying items`);
    } else if (discount.customerGets === 'free') {
      requirements.push(`Get qualifying items free`);
    }

    return this.createSuccessResult(discount, requirements);
  }

  /**
   * Validate "Amount off order" discounts
   */
  private static async validateAmountOffOrder(
    discount: Discount, 
    context: ValidationContext
  ): Promise<ValidationResult> {
    
    const requirements: string[] = [];

    // Check minimum order amount
    if (discount.minimumOrderAmount && context.cartTotal < discount.minimumOrderAmount) {
      return this.createErrorResult(
        `Minimum order of $${discount.minimumOrderAmount} required for this discount`
      );
    }

    // Add requirement info
    if (discount.minimumOrderAmount) {
      requirements.push(`Minimum order: $${discount.minimumOrderAmount}`);
    }

    if (discount.type === 'percentage') {
      requirements.push(`${discount.value}% off your entire order`);
    } else {
      requirements.push(`$${discount.value} off your entire order`);
    }

    return this.createSuccessResult(discount, requirements);
  }

  /**
   * Validate "Free shipping" discounts
   */
  private static async validateFreeShipping(
    discount: Discount, 
    context: ValidationContext
  ): Promise<ValidationResult> {
    
    const requirements: string[] = [];

    // Check minimum order amount for free shipping
    if (discount.minimumOrderAmount && context.cartTotal < discount.minimumOrderAmount) {
      return this.createErrorResult(
        `Minimum order of $${discount.minimumOrderAmount} required for free shipping`
      );
    }

    // Add requirement info
    if (discount.minimumOrderAmount) {
      requirements.push(`Minimum order: $${discount.minimumOrderAmount}`);
    }

    requirements.push('Free shipping on your order');

    return this.createSuccessResult(discount, requirements);
  }

  /**
   * Helper: Get products in specific collections
   */
  private static async getProductsInCollections(collectionIds: number[]): Promise<number[]> {
    try {
      // This would need to be implemented based on your collections-products relationship
      // For now, return empty array
      return [];
    } catch (error) {
      console.error('Error getting products in collections:', error);
      return [];
    }
  }

  /**
   * Helper: Create success result
   */
  private static createSuccessResult(discount: Discount, requirements?: string[]): ValidationResult {
    return {
      valid: true,
      discount: {
        id: discount.id,
        code: discount.code || '',
        type: discount.type,
        value: discount.value,
        appliesTo: discount.appliesTo,
        category: discount.category
      },
      requirements
    };
  }

  /**
   * Helper: Create error result
   */
  private static createErrorResult(message: string): ValidationResult {
    return {
      valid: false,
      message
    };
  }
}