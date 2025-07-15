import { discountsStorage } from '../storage/discounts';
import { marketsStorage } from '../storage/markets';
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
  shippingCost?: number; // Add shipping cost for free shipping discount calculation
}

// Enhanced discount validation interfaces
export interface DiscountValidationContext {
  customerId?: string;
  cartItems: Array<{
    productId: number;
    quantity: number;
    price: number;
  }>;
  cartTotal: number;
  shippingCountry?: string;
  shippingCost?: number; // Add shipping cost for free shipping discount calculation
}

export interface AppliedDiscount {
  id?: number;
  code: string;
  type: 'percentage' | 'fixed_amount' | 'free_shipping' | 'buy_x_get_y';
  value: number;
  combinable: boolean;
  description: string;
  discountAmount: number;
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
 * Process and validate discount codes with automatic discount detection
 */
// Simple automatic discount calculation functions
export function calculateAutomaticAmountOffProductsDiscount(
  cartItems: CartItemWithProduct[],
  discounts: any[]
): number {
  let totalDiscount = 0;
  for (const discount of discounts) {
    if (discount.category !== 'amount_off_products') continue;
    
    const appliesTo = discount.appliesTo || 'all_products';
    if (appliesTo === 'all_products') {
      if (discount.type === 'percentage') {
        totalDiscount += cartItems.reduce((sum, item) => {
          const price = item.product?.price || 0;
          return sum + (price * item.quantity * (discount.value / 100));
        }, 0);
      } else {
        totalDiscount += discount.value;
      }
    } else if (appliesTo === 'specific_products' && discount.productIds) {
      const productIds = Array.isArray(discount.productIds) 
        ? discount.productIds 
        : Object.values(discount.productIds || {});
      
      for (const item of cartItems) {
        if (productIds.includes(item.productId)) {
          const price = item.product?.price || 0;
          if (discount.type === 'percentage') {
            totalDiscount += price * item.quantity * (discount.value / 100);
          } else {
            totalDiscount += discount.value;
          }
        }
      }
    }
  }
  return totalDiscount;
}

export function calculateAutomaticAmountOffOrderDiscount(
  cartItems: CartItemWithProduct[],
  discounts: any[]
): number {
  let totalDiscount = 0;
  const subtotal = cartItems.reduce((sum, item) => {
    const price = item.product?.price || 0;
    return sum + (price * item.quantity);
  }, 0);
  
  for (const discount of discounts) {
    if (discount.category !== 'amount_off_order') continue;
    
    const minimumAmount = discount.minimumAmount || 0;
    if (subtotal >= minimumAmount) {
      if (discount.type === 'percentage') {
        totalDiscount += subtotal * (discount.value / 100);
      } else {
        totalDiscount += discount.value;
      }
    }
  }
  return totalDiscount;
}

export function calculateAutomaticFreeShippingDiscount(
  cartItems: CartItemWithProduct[],
  discounts: any[]
): number {
  const subtotal = cartItems.reduce((sum, item) => {
    const price = item.product?.price || 0;
    return sum + (price * item.quantity);
  }, 0);
  
  for (const discount of discounts) {
    if (discount.category !== 'free_shipping') continue;
    
    const minimumAmount = discount.minimumAmount || 0;
    if (subtotal >= minimumAmount) {
      return 0; // Free shipping is handled elsewhere
    }
  }
  return 0;
}

export async function processDiscountValidation(
  cartItems: CartItemWithProduct[],
  promoCodes: string[] = [],
  validationContext: DiscountValidationContext
): Promise<DiscountValidationResult> {
  // UNIFIED APPROACH: Collect ALL applicable Discount entities first, then process once
  // This ensures proper combination checking across all discounts
  
  const allDiscounts: any[] = [];
  
  // 1. Find Discount entities by promo codes
  if (promoCodes.length > 0) {
    const promoCodeStrings = promoCodes.filter(Boolean);
    
    for (const code of promoCodeStrings) {
      const discount = await discountsStorage.getDiscountByCode(code);
      if (discount) {
        // IMPORTANT: Skip discounts with "Limit to one use per customer" if no user email provided
        if (discount.usageLimitPerCustomer && !validationContext.customerId) {
          console.log(`Skipping promo code ${code} (ID: ${discount.id}): requires customer ID for per-customer limit validation`);
          continue;
        }
        allDiscounts.push(discount);
      }
    }
  }

  // 2. Find automatic discounts (only those without codes - truly automatic)
  const automaticDiscounts = await discountsStorage.getActiveAutomaticDiscounts();
  const eligibleAutomaticDiscounts = automaticDiscounts.filter((discount) => {
    // Only include discounts that have NO code (truly automatic)
    if (discount.code && discount.code.trim() !== '') {
      return false; // Skip discounts with codes - they should only be applied via promo codes
    }
    
    // IMPORTANT: Skip discounts with "Limit to one use per customer" if no user email provided
    if (discount.usageLimitPerCustomer && !validationContext.customerId) {
      console.log(`Skipping discount ${discount.name} (ID: ${discount.id}): requires customer ID for per-customer limit validation`);
      return false;
    }
    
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

  // Add eligible automatic discounts to the collection
  allDiscounts.push(...eligibleAutomaticDiscounts);

  // 3. Process ALL discount entities together in a single validation pass
  if (allDiscounts.length > 0) {
    console.log('Processing all discount entities together:', allDiscounts.map(d => ({ id: d.id, code: d.code, name: d.name })));
    return await DiscountValidationService.validateDiscountEntities(
      allDiscounts, 
      validationContext
    );
  }

  // No discounts to process
  return {
    appliedDiscounts: [],
    ignoredDiscounts: []
  };
}

/**
 * Clean discount validation service
 * Step 1: Validate individual discount codes
 * Step 2: Apply combinability rules and select best discounts
 */
export class DiscountValidationService {
  
  /**
   * NEW: Main validation entry point for Discount entities
   * Returns appliedDiscounts and ignoredDiscounts with reasons
   */
  static async validateDiscountEntities(
    discounts: any[] = [],
    context: ValidationContext | DiscountValidationContext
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
    // Step 1: Validate all discount entities
    const validatedDiscounts = await this.validateDiscountEntities_Internal(discounts, context);
    
    // Step 2: Apply combinability rules and select best discounts
    const result = this.selectBestDiscounts(validatedDiscounts);
    
    return result;
  }

  /**
   * LEGACY: Main validation entry point for codes (kept for compatibility)
   * Returns appliedDiscounts and ignoredDiscounts with reasons
   */
  static async validateDiscounts(
    codes: string[] = [],
    context: ValidationContext | DiscountValidationContext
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
   * NEW: Step 1: Validate Discount Entities
   * For each discount entity:
   * - Check if active and not expired
   * - Check usage limits
   * - Check if it applies to the current cart
   */
  private static async validateDiscountEntities_Internal(
    discounts: any[],
    context: ValidationContext | DiscountValidationContext
  ): Promise<ValidatedDiscount[]> {
    const validatedDiscounts: ValidatedDiscount[] = [];

    for (const discount of discounts) {
      try {
        console.log(`Validating discount entity:`, {
          id: discount.id,
          code: discount.code,
          type: discount.type,
          value: discount.value,
          category: discount.category
        });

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
        console.log(`Discount ${discount.code || discount.name} (${discount.category}): calculated amount = ${discountAmount}`);
        if (discountAmount <= 0 || isNaN(discountAmount)) {
          console.log(`Skipping discount ${discount.code || discount.name}: invalid amount ${discountAmount}`);
          continue; // Skip if no discount value or NaN
        }

        validatedDiscounts.push({
          id: discount.id,
          code: discount.code || discount.name || `AUTO_${discount.id}`,
          type: discount.type,
          value: discount.value,
          category: discount.category,
          discountAmount: discountAmount,
          combinable: discount.combinable || false,
          combineWithProductDiscounts: discount.combineWithProductDiscounts || false,
          combineWithOrderDiscounts: discount.combineWithOrderDiscounts || false,
          combineWithShippingDiscounts: discount.combineWithShippingDiscounts || false,
          description: discount.description || discount.name || 'Discount'
        });
      } catch (error) {
        console.error(`Error validating discount ${discount.id}:`, error);
        continue; // Skip errors
      }
    }

    console.log(`Validated ${validatedDiscounts.length} discounts from ${discounts.length} entities`);
    return validatedDiscounts;
  }

  /**
   * LEGACY: Step 1: Validate Discount Codes
   * For each submitted code:
   * - Check if it exists in database
   * - Check if active and not expired
   * - Check usage limits
   * - Check if it applies to the current cart
   */
  private static async validateDiscountCodes(
    codes: string[],
    context: ValidationContext | DiscountValidationContext
  ): Promise<ValidatedDiscount[]> {
    const validatedDiscounts: ValidatedDiscount[] = [];

    for (const code of codes) {
      try {
        // Check if discount exists and is active
        // Handle both regular codes and automatic discount identifiers (AUTO_ID or names)
        let discount;
        if (code.startsWith('AUTO_')) {
          // Extract ID from AUTO_ID format
          const id = parseInt(code.replace('AUTO_', ''));
          if (!isNaN(id)) {
            discount = await discountsStorage.getDiscount(id);
          }
        } else {
          // Try to find by code first
          discount = await discountsStorage.getDiscountByCode(code);
          // If not found by code, try to find by name (for automatic discounts)
          if (!discount) {
            const allDiscounts = await discountsStorage.getActiveAutomaticDiscounts();
            discount = allDiscounts.find(d => d.name === code);
          }
        }
        
        if (!discount) {
          continue; // Skip invalid codes
        }
        
        console.log(`Found discount ${code}:`, {
          id: discount.id,
          code: discount.code,
          type: discount.type,
          value: discount.value,
          category: discount.category
        });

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
        console.log(`Discount ${discount.code} (${discount.category}): calculated amount = ${discountAmount}`);
        if (discountAmount <= 0 || isNaN(discountAmount)) {
          console.log(`Skipping discount ${discount.code}: invalid amount ${discountAmount}`);
          continue; // Skip if no discount value or NaN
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
   * Step 2: Apply Combinability Rules with Specific Combination Settings
   * Select the best combination of discounts based on:
   * - One discount per category (category slot system)
   * - Individual combination settings (combineWithProductDiscounts, combineWithOrderDiscounts, combineWithShippingDiscounts)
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
      discountAmount: number;
    }>;
    ignoredDiscounts: Array<{
      code: string;
      reason: string;
    }>;
  } {
    console.log(`selectBestDiscounts input:`, validatedDiscounts.map(d => ({ 
      code: d.code, 
      category: d.category,
      discountAmount: d.discountAmount,
      combinable: d.combinable,
      combineWithProductDiscounts: d.combineWithProductDiscounts,
      combineWithOrderDiscounts: d.combineWithOrderDiscounts,
      combineWithShippingDiscounts: d.combineWithShippingDiscounts
    })));

    const appliedDiscounts: Array<{
      code: string;
      type: string;
      value: number;
      combinable: boolean;
      description: string;
      discountAmount: number;
    }> = [];
    
    const ignoredDiscounts: Array<{
      code: string;
      reason: string;
    }> = [];

    if (validatedDiscounts.length === 0) {
      return { appliedDiscounts, ignoredDiscounts };
    }

    // Category slot system - one discount per category
    const categorySlots: Record<string, ValidatedDiscount | null> = {
      'amount_off_products': null,
      'buy_x_get_y': null,
      'amount_off_order': null,
      'free_shipping': null
    };

    // Sort by discount amount descending to prioritize higher value discounts
    const sortedDiscounts = [...validatedDiscounts].sort((a, b) => 
      (b.discountAmount || 0) - (a.discountAmount || 0)
    );

    // Process each discount for category slot allocation
    for (const discount of sortedDiscounts) {
      const category = discount.category;
      
      if (categorySlots[category] === null) {
        // Slot is available - check combination rules with already assigned discounts
        const assignedDiscounts = Object.values(categorySlots).filter(Boolean) as ValidatedDiscount[];
        const canCombine = this.validateDiscountCombination(discount, assignedDiscounts);
        
        if (canCombine.allowed) {
          categorySlots[category] = discount;
          console.log(`Assigned discount ${discount.code} to category ${category} slot`);
        } else {
          ignoredDiscounts.push({
            code: discount.code,
            reason: canCombine.reason || 'Cannot combine with other discounts'
          });
          console.log(`Rejected discount ${discount.code}: ${canCombine.reason}`);
        }
      } else {
        // Slot already occupied
        ignoredDiscounts.push({
          code: discount.code,
          reason: `Only one ${category} discount allowed per order`
        });
        console.log(`Rejected discount ${discount.code}: category slot already occupied`);
      }
    }

    // Convert assigned discounts to applied discounts
    Object.values(categorySlots).forEach(discount => {
      if (discount) {
        appliedDiscounts.push({
          code: discount.code,
          type: discount.type,
          value: discount.value,
          combinable: discount.combinable,
          description: discount.description,
          discountAmount: isNaN(discount.discountAmount) ? 0 : discount.discountAmount
        });
      }
    });

    console.log('Final applied discounts:', appliedDiscounts.map(d => ({ code: d.code, discountAmount: d.discountAmount })));
    console.log('Final ignored discounts:', ignoredDiscounts.map(d => ({ code: d.code, reason: d.reason })));

    return { appliedDiscounts, ignoredDiscounts };
  }

  /**
   * Validate discount combination based on specific combination settings
   */
  private static validateDiscountCombination(
    newDiscount: ValidatedDiscount,
    existingDiscounts: ValidatedDiscount[]
  ): { allowed: boolean; reason?: string } {
    
    // If no existing discounts, always allow
    if (existingDiscounts.length === 0) {
      return { allowed: true };
    }

    // Check if the new discount allows combination with existing discount categories
    for (const existingDiscount of existingDiscounts) {
      const existingCategory = existingDiscount.category;
      
      // Check if new discount can combine with this existing category
      let canCombineWithExisting = false;
      
      switch (existingCategory) {
        case 'amount_off_products':
        case 'buy_x_get_y':
          canCombineWithExisting = newDiscount.combineWithProductDiscounts === true;
          break;
        case 'amount_off_order':
          canCombineWithExisting = newDiscount.combineWithOrderDiscounts === true;
          break;
        case 'free_shipping':
          canCombineWithExisting = newDiscount.combineWithShippingDiscounts === true;
          break;
        default:
          canCombineWithExisting = newDiscount.combinable === true;
      }

      if (!canCombineWithExisting) {
        return { 
          allowed: false, 
          reason: `${newDiscount.code} cannot combine with ${existingCategory} discounts (${existingDiscount.code})` 
        };
      }

      // Also check if existing discount allows combination with new discount category
      const newCategory = newDiscount.category;
      let existingCanCombineWithNew = false;
      
      switch (newCategory) {
        case 'amount_off_products':
        case 'buy_x_get_y':
          existingCanCombineWithNew = existingDiscount.combineWithProductDiscounts === true;
          break;
        case 'amount_off_order':
          existingCanCombineWithNew = existingDiscount.combineWithOrderDiscounts === true;
          break;
        case 'free_shipping':
          existingCanCombineWithNew = existingDiscount.combineWithShippingDiscounts === true;
          break;
        default:
          existingCanCombineWithNew = existingDiscount.combinable === true;
      }

      if (!existingCanCombineWithNew) {
        return { 
          allowed: false, 
          reason: `${existingDiscount.code} does not allow combination with ${newCategory} discounts` 
        };
      }
    }

    return { allowed: true };
  }

  /**
   * Check if discount applies to current cart
   */
  private static async checkDiscountApplies(
    discount: any,
    context: ValidationContext | DiscountValidationContext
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
    context: ValidationContext | DiscountValidationContext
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
        // Use actual shipping cost from context instead of hardcoded value
        return context.shippingCost || 0;
        
      case 'buy_x_get_y':
        // Calculate proper Buy X Get Y discount
        return this.calculateBuyXGetYDiscount(discount, context);
        
      default:
        return 0;
    }
  }

  /**
   * Calculate Buy X Get Y discount amount
   */
  private static calculateBuyXGetYDiscount(
    discount: any,
    context: ValidationContext | DiscountValidationContext
  ): number {
    try {
      const customerBuys = typeof discount.customerBuys === 'string' 
        ? JSON.parse(discount.customerBuys) 
        : discount.customerBuys;
      
      const customerGets = typeof discount.customerGets === 'string' 
        ? JSON.parse(discount.customerGets) 
        : discount.customerGets;

      console.log(`Buy X Get Y calculation for discount ${discount.code}:`, {
        customerBuys,
        customerGets,
        cartTotal: context.cartTotal,
        cartItems: context.cartItems.length
      });

      if (!customerBuys || !customerGets) {
        console.log('Missing customerBuys or customerGets data');
        return 0;
      }

      // Check if customer buys requirement is met
      let qualifiesForDiscount = false;
      
      if (customerBuys.type === 'minimum_quantity') {
        const totalQuantity = context.cartItems.reduce((sum, item) => sum + item.quantity, 0);
        qualifiesForDiscount = totalQuantity >= customerBuys.value;
        console.log(`Quantity check: ${totalQuantity} >= ${customerBuys.value} = ${qualifiesForDiscount}`);
      } else if (customerBuys.type === 'minimum_amount') {
        qualifiesForDiscount = context.cartTotal >= customerBuys.value;
        console.log(`Amount check: ${context.cartTotal} >= ${customerBuys.value} = ${qualifiesForDiscount}`);
      }

      if (!qualifiesForDiscount) {
        console.log('Does not qualify for Buy X Get Y discount');
        return 0;
      }

      // Calculate discount based on what customer gets
      let discountAmount = 0;
      if (customerGets.type === 'percentage') {
        // Apply percentage discount to cart total
        discountAmount = context.cartTotal * (customerGets.value / 100);
        console.log(`Percentage discount: ${context.cartTotal} * ${customerGets.value}% = ${discountAmount}`);
      } else if (customerGets.type === 'fixed_amount') {
        // Apply fixed amount discount
        discountAmount = Math.min(customerGets.value, context.cartTotal);
        console.log(`Fixed amount discount: min(${customerGets.value}, ${context.cartTotal}) = ${discountAmount}`);
      } else if (customerGets.type === 'free_products') {
        // For free products, calculate the value of free items
        // This would need product pricing data to calculate properly
        // For now, return a reasonable estimate based on average cart item value
        const totalQuantity = context.cartItems.reduce((sum, item) => sum + item.quantity, 0);
        const averageItemValue = context.cartTotal / Math.max(1, totalQuantity);
        discountAmount = averageItemValue * (customerGets.quantity || 1);
        console.log(`Free products discount: avgValue(${averageItemValue}) * qty(${customerGets.quantity || 1}) = ${discountAmount}`);
      }

      console.log(`Final Buy X Get Y discount amount: ${discountAmount}`);
      return discountAmount;
    } catch (error) {
      console.error('Error calculating Buy X Get Y discount:', error);
      return 0;
    }
  }
}