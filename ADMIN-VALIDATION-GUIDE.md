# Admin Validation System for Resource Management

This guide explains how to implement proper admin validation for creating and updating resources like products, categories, users, and other administrative operations.

## Overview

The system uses a multi-layered approach to ensure only authorized users can perform administrative operations:

1. **Authentication**: Verify user identity via Supabase JWT tokens
2. **Role-based Authorization**: Check user roles (admin, staff, customer)
3. **Resource-specific Permissions**: Validate permissions for specific operations
4. **Audit Logging**: Track all administrative actions

## Implementation

### 1. Authentication Middleware (`server/middleware/adminAuth.ts`)

The enhanced authentication system validates Supabase JWT tokens and retrieves user profiles with role information:

```typescript
export const requireAuth = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ 
        error: 'Authentication required',
        message: 'Missing or invalid authorization header' 
      });
    }

    const token = authHeader.substring(7);
    
    // Verify JWT token with Supabase
    const { data: { user }, error } = await supabase.auth.getUser(token);
    
    if (error || !user) {
      return res.status(401).json({ 
        error: 'Invalid token',
        message: 'Authentication failed' 
      });
    }

    // Get user profile with role information
    const { data: profile } = await supabase
      .from('profiles')
      .select('role, first_name, last_name')
      .eq('id', user.id)
      .single();

    req.user = {
      id: user.id,
      email: user.email || '',
      role: profile?.role || 'customer'
    };

    next();
  } catch (error) {
    res.status(500).json({ 
      error: 'Authentication failed',
      message: 'Internal server error during authentication' 
    });
  }
};
```

### 2. Role-based Authorization

The system defines different access levels:

- **customer**: Basic user access (read products, manage own orders)
- **staff**: Limited admin access (update products, view orders)
- **manager**: Moderate admin access (create/update products, manage inventory)
- **admin**: Full resource management (create/update/delete products, categories, users)
- **system_admin**: Complete system access

```typescript
export const requireRole = (allowedRoles: string[]) => {
  return async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ 
        error: 'Authentication required',
        message: 'User not authenticated' 
      });
    }

    const userRole = req.user.role || 'customer';
    
    if (!allowedRoles.includes(userRole)) {
      return res.status(403).json({ 
        error: 'Insufficient permissions',
        message: `Access denied. Required roles: ${allowedRoles.join(', ')}`,
        userRole,
        requiredRoles: allowedRoles
      });
    }

    next();
  };
};
```

### 3. Resource-specific Permissions

Fine-grained permissions for specific operations:

```typescript
export const requireResourcePermission = (resource: string, action: 'create' | 'read' | 'update' | 'delete') => {
  return async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const userRole = req.user?.role || 'customer';
    
    const permissions = {
      admin: {
        products: ['create', 'read', 'update', 'delete'],
        categories: ['create', 'read', 'update', 'delete'],
        brands: ['create', 'read', 'update', 'delete'],
        users: ['create', 'read', 'update'],
        shipping: ['create', 'read', 'update', 'delete']
      },
      staff: {
        products: ['read', 'update'],
        categories: ['read'],
        orders: ['read', 'update']
      },
      customer: {
        products: ['read'],
        orders: ['create', 'read'],
        profile: ['read', 'update']
      }
    };

    const userPermissions = permissions[userRole];
    const resourcePermissions = userPermissions?.[resource];
    
    if (!resourcePermissions || !resourcePermissions.includes(action)) {
      return res.status(403).json({
        error: 'Insufficient permissions',
        message: `Cannot perform '${action}' on '${resource}' with role '${userRole}'`,
        resource,
        action,
        userRole
      });
    }

    next();
  };
};
```

### 4. Audit Logging

Track all administrative operations:

```typescript
export const auditLog = (action: string, resourceType: string) => {
  return async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const originalSend = res.send;
    
    res.send = function(body) {
      if (res.statusCode >= 200 && res.statusCode < 300) {
        const logEntry = {
          timestamp: new Date().toISOString(),
          userId: req.user?.id,
          userEmail: req.user?.email,
          userRole: req.user?.role,
          action,
          resourceType,
          method: req.method,
          path: req.path,
          ip: req.ip,
          statusCode: res.statusCode
        };
        
        console.log('AUDIT LOG:', JSON.stringify(logEntry));
      }
      
      return originalSend.call(this, body);
    };
    
    next();
  };
};
```

## Applied Examples

### Product Management Routes

#### Create Product (Admin Only)
```typescript
app.post("/api/products", 
  adminAuth, 
  requireResourcePermission('products', 'create'),
  auditLog('create', 'product'),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const productData = insertProductSchema.parse(req.body);
      const product = await storage.createProduct(productData);
      
      // Create activity with user context
      await storage.createActivity({
        type: "product_created",
        description: `New product added: ${productData.name} by ${req.user?.email}`,
        entityId: product.id,
        entityType: "product",
        metadata: { 
          productId: product.id,
          createdBy: req.user?.id,
          createdByEmail: req.user?.email
        }
      });
      
      res.status(201).json(product);
    } catch (error) {
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      res.status(500).json({ message: "Failed to create product" });
    }
  }
);
```

#### Update Product (Admin Only)
```typescript
app.patch("/api/products/:id", 
  adminAuth, 
  requireResourcePermission('products', 'update'),
  auditLog('update', 'product'),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const id = parseInt(req.params.id);
      const productData = insertProductSchema.partial().parse(req.body);
      
      const currentProduct = await storage.getProduct(id);
      if (!currentProduct) {
        return res.status(404).json({ message: "Product not found" });
      }
      
      const product = await storage.updateProduct(id, productData);
      
      // Create activity with user context
      await storage.createActivity({
        type: "product_updated",
        description: `Product updated: ${currentProduct.name} by ${req.user?.email}`,
        entityId: id,
        entityType: "product",
        metadata: { 
          productId: id,
          updatedBy: req.user?.id,
          updatedByEmail: req.user?.email,
          changes: Object.keys(productData)
        }
      });
      
      res.json(product);
    } catch (error) {
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      res.status(500).json({ message: "Failed to update product" });
    }
  }
);
```

### Category Management Routes

#### Create Category (Admin Only)
```typescript
app.post("/api/categories", 
  adminAuth, 
  requireResourcePermission('categories', 'create'),
  auditLog('create', 'category'),
  async (req: AuthenticatedRequest, res: Response) => {
    // Implementation with admin validation
  }
);
```

#### Update Category (Admin Only)
```typescript
app.patch("/api/categories/:id", 
  adminAuth, 
  requireResourcePermission('categories', 'update'),
  auditLog('update', 'category'),
  async (req: AuthenticatedRequest, res: Response) => {
    // Implementation with admin validation
  }
);
```

### User Management Routes

#### Create User (System Admin Only)
```typescript
app.post("/api/users", 
  [requireAuth, requireRole(['system_admin'])],
  requireResourcePermission('users', 'create'),
  auditLog('create', 'user'),
  async (req: AuthenticatedRequest, res: Response) => {
    // Implementation with system admin validation
  }
);
```

## Frontend Integration

### Authentication Headers

The frontend must include the Supabase session token in all API requests:

```typescript
// In your API client
const getAuthHeaders = async () => {
  const { data: { session } } = await supabase.auth.getSession();
  
  if (!session?.access_token) {
    throw new Error('Not authenticated');
  }
  
  return {
    'Authorization': `Bearer ${session.access_token}`,
    'Content-Type': 'application/json'
  };
};

// Making authenticated requests
const createProduct = async (productData) => {
  const headers = await getAuthHeaders();
  
  const response = await fetch('/api/products', {
    method: 'POST',
    headers,
    body: JSON.stringify(productData)
  });
  
  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Failed to create product');
  }
  
  return response.json();
};
```

### Error Handling

Handle authentication and authorization errors:

```typescript
const handleApiError = (error) => {
  if (error.status === 401) {
    // Redirect to login
    window.location.href = '/login';
  } else if (error.status === 403) {
    // Show permission denied message
    toast.error('You do not have permission to perform this action');
  } else {
    // Show generic error
    toast.error(error.message || 'An error occurred');
  }
};
```

## Security Benefits

1. **Token Validation**: Ensures requests come from authenticated users
2. **Role-based Access**: Prevents privilege escalation
3. **Resource Permissions**: Fine-grained control over operations
4. **Audit Trail**: Complete logging of administrative actions
5. **Error Messages**: Informative but secure error responses

## Testing Admin Validation

### Test Authentication
```bash
# Missing token
curl -X POST http://localhost:5000/api/products \
  -H "Content-Type: application/json" \
  -d '{"name":"Test Product"}'
# Expected: 401 Unauthorized

# Invalid token
curl -X POST http://localhost:5000/api/products \
  -H "Authorization: Bearer invalid_token" \
  -H "Content-Type: application/json" \
  -d '{"name":"Test Product"}'
# Expected: 401 Unauthorized
```

### Test Role Authorization
```bash
# Customer trying to create product
curl -X POST http://localhost:5000/api/products \
  -H "Authorization: Bearer customer_token" \
  -H "Content-Type: application/json" \
  -d '{"name":"Test Product"}'
# Expected: 403 Forbidden

# Admin creating product
curl -X POST http://localhost:5000/api/products \
  -H "Authorization: Bearer admin_token" \
  -H "Content-Type: application/json" \
  -d '{"name":"Test Product","sku":"TEST001","price":29.99}'
# Expected: 201 Created
```

This comprehensive validation system ensures that only authorized users can create and update resources, providing security and audit capabilities for your e-commerce platform.