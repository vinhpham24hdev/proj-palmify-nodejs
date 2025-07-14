import { discountsStorage } from '../storage/discounts';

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

interface ValidatedDiscount {
  id: number;
  code: string;
  type: string;
  value: number;
  combinable: boolean;
  description: string;
  discountAmount: number; // Calculated discount value for this cart
  appliesTo?: string;
  category: string;
}

/**
 * Clean discount validation service
 * Step 1: Validate individual discount codes
 * Step 2: Apply combinability rules and select best discounts
 */
export class NewDiscountValidationService {
  
  /**
   * Main validation entry point
   * Returns appliedDiscounts and ignoredDiscounts with reasons
   */
  static async validateDiscounts(
    codes: string[] = [],
    context: ValidationContext
  ): Promise<{
    appliedDiscounts: Array<{
      code: string;
      type: string;
      value: number;
      combinable: boolean;
      description: string;
    }>;
    ignoredDiscounts: Array<{
      code: string;
      reason: string;
    }>;
  }> {
    
    // Step 1: Validate all discount codes
    const validatedDiscounts = await this.validateDiscountCodes(codes, context);
    
    // Step 2: Apply combinability rules and select best discounts
    const result = this.selectBestDiscounts(validatedDiscounts);
    
    return result;
  }

  /**
   * Step 1: Validate Discount Codes
   * For each submitted code:
   * - Check if it exists in database
   * - Check if active and not expired
   * - Check usage limits
   * - Check if it applies to the current cart
   */
  private static async validateDiscountCodes(
    codes: string[],
    context: ValidationContext
  ): Promise<ValidatedDiscount[]> {
    const validatedDiscounts: ValidatedDiscount[] = [];

    for (const code of codes) {
      try {
        // Check if discount exists and is active
        const discount = await discountsStorage.getDiscountByCode(code);
        if (!discount) {
          continue; // Skip invalid codes
        }

        if (!discount.isActive) {
          continue; // Skip inactive discounts
        }

        // Check if expired
        const now = new Date();
        if (discount.endsAt && new Date(discount.endsAt) < now) {
          continue; // Skip expired discounts
        }

        if (discount.startsAt && new Date(discount.startsAt) > now) {
          continue; // Skip not yet started discounts
        }

        // Check usage limits
        if (discount.usageLimit) {
          const usageCount = await discountsStorage.getTotalDiscountUsageCount(discount.id);
          if (usageCount >= discount.usageLimit) {
            continue; // Skip usage limit exceeded
          }
        }

        // Check per-customer usage limits
        if (discount.usageLimitPerCustomer && context.customerId) {
          const customerUsage = await discountsStorage.getCustomerDiscountUsageCount(
            context.customerId, 
            discount.id
          );
          if (customerUsage >= discount.usageLimitPerCustomer) {
            continue; // Skip customer usage limit exceeded
          }
        }

        // Check if discount applies to current cart
        const appliesTo = await this.checkDiscountApplies(discount, context);
        if (!appliesTo.applies) {
          continue; // Skip if doesn't apply to cart
        }

        // Calculate discount amount for this cart
        const discountAmount = await this.calculateDiscountAmount(discount, context);
        if (discountAmount <= 0) {
          continue; // Skip if no discount value
        }

        validatedDiscounts.push({
          id: discount.id,
          code: discount.code || '',
          type: discount.type,
          value: discount.value,
          combinable: discount.combinable || false,
          description: discount.description || discount.name,
          discountAmount,
          appliesTo: discount.appliesTo,
          category: discount.category
        });

      } catch (error) {
        // Skip invalid discounts silently
        continue;
      }
    }

    return validatedDiscounts;
  }

  /**
   * Step 2: Combine or Not?
   * If any code has combinable: false:
   * - Only one code can be applied
   * - Select the one with the highest discount amount
   * 
   * If all codes are combinable: true:
   * - Group codes by type
   * - Apply only the best (highest value) per type
   * - Allow combining different types if they don't conflict
   */
  private static selectBestDiscounts(
    validatedDiscounts: ValidatedDiscount[]
  ): {
    appliedDiscounts: Array<{
      code: string;
      type: string;
      value: number;
      combinable: boolean;
      description: string;
    }>;
    ignoredDiscounts: Array<{
      code: string;
      reason: string;
    }>;
  } {
    const appliedDiscounts: Array<{
      code: string;
      type: string;
      value: number;
      combinable: boolean;
      description: string;
    }> = [];
    
    const ignoredDiscounts: Array<{
      code: string;
      reason: string;
    }> = [];

    if (validatedDiscounts.length === 0) {
      return { appliedDiscounts, ignoredDiscounts };
    }

    // Check if any discount is non-combinable
    const hasNonCombinable = validatedDiscounts.some(d => !d.combinable);

    if (hasNonCombinable) {
      // Only one code can be applied - select the best one
      const bestDiscount = validatedDiscounts.reduce((best, current) => 
        current.discountAmount > best.discountAmount ? current : best
      );

      appliedDiscounts.push({
        code: bestDiscount.code,
        type: bestDiscount.type,
        value: bestDiscount.value,
        combinable: bestDiscount.combinable,
        description: bestDiscount.description
      });

      // All others are ignored
      validatedDiscounts.forEach(discount => {
        if (discount.id !== bestDiscount.id) {
          const reason = discount.combinable 
            ? `Non-combinable. Less discount than ${bestDiscount.code}`
            : `Non-combinable. Less discount than ${bestDiscount.code}`;
          
          ignoredDiscounts.push({
            code: discount.code,
            reason
          });
        }
      });

    } else {
      // All codes are combinable - group by type and select best per type
      const groupedByType = validatedDiscounts.reduce((groups, discount) => {
        const type = discount.type;
        if (!groups[type]) {
          groups[type] = [];
        }
        groups[type].push(discount);
        return groups;
      }, {} as Record<string, ValidatedDiscount[]>);

      // For each type, select the best discount
      Object.values(groupedByType).forEach(typeGroup => {
        const bestInType = typeGroup.reduce((best, current) =>
          current.discountAmount > best.discountAmount ? current : best
        );

        appliedDiscounts.push({
          code: bestInType.code,
          type: bestInType.type,
          value: bestInType.value,
          combinable: bestInType.combinable,
          description: bestInType.description
        });

        // Others in this type are ignored
        typeGroup.forEach(discount => {
          if (discount.id !== bestInType.id) {
            ignoredDiscounts.push({
              code: discount.code,
              reason: `Lower value than ${bestInType.code} for ${bestInType.type} type`
            });
          }
        });
      });
    }

    return { appliedDiscounts, ignoredDiscounts };
  }

  /**
   * Check if discount applies to current cart
   */
  private static async checkDiscountApplies(
    discount: any,
    context: ValidationContext
  ): Promise<{ applies: boolean; reason?: string }> {
    
    // Check minimum order amount for order-level discounts
    if (discount.category === 'amount_off_order' || discount.category === 'free_shipping') {
      if (discount.minimumAmount && context.cartTotal < discount.minimumAmount) {
        return { applies: false, reason: `Minimum order amount not met: $${discount.minimumAmount}` };
      }
    }

    // Check minimum purchase amount for Buy X Get Y
    if (discount.category === 'buy_x_get_y' && discount.customerBuys) {
      const buysData = typeof discount.customerBuys === 'string' 
        ? JSON.parse(discount.customerBuys) 
        : discount.customerBuys;
      
      if (buysData.type === 'minimum_amount' && buysData.value > context.cartTotal) {
        return { applies: false, reason: `Minimum purchase amount not met: $${buysData.value}` };
      }
    }

    // For product-specific discounts, could add more detailed checks here
    // For now, assume they apply if basic conditions are met
    
    return { applies: true };
  }

  /**
   * Calculate actual discount amount for this cart
   */
  private static async calculateDiscountAmount(
    discount: any,
    context: ValidationContext
  ): Promise<number> {
    
    switch (discount.category) {
      case 'amount_off_order':
        if (discount.type === 'percentage') {
          return context.cartTotal * (discount.value / 100);
        } else {
          return Math.min(discount.value, context.cartTotal);
        }
        
      case 'amount_off_products':
        // Simplified - apply to total cart value
        // In reality, would need to check which products qualify
        if (discount.type === 'percentage') {
          return context.cartTotal * (discount.value / 100);
        } else {
          return Math.min(discount.value, context.cartTotal);
        }
        
      case 'free_shipping':
        // Return estimated shipping cost as discount value
        return 10; // Simplified - could be calculated based on shipping method
        
      case 'buy_x_get_y':
        // Simplified BOGO calculation
        return discount.value || 0;
        
      default:
        return 0;
    }
  }
}