// Shared types for memberships API
// This file provides type safety for both client and server

import { ParamsDictionary } from 'express-serve-static-core';
import { 
  MembershipLevel, 
  CustomerMembership, 
  InsertMembershipLevel, 
  InsertCustomerMembership 
} from '../shared/schema';

// ============================================================================
// DATABASE MODELS
// ============================================================================

export interface MembershipLevelModel extends MembershipLevel {}

export interface CustomerMembershipModel extends CustomerMembership {}

export interface CustomerMembershipWithLevel {
  id: number;
  customerId: string;
  membershipLevelId: number;
  totalSpent: number;
  createdAt: Date | null;
  membershipLevel: {
    id: number;
    name: string;
    minSpendAmount: number;
    discountPercentage: number;
    benefits: string[] | null;
    color: string | null;
  } | null;
}

export interface CustomerMembershipWithLevelAndCustomer {
  id: number;
  customerId: string;
  membershipLevelId: number;
  totalSpent: number;
  createdAt: Date | null;
  customer: {
    id: string;
    name: string | null;
    email: string;
  } | null;
  membershipLevel: {
    id: number;
    name: string;
    minSpendAmount: number;
    discountPercentage: number;
    color: string | null;
  } | null;
}

// ============================================================================
// REQUEST BODY TYPES
// ============================================================================

export interface CreateMembershipLevelRequestBody extends InsertMembershipLevel {}

export interface UpdateMembershipLevelRequestBody extends Partial<InsertMembershipLevel> {}

export interface CreateCustomerMembershipRequestBody extends InsertCustomerMembership {}

export interface UpdateCustomerMembershipRequestBody extends Partial<InsertCustomerMembership> {}

// ============================================================================
// EXPRESS PARAMETER TYPES
// ============================================================================

// Membership Levels Parameters
export interface GetMembershipLevelsParams extends ParamsDictionary {}
export interface GetMembershipLevelParams extends ParamsDictionary {
  id: string;
}
export interface PostMembershipLevelParams extends ParamsDictionary {}
export interface PatchMembershipLevelParams extends ParamsDictionary {
  id: string;
}
export interface DeleteMembershipLevelParams extends ParamsDictionary {
  id: string;
}
export interface PostMembershipLevelResetParams extends ParamsDictionary {}

// Customer Memberships Parameters
export interface GetCustomerMembershipsParams extends ParamsDictionary {}
export interface GetCustomerMembershipParams extends ParamsDictionary {
  customerId: string;
}
export interface PostCustomerMembershipParams extends ParamsDictionary {}
export interface PatchCustomerMembershipParams extends ParamsDictionary {
  id: string;
}
export interface DeleteCustomerMembershipParams extends ParamsDictionary {
  id: string;
}

// ============================================================================
// REQUEST BODY TYPES FOR EXPRESS GENERICS
// ============================================================================

// Membership Levels Request Bodies
export interface GetMembershipLevelsRequestBody {}
export interface GetMembershipLevelRequestBody {}
export interface PostMembershipLevelRequestBody extends CreateMembershipLevelRequestBody {}
export interface PatchMembershipLevelRequestBody extends UpdateMembershipLevelRequestBody {}
export interface DeleteMembershipLevelRequestBody {}
export interface PostMembershipLevelResetRequestBody {}

// Customer Memberships Request Bodies
export interface GetCustomerMembershipsRequestBody {}
export interface GetCustomerMembershipRequestBody {}
export interface PostCustomerMembershipRequestBody extends CreateCustomerMembershipRequestBody {}
export interface PatchCustomerMembershipRequestBody extends UpdateCustomerMembershipRequestBody {}
export interface DeleteCustomerMembershipRequestBody {}

// ============================================================================
// QUERY TYPES FOR EXPRESS GENERICS
// ============================================================================

// Membership Levels Queries
export interface GetMembershipLevelsQuery {}
export interface GetMembershipLevelQuery {}
export interface PostMembershipLevelQuery {}
export interface PatchMembershipLevelQuery {}
export interface DeleteMembershipLevelQuery {}
export interface PostMembershipLevelResetQuery {}

// Customer Memberships Queries
export interface GetCustomerMembershipsQuery {}
export interface GetCustomerMembershipQuery {}
export interface PostCustomerMembershipQuery {}
export interface PatchCustomerMembershipQuery {}
export interface DeleteCustomerMembershipQuery {}

// ============================================================================
// SUCCESS RESPONSE TYPES
// ============================================================================

// Membership Levels Responses
export interface GetMembershipLevelsSuccessResponse {
  success: true;
  data: MembershipLevelModel[];
}

export interface GetMembershipLevelSuccessResponse {
  success: true;
  data: MembershipLevelModel;
}

export interface PostMembershipLevelSuccessResponse extends MembershipLevelModel {}

export interface PatchMembershipLevelSuccessResponse extends MembershipLevelModel {}

export interface DeleteMembershipLevelSuccessResponse {
  success: true;
}

export interface PostMembershipLevelResetSuccessResponse {
  success: true;
  message: string;
  levels: MembershipLevelModel[];
}

// Customer Memberships Responses
export interface GetCustomerMembershipsSuccessResponse extends Array<CustomerMembershipWithLevelAndCustomer> {}

export interface GetCustomerMembershipSuccessResponse extends CustomerMembershipWithLevel {}

export interface PostCustomerMembershipSuccessResponse extends CustomerMembershipModel {}

export interface PatchCustomerMembershipSuccessResponse extends CustomerMembershipModel {}

export interface DeleteCustomerMembershipSuccessResponse {
  success: true;
}

// ============================================================================
// ERROR RESPONSE TYPES
// ============================================================================

export interface MembershipErrorResponse {
  error: string;
  details?: string | string[];
}

export interface MembershipValidationErrorResponse {
  error: string;
  details: string[];
}

// ============================================================================
// UNION RESPONSE TYPES FOR EXPRESS GENERICS
// ============================================================================

// Membership Levels Response Unions
export type GetMembershipLevelsResponse = MembershipLevelModel[] | MembershipErrorResponse;
export type GetMembershipLevelResponse = MembershipLevelModel | MembershipErrorResponse;
export type PostMembershipLevelResponse = MembershipLevelModel | MembershipErrorResponse | MembershipValidationErrorResponse;
export type PatchMembershipLevelResponse = MembershipLevelModel | MembershipErrorResponse | MembershipValidationErrorResponse;
export type DeleteMembershipLevelResponse = DeleteMembershipLevelSuccessResponse | MembershipErrorResponse;
export type PostMembershipLevelResetResponse = PostMembershipLevelResetSuccessResponse | MembershipErrorResponse;

// Customer Memberships Response Unions
export type GetCustomerMembershipsResponse = CustomerMembershipWithLevelAndCustomer[] | MembershipErrorResponse;
export type GetCustomerMembershipResponse = CustomerMembershipWithLevel | MembershipErrorResponse;
export type PostCustomerMembershipResponse = CustomerMembershipModel | MembershipErrorResponse | MembershipValidationErrorResponse;
export type PatchCustomerMembershipResponse = CustomerMembershipModel | MembershipErrorResponse | MembershipValidationErrorResponse;
export type DeleteCustomerMembershipResponse = DeleteCustomerMembershipSuccessResponse | MembershipErrorResponse;