import type { ParamsDictionary } from 'express-serve-static-core';
import type { Customer, InsertCustomer } from '../shared/schema';

// ==============================================
// SHARED DATA MODELS
// ==============================================

export interface CustomerModel extends Customer {
  id: number;
  firstName: string;
  lastName: string;
  name: string | null;
  email: string;
  phone: string | null;
  address: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  zipCode: string | null;
  birthMonth: number | null;
  birthDay: number | null;
  birthYear: number | null;
  ageGroup: string | null;
  gender: string | null;
  languagePreference: string | null;
  referrer: string | null;
  marketingConsent: boolean | null;
  termsAccepted: boolean | null;
  privacyPolicyAccepted: boolean | null;
  dataCollectionConsent: boolean | null;
  emailNotifications: boolean | null;
  mobileAppPush: boolean | null;
  totalSpent: number | null;
  isActive: boolean | null;
  createdAt: Date | null;
  updatedAt: Date | null;
}

export interface CreateCustomerRequestBody {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  address?: string;
  city?: string;
  state?: string;
  country?: string;
  zipCode?: string;
  birthMonth?: number;
  birthDay?: number;
  birthYear?: number;
  ageGroup?: string;
  gender?: string;
  languagePreference?: string;
  referrer?: string;
  marketingConsent?: boolean;
  termsAccepted?: boolean;
  privacyPolicyAccepted?: boolean;
  dataCollectionConsent?: boolean;
  emailNotifications?: boolean;
  mobileAppPush?: boolean;
}

export interface UpdateCustomerRequestBody extends Partial<CreateCustomerRequestBody> {}

export interface DeleteCustomerSuccessResponse {
  message: string;
}

export interface CustomerErrorResponse {
  message: string;
  errors?: Array<{
    field: string;
    message: string;
  }>;
}

export interface PaginatedCustomersResponse {
  customers: CustomerModel[];
  pagination: {
    page: number;
    limit: number;
    totalCustomers: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
}

export interface CustomerRewardPointsModel {
  totalPoints: number;
  availablePoints: number;
  expiredPoints: number;
  transactions: Array<{
    id: number;
    type: string;
    points: number;
    description: string;
    createdAt: Date;
  }>;
}

export interface CustomerTagModel {
  id: number;
  customerId: string;
  tagId: number;
  tag: {
    id: number;
    name: string;
    color: string;
  };
}

export interface CustomerMembershipDiscountModel {
  discountPercentage: number;
  membershipLevel: string | null;
}

export interface CustomerReferralCodeModel {
  id: number;
  code: string;
  customerId: string;
  isActive: boolean;
  createdAt: Date;
}

export interface CustomerReferralModel {
  id: number;
  referrerCustomerId: string;
  referredCustomerId: string;
  rewardClaimed: boolean;
  createdAt: Date;
}

// ==============================================
// GET /api/customers - Get all customers (authenticated)
// ==============================================

export interface GetCustomersParams extends ParamsDictionary {}
export interface GetCustomersRequestBody {}
export interface GetCustomersQuery {
  page?: string;
  limit?: string;
  search?: string;
  sortBy?: string;
  sortOrder?: string;
}
export type GetCustomersResponse = PaginatedCustomersResponse | CustomerErrorResponse;

// ==============================================
// GET /api/customers/:id - Get single customer (authenticated)
// ==============================================

export interface GetCustomerByIdParams extends ParamsDictionary {
  id: string;
}
export interface GetCustomerByIdRequestBody {}
export interface GetCustomerByIdQuery {}
export type GetCustomerByIdResponse = CustomerModel | CustomerErrorResponse;

// ==============================================
// POST /api/customers - Create new customer (authenticated)
// ==============================================

export interface PostCustomersParams extends ParamsDictionary {}
export interface PostCustomersRequestBody extends CreateCustomerRequestBody {}
export interface PostCustomersQuery {}
export type PostCustomersResponse = CustomerModel | CustomerErrorResponse;

// ==============================================
// PATCH /api/customers/:id - Update customer (authenticated)
// ==============================================

export interface PatchCustomerParams extends ParamsDictionary {
  id: string;
}
export interface PatchCustomerRequestBody extends UpdateCustomerRequestBody {}
export interface PatchCustomerQuery {}
export type PatchCustomerResponse = CustomerModel | CustomerErrorResponse;

// ==============================================
// DELETE /api/customers/:id - Delete customer (authenticated)
// ==============================================

export interface DeleteCustomerParams extends ParamsDictionary {
  id: string;
}
export interface DeleteCustomerRequestBody {}
export interface DeleteCustomerQuery {}
export type DeleteCustomerResponse = DeleteCustomerSuccessResponse | CustomerErrorResponse;

// ==============================================
// GET /api/customers/:id/reward-points - Get customer reward points (authenticated)
// ==============================================

export interface GetCustomerRewardPointsParams extends ParamsDictionary {
  id: string;
}
export interface GetCustomerRewardPointsRequestBody {}
export interface GetCustomerRewardPointsQuery {}
export type GetCustomerRewardPointsResponse = CustomerRewardPointsModel | CustomerErrorResponse;

// ==============================================
// GET /api/customers/:id/tags - Get customer tags (authenticated)
// ==============================================

export interface GetCustomerTagsParams extends ParamsDictionary {
  id: string;
}
export interface GetCustomerTagsRequestBody {}
export interface GetCustomerTagsQuery {}
export type GetCustomerTagsResponse = CustomerTagModel[] | CustomerErrorResponse;

// ==============================================
// POST /api/customers/:id/tags - Add tag to customer (authenticated)
// ==============================================

export interface PostCustomerTagsParams extends ParamsDictionary {
  id: string;
}
export interface PostCustomerTagsRequestBody {
  tagId: number;
}
export interface PostCustomerTagsQuery {}
export type PostCustomerTagsResponse = CustomerTagModel | CustomerErrorResponse;

// ==============================================
// DELETE /api/customers/:id/tags/:tagId - Remove tag from customer (authenticated)
// ==============================================

export interface DeleteCustomerTagParams extends ParamsDictionary {
  id: string;
  tagId: string;
}
export interface DeleteCustomerTagRequestBody {}
export interface DeleteCustomerTagQuery {}
export type DeleteCustomerTagResponse = DeleteCustomerSuccessResponse | CustomerErrorResponse;

// ==============================================
// GET /api/customers/:id/membership-discount - Get customer membership discount (authenticated)
// ==============================================

export interface GetCustomerMembershipDiscountParams extends ParamsDictionary {
  id: string;
}
export interface GetCustomerMembershipDiscountRequestBody {}
export interface GetCustomerMembershipDiscountQuery {}
export type GetCustomerMembershipDiscountResponse = CustomerMembershipDiscountModel | CustomerErrorResponse;

// ==============================================
// GET /api/customers/:id/referral-code - Get customer referral code (authenticated)
// ==============================================

export interface GetCustomerReferralCodeParams extends ParamsDictionary {
  id: string;
}
export interface GetCustomerReferralCodeRequestBody {}
export interface GetCustomerReferralCodeQuery {}
export type GetCustomerReferralCodeResponse = CustomerReferralCodeModel | CustomerErrorResponse;

// ==============================================
// GET /api/customers/:id/referrals - Get customer referrals (authenticated)
// ==============================================

export interface GetCustomerReferralsParams extends ParamsDictionary {
  id: string;
}
export interface GetCustomerReferralsRequestBody {}
export interface GetCustomerReferralsQuery {}
export type GetCustomerReferralsResponse = CustomerReferralModel[] | CustomerErrorResponse;