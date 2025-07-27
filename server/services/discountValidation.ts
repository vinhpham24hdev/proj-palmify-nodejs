import { discountsStorage } from '../storage/discounts';
import { marketsStorage } from '../storage/markets';
import { productsStorage } from '../storage/products';

// Import shared types
import type {
  DiscountValidationContext,
  AppliedDiscount,
  IgnoredDiscount,
  DiscountValidationResult,
  CartItemWithProduct,
  DiscountEntity
} from '../../types/priceCalculation';

// Legacy interfaces for backward compatibility
export interface CartItem {
  productId: number;
  quantity: number;
  price?: number;
}

export interface ValidationContext {
  customerEmail?: string;
  cartItems: CartItem[];
  cartTotal: number;
  shippingCountry?: string;
  shippingCost?: number;
}

// All main interfaces now imported from shared types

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
  combineWithProductDiscounts: boolean;
  isAutomatic: boolean;
  combineWithOrderDiscounts: boolean;
  combineWithShippingDiscounts: boolean;
  productIds?: number[]; // For amount_off_products discounts - which products the discount applies to
}

/**
 * Process and validate discount codes with automatic discount detection
 */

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
        if (discount.usageLimitPerCustomer && !validationContext.customerEmail) {
          console.log(`Skipping promo code ${code} (ID: ${discount.id}): requires customer email for per-customer limit validation`);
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
    if (discount.usageLimitPerCustomer && !validationContext.customerEmail) {
      console.log(`Skipping discount ${discount.name} (ID: ${discount.id}): requires customer email for per-customer limit validation`);
      return false;
    }
    
    // Skip free shipping discounts if shipping fee is 0 or null
    if (discount.category === 'free_shipping') {
      const shippingCost = validationContext.shippingCost;
      if (!shippingCost || shippingCost === 0) {
        console.log(`Skipping free shipping discount ${discount.name || discount.id}: shipping cost is ${shippingCost}`);
        return false;
      }
    }
    
    // Check if discount applies to current cart
    if (discount.category === 'amount_off_products') {
      const appliesTo = discount.appliesTo || 'all_products';
      if (appliesTo === 'all_products') return true;
      if (appliesTo === 'specific_products' && (discount as any).productIds) {
        const productIds = Array.isArray((discount as any).productIds) 
          ? (discount as any).productIds 
          : Object.values((discount as any).productIds || {});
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
   * Main validation entry point for Discount entities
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
      discountAmount: number;
      category: string;
      productIds?: number[];
    }>;
    ignoredDiscounts: Array<{
      code: string;
      reason: string;
      type: string;
      value: number;
      combinable: boolean;
      description: string;
      discountAmount: number;
      category: string;
      productIds?: number[];
    }>;
  }> {
    // Step 1: Validate all discount entities
    const validatedDiscounts = await this.validateDiscountEntities_Internal(discounts, context);
    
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
        if (discount.usageLimitPerCustomer && context.customerEmail) {
          const customerUsage = await discountsStorage.getCustomerDiscountUsageCountByEmail(
            context.customerEmail, 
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

        // Calculate discount amount for this cart and get applicable products
        const discountCalculation = await this.calculateDiscountAmountWithProducts(discount, context);
        console.log(`Discount ${discount.code || discount.name} (${discount.category}): calculated amount = ${discountCalculation.amount}, products = ${discountCalculation.productIds || 'all'}`);
        if (discountCalculation.amount <= 0 || isNaN(discountCalculation.amount)) {
          console.log(`Skipping discount ${discount.code || discount.name}: invalid amount ${discountCalculation.amount}`);
          continue; // Skip if no discount value or NaN
        }

        // Determine if discount is automatic
        const isAutomatic = !discount.code || discount.code.trim() === '';
        
        // Assign code based on automatic status
        const assignedCode = isAutomatic ? discount.name : discount.code;

        validatedDiscounts.push({
          id: discount.id,
          code: assignedCode || `AUTO_${discount.id}`,
          type: discount.type,
          value: discount.value,
          category: discount.category,
          discountAmount: discountCalculation.amount,
          combinable: discount.combinable || false,
          combineWithProductDiscounts: discount.combineWithProductDiscounts || false,
          combineWithOrderDiscounts: discount.combineWithOrderDiscounts || false,
          combineWithShippingDiscounts: discount.combineWithShippingDiscounts || false,
          description: discount.description || discount.name || 'Discount',
          isAutomatic: isAutomatic,
          productIds: discount.category === 'buy_x_get_y' 
            ? (discount.eligibleProductIds || discount.eligible_product_ids) 
            : discountCalculation.productIds,
          customerGetsProductIds: discount.customerGetsProductIds || discount.customer_gets_product_ids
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
   * Step 2: Apply Combinability Rules with Specific Combination Settings
   * Select the best combination of discounts based on:
   * - One discount per category (category slot system)
   * - Individual combination settings (combineWithProductDiscounts, combineWithOrderDiscounts, combineWithShippingDiscounts)
   */
  private static selectBestDiscounts(
    validatedDiscounts: ValidatedDiscount[]
  ): {
    appliedDiscounts: Array<{
      id?: number;
      code: string;
      type: string;
      value: number;
      combinable: boolean;
      description: string;
      discountAmount: number;
      category: string;
      isAutomatic: boolean;
      productIds?: number[];
    }>;
    ignoredDiscounts: Array<{
      code: string;
      reason: string;
      type: string;
      value: number;
      combinable: boolean;
      description: string;
      discountAmount: number;
      category: string;
      isAutomatic: boolean;
      productIds?: number[];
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
      id?: number;
      code: string;
      type: string;
      value: number;
      combinable: boolean;
      description: string;
      discountAmount: number;
      category: string;
      isAutomatic: boolean;
    }> = [];
    
    const ignoredDiscounts: Array<{
      code: string;
      reason: string;
      type: string;
      value: number;
      combinable: boolean;
      description: string;
      discountAmount: number;
      category: string;
      isAutomatic: boolean;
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
            reason: canCombine.reason || 'Cannot combine with other discounts',
            type: discount.type,
            value: discount.value,
            combinable: discount.combinable,
            description: discount.description,
            discountAmount: isNaN(discount.discountAmount) ? 0 : discount.discountAmount,
            category: discount.category,
            isAutomatic: discount.isAutomatic,
            productIds: discount.productIds
          });
          console.log(`Rejected discount ${discount.code}: ${canCombine.reason}`);
        }
      } else {
        // Slot already occupied
        ignoredDiscounts.push({
          code: discount.code,
          reason: `Only one ${category} discount allowed per order`,
          type: discount.type,
          value: discount.value,
          combinable: discount.combinable,
          description: discount.description,
          discountAmount: isNaN(discount.discountAmount) ? 0 : discount.discountAmount,
          category: discount.category,
          isAutomatic: discount.isAutomatic,
          productIds: discount.productIds
        });
        console.log(`Rejected discount ${discount.code}: category slot already occupied`);
      }
    }

    // Convert assigned discounts to applied discounts with shared type format
    const finalAppliedDiscounts: AppliedDiscount[] = [];
    Object.values(categorySlots).forEach(discount => {
      if (discount) {
        finalAppliedDiscounts.push({
          id: discount.id || 0,
          code: discount.code || null,
          name: discount.description || `Discount ${discount.id}`,
          category: discount.category as 'amount_off_order' | 'amount_off_products' | 'buy_x_get_y' | 'free_shipping',
          discountAmount: isNaN(discount.discountAmount) ? 0 : discount.discountAmount,
          discountType: discount.type === 'percentage' ? 'percentage' : 'fixed_amount',
          value: discount.value,
          description: discount.description,
          productIds: (discount as any).productIds || undefined,
          combinable: discount.combinable,
          combineWithProductDiscounts: discount.combineWithProductDiscounts || false,
          combineWithOrderDiscounts: discount.combineWithOrderDiscounts || false,
          combineWithShippingDiscounts: discount.combineWithShippingDiscounts || false,
          isAutomatic: discount.isAutomatic,
          appliedAt: new Date().toISOString(),
          usageCount: discount.usageCount,
          maxUses: discount.maxUses,
          usageLimitPerCustomer: discount.usageLimitPerCustomer,
          minimumAmount: discount.minimumAmount,
          validFrom: discount.validFrom,
          validUntil: discount.validUntil
        });
      }
    });

    // Convert ignored discounts to shared type format
    const finalIgnoredDiscounts: IgnoredDiscount[] = ignoredDiscounts.map(discount => ({
      id: (discount as any).id || 0,
      code: discount.code || null,
      name: discount.description || `Discount ${(discount as any).id}`,
      category: discount.category as 'amount_off_order' | 'amount_off_products' | 'buy_x_get_y' | 'free_shipping',
      reason: discount.reason,
      details: discount.reason,
      discountType: discount.type === 'percentage' ? 'percentage' : 'fixed_amount',
      value: discount.value,
      minimumAmount: (discount as any).minimumAmount,
      maxUses: (discount as any).maxUses,
      usageLimitPerCustomer: (discount as any).usageLimitPerCustomer
    }));

    console.log('Final applied discounts:', finalAppliedDiscounts.map(d => ({ code: d.code, discountAmount: d.discountAmount })));
    console.log('Final ignored discounts:', finalIgnoredDiscounts.map(d => ({ code: d.code, reason: d.reason })));

    return { appliedDiscounts: finalAppliedDiscounts, ignoredDiscounts: finalIgnoredDiscounts };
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
    if (discount.category === 'buy_x_get_y') {
      const customerBuysType = discount.customerBuys || discount.customer_buys;
      const customerBuysValue = discount.customerBuysValue || discount.customer_buys_value;
      
      if (customerBuysType === 'minimum_amount' && customerBuysValue && customerBuysValue > context.cartTotal) {
        return { applies: false, reason: `Minimum purchase amount not met: $${customerBuysValue}` };
      }
      
      if (customerBuysType === 'minimum_quantity' && customerBuysValue) {
        const totalQuantity = context.cartItems.reduce((sum, item) => sum + item.quantity, 0);
        if (totalQuantity < customerBuysValue) {
          return { applies: false, reason: `Minimum quantity not met: ${customerBuysValue}` };
        }
      }
    }

    // For product-specific discounts, could add more detailed checks here
    // For now, assume they apply if basic conditions are met
    
    return { applies: true };
  }

  /**
   * Calculate actual discount amount for this cart and return applicable product IDs
   */
  private static async calculateDiscountAmountWithProducts(
    discount: any,
    context: ValidationContext | DiscountValidationContext
  ): Promise<{ amount: number; productIds?: number[] }> {
    
    switch (discount.category) {
      case 'amount_off_order':
        if (discount.type === 'percentage') {
          return { amount: context.cartTotal * (discount.value / 100) };
        } else {
          return { amount: Math.min(discount.value, context.cartTotal) };
        }
        
      case 'amount_off_products':
        return this.calculateProductDiscountWithProductIds(discount, context);
        
      case 'free_shipping':
        // Use actual shipping cost from context instead of hardcoded value
        return { amount: context.shippingCost || 0 };
        
      case 'buy_x_get_y':
        // Calculate proper Buy X Get Y discount
        return { amount: this.calculateBuyXGetYDiscount(discount, context) };
        
      default:
        return { amount: 0 };
    }
  }

  /**
   * Calculate product-specific discount and return which products it applies to
   */
  private static async calculateProductDiscountWithProductIds(
    discount: any,
    context: ValidationContext | DiscountValidationContext
  ): Promise<{ amount: number; productIds?: number[] }> {
    let applicableProductIds: number[] = [];
    let discountAmount = 0;

    // Determine which products the discount applies to
    if (discount.appliesTo === 'specific_products' && discount.eligibleProductIds) {
      // Parse eligible product IDs
      const eligibleIds = Array.isArray(discount.eligibleProductIds) 
        ? discount.eligibleProductIds 
        : JSON.parse(discount.eligibleProductIds || '[]');

      // Find cart items that match eligible products
      const applicableItems = context.cartItems.filter(item => 
        eligibleIds.includes(item.productId)
      );

      applicableProductIds = applicableItems.map(item => item.productId);

      // Calculate discount amount based on applicable items
      const applicableItemsTotal = applicableItems.reduce((sum, item) => {
        const itemPrice = (item as any).price || (item as any).product?.price || 0;
        return sum + (itemPrice * item.quantity);
      }, 0);

      if (discount.type === 'percentage') {
        discountAmount = applicableItemsTotal * (discount.value / 100);
      } else {
        discountAmount = Math.min(discount.value, applicableItemsTotal);
      }

      console.log(`Product-specific discount calculation:`, {
        eligibleIds,
        applicableItems: applicableItems.length,
        applicableItemsTotal,
        discountAmount,
        applicableProductIds
      });

    } else {
      // Apply to all products in cart
      applicableProductIds = context.cartItems.map(item => item.productId);
      
      if (discount.type === 'percentage') {
        discountAmount = context.cartTotal * (discount.value / 100);
      } else {
        discountAmount = Math.min(discount.value, context.cartTotal);
      }

      console.log(`All-products discount calculation:`, {
        cartTotal: context.cartTotal,
        discountAmount,
        applicableProductIds
      });
    }

    return { 
      amount: discountAmount, 
      productIds: applicableProductIds.length > 0 ? applicableProductIds : undefined 
    };
  }

  /**
   * Calculate actual discount amount for this cart (legacy method for backward compatibility)
   */
  private static async calculateDiscountAmount(
    discount: any,
    context: ValidationContext | DiscountValidationContext
  ): Promise<number> {
    const result = await this.calculateDiscountAmountWithProducts(discount, context);
    return result.amount;
  }

  /**
   * Calculate Buy X Get Y discount amount
   */
  private static calculateBuyXGetYDiscount(
    discount: any,
    context: ValidationContext | DiscountValidationContext
  ): number {
    try {
      // Use the correct database field structure
      const customerBuysType = discount.customerBuys || discount.customer_buys;
      const customerBuysValue = discount.customerBuysValue || discount.customer_buys_value;
      const customerGetsType = discount.customerGets || discount.customer_gets;
      const customerGetsValue = discount.customerGetsValue || discount.customer_gets_value;

      console.log(`Buy X Get Y calculation for discount ${discount.code}:`, {
        customerBuysType,
        customerBuysValue,
        customerGetsType,
        customerGetsValue,
        cartTotal: context.cartTotal,
        cartItems: context.cartItems.length
      });

      if (!customerBuysType || !customerGetsType) {
        console.log('Missing customerBuys or customerGets data');
        return 0;
      }

      // Check if customer buys requirement is met
      let qualifiesForDiscount = false;
      
      if (customerBuysType === 'minimum_quantity') {
        const totalQuantity = context.cartItems.reduce((sum, item) => sum + item.quantity, 0);
        qualifiesForDiscount = totalQuantity >= (customerBuysValue || 1);
        console.log(`Quantity check: ${totalQuantity} >= ${customerBuysValue || 1} = ${qualifiesForDiscount}`);
      } else if (customerBuysType === 'minimum_amount') {
        qualifiesForDiscount = context.cartTotal >= (customerBuysValue || 0);
        console.log(`Amount check: ${context.cartTotal} >= ${customerBuysValue || 0} = ${qualifiesForDiscount}`);
      }

      if (!qualifiesForDiscount) {
        console.log('Does not qualify for Buy X Get Y discount');
        return 0;
      }

      // Calculate discount based on what customer gets
      let discountAmount = 0;
      if (customerGetsType === 'percentage_off') {
        // Apply percentage discount to eligible products
        const eligibleProducts = this.getEligibleProductsForBuyXGetY(discount, context);
        const eligibleProductsTotal = eligibleProducts.reduce((sum, item) => {
          const itemPrice = (item as any).price || (item as any).product?.price || 0;
          return sum + (itemPrice * item.quantity);
        }, 0);
        
        discountAmount = eligibleProductsTotal * ((customerGetsValue || discount.value || 0) / 100);
        console.log(`Percentage discount: ${eligibleProductsTotal} * ${customerGetsValue || discount.value}% = ${discountAmount}`);
      } else if (customerGetsType === 'fixed_amount') {
        // Apply fixed amount discount
        discountAmount = Math.min(customerGetsValue || 0, context.cartTotal);
        console.log(`Fixed amount discount: min(${customerGetsValue}, ${context.cartTotal}) = ${discountAmount}`);
      } else if (customerGetsType === 'free_products') {
        // For free products, calculate the value of free items
        const eligibleProducts = this.getEligibleProductsForBuyXGetY(discount, context);
        if (eligibleProducts.length > 0) {
          const freeProduct = eligibleProducts[0]; // Get first eligible product for free
          const productPrice = (freeProduct as any).price || (freeProduct as any).product?.price || 0;
          discountAmount = productPrice * Math.min(customerGetsValue || 1, freeProduct.quantity);
          console.log(`Free products discount: ${productPrice} * ${Math.min(customerGetsValue || 1, freeProduct.quantity)} = ${discountAmount}`);
        }
      }

      console.log(`Final Buy X Get Y discount amount: ${discountAmount}`);
      return discountAmount;
    } catch (error) {
      console.error('Error calculating Buy X Get Y discount:', error);
      return 0;
    }
  }

  /**
   * Get eligible products for Buy X Get Y discount
   */
  private static getEligibleProductsForBuyXGetY(
    discount: any,
    context: ValidationContext | DiscountValidationContext
  ): any[] {
    // Check if discount applies to specific products
    if (discount.appliesTo === 'specific_products' && discount.customerGetsProductIds) {
      const eligibleIds = Array.isArray(discount.customerGetsProductIds) 
        ? discount.customerGetsProductIds 
        : JSON.parse(discount.customerGetsProductIds || '[]');
      
      return context.cartItems.filter(item => 
        eligibleIds.includes(item.productId)
      );
    }
    
    // If no specific products, return all cart items
    return context.cartItems;
  }
}