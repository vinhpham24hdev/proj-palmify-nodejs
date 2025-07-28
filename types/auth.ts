import { ParamsDictionary } from 'express-serve-static-core';

// ===================================
// EXPRESS PARAMETER INTERFACES
// ===================================

// GET /api/auth/user - Get current user session
export interface GetAuthUserParams extends ParamsDictionary {}
export interface GetAuthUserRequestBody {}
export interface GetAuthUserQuery {}
export type GetAuthUserResponse = {
  id: string;
  email: string;
  role?: string;
  [key: string]: any;
} | {
  message: string;
}

// GET /api/auth/me - Get authenticated user info  
export interface GetAuthMeParams extends ParamsDictionary {}
export interface GetAuthMeRequestBody {}
export interface GetAuthMeQuery {}
export interface GetAuthMeResponse {
  id: string;
  email: string;
  role?: string;
  [key: string]: any;
}

// POST /api/auth/logout - Unified logout API
export interface PostAuthLogoutParams extends ParamsDictionary {}
export interface PostAuthLogoutRequestBody {}
export interface PostAuthLogoutQuery {}
export type PostAuthLogoutResponse = {
  success: true;
  message: string;
  results: {
    supabaseLogout: boolean;
    sessionCleared: boolean;
    userRole: string;
    userId: string | null;
    userEmail: string | null;
    supabaseError: string | null;
  };
  timestamp: string;
  note: string;
} | {
  success: false;
  message: string;
  error: string;
}

// GET /api/users - Get all system users with pagination and search
export interface GetUsersParams extends ParamsDictionary {}
export interface GetUsersRequestBody {}
export interface GetUsersQuery {
  page?: string;
  limit?: string;
  search?: string;
}
export type GetUsersResponse = {
  users: UserProfile[];
  pagination: {
    page: number;
    limit: number;
    totalCount: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
  search: string | null;
} | {
  message: string;
  error?: string;
}

// GET /api/users/:id - Get user by ID
export interface GetUserByIdParams extends ParamsDictionary {
  id: string;
}
export interface GetUserByIdRequestBody {}
export interface GetUserByIdQuery {}
export type GetUserByIdResponse = UserProfile | {
  message: string;
  error?: string;
}

// POST /api/users - Create new user
export interface PostUsersParams extends ParamsDictionary {}
export interface PostUsersRequestBody {
  email: string;
  firstName: string;
  lastName: string;
  password: string;
  role: 'staff' | 'admin' | 'system_admin';
  phone?: string;
}
export interface PostUsersQuery {}
export type PostUsersResponse = UserProfile | {
  message: string;
  errors?: Array<{
    code: string;
    expected?: any;
    received?: any;
    path: Array<string | number>;
    message: string;
  }>;
}

// PATCH /api/users/:id - Update user
export interface PatchUserParams extends ParamsDictionary {
  id: string;
}
export interface PatchUserRequestBody {
  email?: string;
  firstName?: string;
  lastName?: string;
  password?: string;
  role?: 'staff' | 'admin' | 'system_admin';
  phone?: string;
}
export interface PatchUserQuery {}
export type PatchUserResponse = UserProfile | {
  message: string;
  errors?: Array<{
    code: string;
    expected?: any;
    received?: any;
    path: Array<string | number>;
    message: string;
  }>;
}

// DELETE /api/users/:id - Delete user
export interface DeleteUserParams extends ParamsDictionary {
  id: string;
}
export interface DeleteUserRequestBody {}
export interface DeleteUserQuery {}
export type DeleteUserResponse = void | {
  message: string;
}

// ===================================
// DATA MODEL INTERFACES
// ===================================

export interface UserProfile {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  role: string;
  phone: string | null;
  createdAt: Date | string | null;
  updatedAt: Date | string | null;
}

export interface LogoutResults {
  supabaseLogout: boolean;
  sessionCleared: boolean;
  userRole: string;
  userId: string | null;
  userEmail: string | null;
  supabaseError: string | null;
}

export interface UserSession {
  id: string;
  email: string;
  role?: string;
  [key: string]: any;
}

export interface CreateUserData {
  email: string;
  firstName: string;
  lastName: string;
  password: string;
  role: 'staff' | 'admin' | 'system_admin';
  phone?: string;
}

export interface UpdateUserData {
  email?: string;
  firstName?: string;
  lastName?: string;
  password?: string;
  role?: 'staff' | 'admin' | 'system_admin';
  phone?: string;
}

export interface ValidationError {
  code: string;
  expected?: any;
  received?: any;
  path: Array<string | number>;
  message: string;
}

export interface ErrorResponse {
  message: string;
  errors?: ValidationError[];
}

export interface SuccessLogoutResponse {
  success: true;
  message: string;
  results: LogoutResults;
  timestamp: string;
  note: string;
}

export interface ErrorLogoutResponse {
  success: false;
  message: string;
  error: string;
}

export interface PaginationInfo {
  page: number;
  limit: number;
  totalCount: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface UsersListResponse {
  users: UserProfile[];
  pagination: PaginationInfo;
  search: string | null;
}