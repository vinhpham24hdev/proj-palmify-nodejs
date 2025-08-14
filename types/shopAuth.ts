// =============================================================================
// SHARED SHOP AUTH TYPES
// =============================================================================
// This file provides comprehensive TypeScript types for all shop authentication API endpoints.
// Used by both client and server for type safety and API contract enforcement.

import { ParamsDictionary } from 'express-serve-static-core';

// Core Authentication Data Models
export interface ShopCustomer {
  id: string;
  firstName?: string | null;
  lastName?: string | null;
  name?: string | null;
  email: string;
  phone?: string | null;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  zipCode?: string | null;
  birthMonth?: number | null;
  birthDay?: number | null;
  birthYear?: number | null;
  ageGroup?: string | null;
  gender?: string | null;
  languagePreference?: string | null;
  referrer?: string | null;
  marketingConsent?: boolean | null;
  termsAccepted?: boolean | null;
  privacyPolicyAccepted?: boolean | null;
  dataCollectionConsent?: boolean | null;
  emailNotifications?: boolean | null;
  mobileAppPush?: boolean | null;
  totalSpent?: number | null;
  isActive?: boolean | null;
  createdAt: Date | string | null;
  updatedAt?: Date | string | null;
}

export interface AuthTokens {
  access_token: string;
  refresh_token: string;
  expires_at?: number;
  expires_in: number;
  token_type: string;
  user?: any;
}

export interface AuthInfo {
  userId: string;
  emailConfirmed: boolean;
  needsLogin: boolean;
}

// =============================================================================
// LOGIN ENDPOINT TYPES
// =============================================================================

// Express Parameter Types
export interface LoginParams extends ParamsDictionary {}

// Request Body
export interface LoginRequestBody {
  email: string;
  password: string;
}

// Query Parameters
export interface LoginQuery {
  [key: string]: string | string[] | undefined;
}

// Success Response
export interface LoginSuccessResponse {
  message: string;
  customer: ShopCustomer;
  auth: AuthTokens;
}

// Error Response
export interface LoginErrorResponse {
  message: string;
  errors?: any[];
  debug?: any;
}

// Union Response Type
export type LoginResponse = LoginSuccessResponse | LoginErrorResponse;

// =============================================================================
// REFRESH TOKEN ENDPOINT TYPES
// =============================================================================

// Express Parameter Types
export interface RefreshTokenParams extends ParamsDictionary {}

// Request Body
export interface RefreshTokenRequestBody {
  refreshToken?: string;
  refresh_token?: string;
}

// Query Parameters
export interface RefreshTokenQuery {
  [key: string]: string | string[] | undefined;
}

// Success Response
export interface RefreshTokenSuccessResponse {
  message: string;
  auth: AuthTokens;
}

// Error Response
export interface RefreshTokenErrorResponse {
  message: string;
}

// Union Response Type
export type RefreshTokenResponse = RefreshTokenSuccessResponse | RefreshTokenErrorResponse;

// =============================================================================
// PROFILE ENDPOINT TYPES
// =============================================================================

// Express Parameter Types
export interface GetProfileParams extends ParamsDictionary {}

// Request Body
export interface GetProfileRequestBody {}

// Query Parameters
export interface GetProfileQuery {
  [key: string]: string | string[] | undefined;
}

// Success Response
export interface GetProfileSuccessResponse {
  customer: ShopCustomer;
}

// Error Response
export interface GetProfileErrorResponse {
  error?: string;
  message?: string;
}

// Union Response Type
export type GetProfileResponse = GetProfileSuccessResponse | GetProfileErrorResponse;

// =============================================================================
// UPDATE PROFILE ENDPOINT TYPES
// =============================================================================

// Express Parameter Types
export interface UpdateProfileParams extends ParamsDictionary {}

// Request Body (partial customer data for updates)
export interface UpdateProfileRequestBody {
  firstName?: string;
  lastName?: string;
  name?: string;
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
  // Fields that should not be updated via this endpoint
  id?: never;
  email?: never;
  totalSpent?: never;
  isActive?: never;
  createdAt?: never;
  updatedAt?: never;
}

// Query Parameters
export interface UpdateProfileQuery {
  [key: string]: string | string[] | undefined;
}

// Success Response
export interface UpdateProfileSuccessResponse {
  message: string;
  customer: ShopCustomer;
}

// Error Response
export interface UpdateProfileErrorResponse {
  message: string;
  errors?: any[];
}

// Union Response Type
export type UpdateProfileResponse = UpdateProfileSuccessResponse | UpdateProfileErrorResponse;

// =============================================================================
// REGISTER ENDPOINT TYPES
// =============================================================================

// Express Parameter Types
export interface RegisterParams extends ParamsDictionary {}

// Request Body
export interface RegisterRequestBody {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  phone?: string;
  ageGroup?: string;
  languagePreference?: string;
  birthMonth?: number;
  birthDay?: number;
  gender?: string;
  referrer?: string;
  termsAccepted: boolean;
  privacyPolicyAccepted?: boolean;
  dataCollectionConsent?: boolean;
  marketingConsent?: boolean;
  emailNotifications?: boolean;
  mobileAppPush?: boolean;
}

// Query Parameters
export interface RegisterQuery {
  [key: string]: string | string[] | undefined;
}

// Authentication Data Types for Register Response - matching Flutter class
export interface RegisterAuthenticationData {
  userId: string;
  emailConfirmed?: boolean;
  needsLogin?: boolean;
}

export interface AuthenticationData {
  access_token: string;
  refresh_token: string;
  expires_at: number;
  expires_in: number;
  token_type: string;
  user: {
    id: string;
    email: string;
    role: string;
  };
}

// UserProfile type for register response (customer data)
export interface UserProfile {
  id: string;
  firstName: string;
  lastName: string;
  name: string;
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
  marketingConsent: boolean;
  termsAccepted: boolean;
  privacyPolicyAccepted: boolean;
  dataCollectionConsent: boolean;
  emailNotifications: boolean;
  mobileAppPush: boolean;
  totalSpent: number;
  isActive: boolean;
  createdAt: string;
}

// Success Response - matches your RegisterResponse class exactly
export interface RegisterSuccessResponse {
  message?: string;
  customer?: UserProfile;
  auth?: RegisterAuthenticationData;
  session?: AuthenticationData;
}

// Error Response
export interface RegisterErrorResponse {
  message: string;
  error?: string;
  received?: {
    firstName: boolean;
    lastName: boolean;
    email: boolean;
    password: boolean;
  };
  debug?: {
    environment: string;
    hasUrl: boolean;
    hasServiceKey: boolean;
  };
}

// Union Response Type
export type RegisterResponse = RegisterSuccessResponse | RegisterErrorResponse;

// =============================================================================
// CHECK EMAIL ENDPOINT TYPES
// =============================================================================

// Express Parameter Types
export interface CheckEmailParams extends ParamsDictionary {}

// Request Body
export interface CheckEmailRequestBody {
  email: string;
}

// Query Parameters
export interface CheckEmailQuery {
  [key: string]: string | string[] | undefined;
}

// Success Response
export interface CheckEmailSuccessResponse {
  available: boolean;
  message: string;
}

// Error Response
export interface CheckEmailErrorResponse {
  message: string;
}

// Union Response Type
export type CheckEmailResponse = CheckEmailSuccessResponse | CheckEmailErrorResponse;

// =============================================================================
// REGISTRATION OPTIONS ENDPOINT TYPES
// =============================================================================

// Express Parameter Types
export interface RegistrationOptionsParams extends ParamsDictionary {}

// Request Body
export interface RegistrationOptionsRequestBody {}

// Query Parameters
export interface RegistrationOptionsQuery {
  [key: string]: string | string[] | undefined;
}

// Option Item Type
export interface OptionItem {
  value: string;
  label: string;
}

// Success Response
export interface RegistrationOptionsSuccessResponse {
  ageGroups: OptionItem[];
  languages: OptionItem[];
  genders: OptionItem[];
  months: OptionItem[];
}

// Error Response
export interface RegistrationOptionsErrorResponse {
  message: string;
}

// Union Response Type
export type RegistrationOptionsResponse = RegistrationOptionsSuccessResponse | RegistrationOptionsErrorResponse;

// =============================================================================
// EXPRESS RESPONSE TYPES (UNION OF SUCCESS/ERROR)
// =============================================================================

export type LoginApiResponse = LoginSuccessResponse | LoginErrorResponse;
export type RefreshTokenApiResponse = RefreshTokenSuccessResponse | RefreshTokenErrorResponse;
export type GetProfileApiResponse = GetProfileSuccessResponse | GetProfileErrorResponse;
export type UpdateProfileApiResponse = UpdateProfileSuccessResponse | UpdateProfileErrorResponse;
export type RegisterApiResponse = RegisterSuccessResponse | RegisterErrorResponse;
export type CheckEmailApiResponse = CheckEmailSuccessResponse | CheckEmailErrorResponse;
export type RegistrationOptionsApiResponse = RegistrationOptionsSuccessResponse | RegistrationOptionsErrorResponse;