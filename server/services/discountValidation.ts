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

/**
 * Comprehensive discount validation service
 * Validates discount codes based on their specific type and requirements
 */
export class DiscountValidationService {
  
  /**
   * Main validation entry point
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

    // Check minimum quantity requirement
    if (discount.customerBuys === 'minimum_quantity' && discount.customerBuysValue) {
      const totalQuantity = context.cartItems.reduce((sum, item) => sum + item.quantity, 0);
      
      if (totalQuantity < discount.customerBuysValue) {
        return this.createErrorResult(
          `You need to buy at least ${discount.customerBuysValue} items to use this discount`
        );
      }

      requirements.push(`Buy minimum ${discount.customerBuysValue} items`);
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