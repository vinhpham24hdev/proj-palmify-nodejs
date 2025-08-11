import type { 
  GetCustomerDiscountsResponse, 
  CustomerDiscountsApiResponse,
  CustomerNotFoundError,
  AuthenticationRequiredError,
  InternalServerError
} from './customer-discounts';

/**
 * Type-safe client for the Customer Discounts API
 */
export class CustomerDiscountsApiClient {
  private baseUrl: string;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl.replace(/\/$/, ''); // Remove trailing slash
  }

  /**
   * Fetches all discounts for the authenticated customer
   * @param authToken - Bearer token for authentication
   * @returns Promise with customer discounts or error
   */
  async getCustomerDiscounts(authToken: string): Promise<CustomerDiscountsApiResponse> {
    try {
      const response = await fetch(`${this.baseUrl}/api/discounts/customer`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`,
        },
      });

      const data = await response.json();

      if (!response.ok) {
        return data as CustomerNotFoundError | AuthenticationRequiredError | InternalServerError;
      }

      return data as GetCustomerDiscountsResponse;
    } catch (error) {
      return {
        message: 'Failed to fetch customer discounts'
      } as InternalServerError;
    }
  }

  /**
   * Type guard to check if response is successful
   */
  static isSuccessResponse(response: CustomerDiscountsApiResponse): response is GetCustomerDiscountsResponse {
    return 'discounts' in response && 'customerId' in response;
  }

  /**
   * Type guard to check if response is a customer not found error
   */
  static isCustomerNotFoundError(response: CustomerDiscountsApiResponse): response is CustomerNotFoundError {
    return 'message' in response && response.message === 'Customer not found';
  }

  /**
   * Type guard to check if response is an authentication required error
   */
  static isAuthenticationRequiredError(response: CustomerDiscountsApiResponse): response is AuthenticationRequiredError {
    return 'message' in response && response.message === 'Authentication required';
  }

  /**
   * Type guard to check if response is an internal server error
   */
  static isInternalServerError(response: CustomerDiscountsApiResponse): response is InternalServerError {
    return 'message' in response && response.message === 'Failed to fetch customer discounts';
  }
}

/**
 * Utility functions for working with customer discounts
 */
export class CustomerDiscountUtils {
  /**
   * Filters discounts by category
   */
  static filterByCategory(discounts: GetCustomerDiscountsResponse['discounts'], category: string) {
    return discounts.filter(discount => discount.category === category);
  }

  /**
   * Gets only birthday special discounts
   */
  static getBirthdaySpecials(discounts: GetCustomerDiscountsResponse['discounts']) {
    return discounts.filter(discount => discount.isBirthdaySpecial);
  }

  /**
   * Gets discounts expiring soon (within specified days)
   */
  static getExpiringSoon(discounts: GetCustomerDiscountsResponse['discounts'], withinDays: number = 7) {
    return discounts.filter(discount => 
      discount.daysUntilExpiry !== null && 
      discount.daysUntilExpiry <= withinDays && 
      discount.daysUntilExpiry > 0
    );
  }

  /**
   * Sorts discounts by expiry date (soonest first)
   */
  static sortByExpiry(discounts: GetCustomerDiscountsResponse['discounts']) {
    return discounts.sort((a, b) => {
      if (a.daysUntilExpiry === null && b.daysUntilExpiry === null) return 0;
      if (a.daysUntilExpiry === null) return 1;
      if (b.daysUntilExpiry === null) return -1;
      return a.daysUntilExpiry - b.daysUntilExpiry;
    });
  }

  /**
   * Gets the best discount for a given order amount
   */
  static getBestDiscount(
    discounts: GetCustomerDiscountsResponse['discounts'], 
    orderAmount: number
  ) {
    const applicableDiscounts = discounts.filter(discount => {
      if (discount.minimumOrderAmount && orderAmount < discount.minimumOrderAmount) {
        return false;
      }
      return true;
    });

    // Sort by discount value (highest first) and return the best one
    return applicableDiscounts.sort((a, b) => {
      if (a.type === 'percentage' && b.type === 'percentage') {
        return b.value - a.value;
      }
      if (a.type === 'fixed_amount' && b.type === 'fixed_amount') {
        return b.value - a.value;
      }
      // Mixed types - prefer percentage for larger orders, fixed for smaller
      if (a.type === 'percentage') return orderAmount > 100 ? -1 : 1;
      if (b.type === 'percentage') return orderAmount > 100 ? 1 : -1;
      return 0;
    })[0] || null;
  }
}

// Example usage:
/*
const client = new CustomerDiscountsApiClient('https://your-api-domain.com');

async function loadCustomerDiscounts(authToken: string) {
  const response = await client.getCustomerDiscounts(authToken);
  
  if (CustomerDiscountsApiClient.isSuccessResponse(response)) {
    console.log(`Found ${response.totalCount} discounts for customer`);
    
    // Get birthday specials
    const birthdaySpecials = CustomerDiscountUtils.getBirthdaySpecials(response.discounts);
    
    // Get expiring soon
    const expiring = CustomerDiscountUtils.getExpiringSoon(response.discounts, 3);
    
    // Get best discount for $50 order
    const bestDiscount = CustomerDiscountUtils.getBestDiscount(response.discounts, 50);
    
    return {
      allDiscounts: response.discounts,
      birthdaySpecials,
      expiring,
      bestDiscount
    };
  } else if (CustomerDiscountsApiClient.isCustomerNotFoundError(response)) {
    console.error('Customer not found');
  } else if (CustomerDiscountsApiClient.isAuthenticationRequiredError(response)) {
    console.error('Authentication required');
  } else {
    console.error('API error:', response.message);
  }
}
*/