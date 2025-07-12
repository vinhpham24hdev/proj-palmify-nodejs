#!/usr/bin/env node

import fs from 'fs';
import path from 'path';

// Mapping of storage methods to their dedicated storage modules
const storageMapping = {
  'getOrders': 'ordersStorage',
  'getOrder': 'ordersStorage', 
  'createOrder': 'ordersStorage',
  'updateOrder': 'ordersStorage',
  'deleteOrder': 'ordersStorage',
  'getOrderItems': 'ordersStorage',
  'createOrderItem': 'ordersStorage',
  'updateOrderItem': 'ordersStorage',
  'deleteOrderItem': 'ordersStorage',
  
  'getProducts': 'productsStorage',
  'getProduct': 'productsStorage',
  'createProduct': 'productsStorage',
  'updateProduct': 'productsStorage',
  'deleteProduct': 'productsStorage',
  
  'getCustomers': 'customersStorage',
  'getCustomer': 'customersStorage',
  'getCustomerById': 'customersStorage',
  'createCustomer': 'customersStorage',
  'updateCustomer': 'customersStorage',
  'deleteCustomer': 'customersStorage',
  'getCustomerRewardPoints': 'customersStorage',
  'getCustomerTags': 'customersStorage',
  'addTagToCustomer': 'customersStorage',
  'removeTagFromCustomer': 'customersStorage',
  'generateReferralCode': 'customersStorage',
  'getReferralCodeByCustomer': 'customersStorage',
  'getReferralCodeByCode': 'customersStorage',
  'getReferralsByReferrer': 'customersStorage',
  
  'getCollections': 'collectionsStorage',
  'getCollection': 'collectionsStorage',
  'createCollection': 'collectionsStorage',
  'updateCollection': 'collectionsStorage',
  'deleteCollection': 'collectionsStorage',
  
  'getBrands': 'brandsStorage',
  'getBrand': 'brandsStorage',
  'createBrand': 'brandsStorage',
  'updateBrand': 'brandsStorage',
  'deleteBrand': 'brandsStorage',
  
  'getBannerSlides': 'bannersStorage',
  'getBannerSlide': 'bannersStorage',
  'createBannerSlide': 'bannersStorage',
  'updateBannerSlide': 'bannersStorage',
  'deleteBannerSlide': 'bannersStorage',
  
  'getCategories': 'categoriesStorage',
  'getCategory': 'categoriesStorage',
  'createCategory': 'categoriesStorage',
  'updateCategory': 'categoriesStorage',
  'deleteCategory': 'categoriesStorage',
  
  'getPaymentMethods': 'paymentMethodsStorage',
  'getPaymentMethod': 'paymentMethodsStorage',
  'createPaymentMethod': 'paymentMethodsStorage',
  'updatePaymentMethod': 'paymentMethodsStorage',
  'deletePaymentMethod': 'paymentMethodsStorage',
  
  'getMarkets': 'marketsStorage',
  'getMarket': 'marketsStorage',
  'getMarketShippingMethods': 'marketsStorage',
  'getShippingMethod': 'marketsStorage',
  
  'getActivities': 'activitiesStorage',
  'createActivity': 'activitiesStorage',
  
  'getNotifications': 'notificationsStorage',
  'createNotification': 'notificationsStorage',
  
  'getSystemSettings': 'settingsStorage',
  'updateSystemSettings': 'settingsStorage',
  'getMembershipSettings': 'settingsStorage',
  'updateMembershipSettings': 'settingsStorage',
  'getRewardPointsSettings': 'settingsStorage',
  'createRewardPointsSettings': 'settingsStorage',
  'getReferralSettings': 'settingsStorage',
  'updateReferralSettings': 'settingsStorage',
  
  'getTotalSales': 'dashboardStorage',
  'getTotalOrdersCount': 'dashboardStorage',
  'getTotalCustomersCount': 'dashboardStorage',
  'getTotalProductsCount': 'dashboardStorage',
  'getTopProducts': 'dashboardStorage',
  'getLowStockProducts': 'dashboardStorage',
  
  'getMembershipLevels': 'membershipsStorage',
  'getMembershipLevel': 'membershipsStorage',
  'createMembershipLevel': 'membershipsStorage',
  'updateMembershipLevel': 'membershipsStorage',
  'deleteMembershipLevel': 'membershipsStorage',
  'resetMembershipLevels': 'membershipsStorage',
  'getCustomerMemberships': 'membershipsStorage',
  'getCustomerMembershipWithLevel': 'membershipsStorage',
  'createCustomerMembership': 'membershipsStorage',
  'updateCustomerMembership': 'membershipsStorage',
  'deleteCustomerMembership': 'membershipsStorage',
  
  'getTags': 'tagsStorage',
  'getTag': 'tagsStorage',
  'createTag': 'tagsStorage',
  'updateTag': 'tagsStorage',
  'deleteTag': 'tagsStorage',
  'searchTags': 'tagsStorage',
  
  'getReferralCodes': 'referralsStorage',
  'getReferralCode': 'referralsStorage',
  'createReferralCode': 'referralsStorage',
  'updateReferralCode': 'referralsStorage',
  'deleteReferralCode': 'referralsStorage',
  'getReferrals': 'referralsStorage',
  'getReferral': 'referralsStorage',
  'createReferral': 'referralsStorage',
  'updateReferral': 'referralsStorage',
  'deleteReferral': 'referralsStorage',
  'getReferralsByReferrer': 'referralsStorage',
  'getReferralsByReferred': 'referralsStorage',
  'getReferralsWithDetails': 'referralsStorage',
  
  'getDiscounts': 'discountsStorage',
  'getDiscount': 'discountsStorage',
  'getDiscountByCode': 'discountsStorage',
  'createDiscount': 'discountsStorage',
  'updateDiscount': 'discountsStorage',
  'deleteDiscount': 'discountsStorage',
  'getAutomaticDiscounts': 'discountsStorage',
  'validateDiscountCode': 'discountsStorage',
  'getDiscountUsages': 'discountsStorage',
  'createDiscountUsage': 'discountsStorage',
  
  'getCartItems': 'shopStorage',
  'getCartItem': 'shopStorage',
  'addToCart': 'shopStorage',
  'updateCartItem': 'shopStorage',
  'removeFromCart': 'shopStorage',
  'clearCart': 'shopStorage',
  'getWishlistItems': 'shopStorage',
  'addToWishlist': 'shopStorage',
  'removeFromWishlist': 'shopStorage',
  'clearWishlist': 'shopStorage',
  'isInWishlist': 'shopStorage'
};

// Import mapping for storage modules
const importMapping = {
  'ordersStorage': "import { ordersStorage } from '../storage/orders';",
  'productsStorage': "import { productsStorage } from '../storage/products';",
  'customersStorage': "import { customersStorage } from '../storage/customers';",
  'collectionsStorage': "import { collectionsStorage } from '../storage/collections';",
  'brandsStorage': "import { brandsStorage } from '../storage/brands';",
  'bannersStorage': "import { bannersStorage } from '../storage/banners';",
  'categoriesStorage': "import { categoriesStorage } from '../storage/categories';",
  'paymentMethodsStorage': "import { paymentMethodsStorage } from '../storage/payments';",
  'marketsStorage': "import { marketsStorage } from '../storage/markets';",
  'activitiesStorage': "import { activitiesStorage } from '../storage/activities';",
  'notificationsStorage': "import { notificationsStorage } from '../storage/notifications';",
  'settingsStorage': "import { settingsStorage } from '../storage/settings';",
  'dashboardStorage': "import { dashboardStorage } from '../storage/dashboard';",
  'membershipsStorage': "import { membershipsStorage } from '../storage/memberships';",
  'tagsStorage': "import { tagsStorage } from '../storage/tags';",
  'referralsStorage': "import { referralsStorage } from '../storage/referrals';",
  'discountsStorage': "import { discountsStorage } from '../storage/discounts';",
  'shopStorage': "import { shopStorage } from '../storage/shop';"
};

function processFile(filePath) {
  let content = fs.readFileSync(filePath, 'utf8');
  let modified = false;
  let requiredImports = new Set();
  
  // Replace storage.method calls with dedicatedStorage.method calls
  for (const [method, storageModule] of Object.entries(storageMapping)) {
    const regex = new RegExp(`storage\\.${method}`, 'g');
    if (regex.test(content)) {
      content = content.replace(regex, `${storageModule}.${method}`);
      requiredImports.add(storageModule);
      modified = true;
    }
  }
  
  // Add required imports if not already present
  for (const storageModule of requiredImports) {
    const importStatement = importMapping[storageModule];
    if (importStatement && !content.includes(importStatement)) {
      // Find the best place to add import (after existing imports)
      const importLines = content.split('\n');
      let insertIndex = 0;
      for (let i = 0; i < importLines.length; i++) {
        if (importLines[i].startsWith('import ') && !importLines[i].includes('from \'../storage\'')) {
          insertIndex = i + 1;
        }
      }
      importLines.splice(insertIndex, 0, importStatement);
      content = importLines.join('\n');
      modified = true;
    }
  }
  
  if (modified) {
    fs.writeFileSync(filePath, content);
    console.log(`Updated: ${filePath}`);
  }
}

// Process all API files
const apiDir = 'server/api';
const apiFiles = fs.readdirSync(apiDir)
  .filter(file => file.endsWith('.ts'))
  .map(file => path.join(apiDir, file));

apiFiles.forEach(processFile);
console.log('Storage import refactoring complete!');