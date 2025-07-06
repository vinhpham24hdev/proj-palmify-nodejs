// Test script to verify Buy X Get Y discount integration
const fetch = require('node-fetch');

const baseUrl = 'https://fb317e01-dcdc-4043-ad6e-1b53612054c4-00-1i1wpm7t77z71.riker.replit.dev';

async function testDiscountIntegration() {
  console.log('Testing Buy X Get Y discount integration...');
  
  // Test guest order creation with cart items
  const testCartItems = [
    {
      productId: 1,
      quantity: 2
    },
    {
      productId: 2,
      quantity: 1
    }
  ];
  
  const guestOrderData = {
    cartItems: testCartItems,
    shippingAddress: {
      firstName: 'Test',
      lastName: 'User',
      address: '123 Test St',
      city: 'Hong Kong',
      country: 'HK',
      email: 'test@example.com'
    },
    billingAddress: {
      firstName: 'Test',
      lastName: 'User',
      address: '123 Test St',
      city: 'Hong Kong',
      country: 'HK'
    },
    paymentMethod: 5,
    shippingMethod: 2,
    promoCodes: []
  };
  
  try {
    const response = await fetch(`${baseUrl}/api/shop/orders/guest`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(guestOrderData)
    });
    
    const result = await response.json();
    console.log('Guest order creation response status:', response.status);
    
    if (response.ok) {
      console.log('✅ Guest order created successfully!');
      console.log('Order details:', {
        orderNumber: result.orderNumber,
        totalAmount: result.totalAmount,
        buyXGetYDiscount: result.buyXGetYDiscount,
        appliedDiscounts: result.appliedDiscounts || 'none'
      });
    } else {
      console.log('❌ Guest order creation failed:');
      console.log(result);
    }
  } catch (error) {
    console.log('❌ Error testing guest order:', error.message);
  }
}

testDiscountIntegration();