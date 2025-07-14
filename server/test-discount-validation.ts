import { DiscountValidationService } from './services/discountValidation';

/**
 * Test script to demonstrate comprehensive discount validation
 */
async function testDiscountValidation() {
  console.log('🧪 Testing Enhanced Discount Validation System\n');

  // Test scenarios
  const testCases = [
    {
      name: '✅ Valid Buy X Get Y Discount',
      code: '1231',
      context: {
        cartItems: [
          { productId: 8, quantity: 3, price: 25.99 },
          { productId: 9, quantity: 1, price: 15.99 }
        ],
        cartTotal: 93.96,
        customerId: 'test-customer'
      }
    },
    {
      name: '❌ Insufficient Quantity for Buy X Get Y',
      code: 'BUYXGETY',
      context: {
        cartItems: [
          { productId: 8, quantity: 1, price: 25.99 }
        ],
        cartTotal: 25.99,
        customerId: 'test-customer'
      }
    },
    {
      name: '✅ Valid Amount Off Products',
      code: 'ABC',
      context: {
        cartItems: [
          { productId: 8, quantity: 2, price: 25.99 }
        ],
        cartTotal: 51.98,
        customerId: 'test-customer'
      }
    },
    {
      name: '❌ Expired Discount Code',
      code: 'EXPIRED123',
      context: {
        cartItems: [
          { productId: 8, quantity: 1, price: 25.99 }
        ],
        cartTotal: 25.99
      }
    }
  ];

  // Run tests
  for (const testCase of testCases) {
    console.log(`\n🔍 ${testCase.name}`);
    console.log(`   Code: ${testCase.code}`);
    console.log(`   Cart Total: $${testCase.context.cartTotal}`);
    console.log(`   Items: ${testCase.context.cartItems.length}`);
    
    try {
      const result = await DiscountValidationService.validateDiscount(
        testCase.code,
        testCase.context
      );

      if (result.valid) {
        console.log(`   ✅ VALID`);
        console.log(`   📋 Discount: ${result.discount?.type} (${result.discount?.value}${result.discount?.type === 'percentage' ? '%' : '$'})`);
        if (result.requirements?.length) {
          console.log(`   📝 Requirements:`);
          result.requirements.forEach(req => console.log(`      • ${req}`));
        }
      } else {
        console.log(`   ❌ INVALID: ${result.message}`);
      }
    } catch (error) {
      console.log(`   🚨 ERROR: ${error}`);
    }
  }

  console.log('\n✨ Testing Complete!\n');
}

// Export for testing
export { testDiscountValidation };