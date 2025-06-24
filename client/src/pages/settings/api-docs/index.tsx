import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Link } from "wouter";
import { Copy, ExternalLink } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function ApiDocs() {
  const { toast } = useToast();

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Copied to clipboard",
      description: "The code has been copied to your clipboard.",
    });
  };

  const endpoints = [
    {
      category: "Authentication",
      items: [
        {
          method: "POST",
          path: "/api/auth/login",
          description: "Authenticate user with username and password",
          params: ["username", "password"]
        }
      ]
    },
    {
      category: "Customers",
      items: [
        {
          method: "GET",
          path: "/api/customers",
          description: "Get all customers",
          params: []
        },
        {
          method: "GET",
          path: "/api/customers/:id",
          description: "Get customer by ID",
          params: ["id (path parameter)"]
        },
        {
          method: "POST",
          path: "/api/customers",
          description: "Create new customer",
          params: ["name", "email", "phone", "address", "city", "state", "zipCode"]
        },
        {
          method: "PATCH",
          path: "/api/customers/:id",
          description: "Update customer information",
          params: ["id (path parameter)", "name", "email", "phone", "address"]
        },
        {
          method: "DELETE",
          path: "/api/customers/:id",
          description: "Delete customer",
          params: ["id (path parameter)"]
        }
      ]
    },
    {
      category: "Products",
      items: [
        {
          method: "GET",
          path: "/api/products",
          description: "Get all products",
          params: []
        },
        {
          method: "GET",
          path: "/api/products/:id",
          description: "Get product by ID",
          params: ["id (path parameter)"]
        },
        {
          method: "POST",
          path: "/api/products",
          description: "Create new product",
          params: ["name", "sku", "price", "description", "stockQuantity"]
        },
        {
          method: "PATCH",
          path: "/api/products/:id",
          description: "Update product information",
          params: ["id (path parameter)", "name", "price", "stockQuantity"]
        },
        {
          method: "DELETE",
          path: "/api/products/:id",
          description: "Delete product",
          params: ["id (path parameter)"]
        }
      ]
    },
    {
      category: "Orders",
      items: [
        {
          method: "GET",
          path: "/api/orders",
          description: "Get all orders",
          params: []
        },
        {
          method: "GET",
          path: "/api/orders/:id",
          description: "Get order by ID",
          params: ["id (path parameter)"]
        },
        {
          method: "POST",
          path: "/api/orders",
          description: "Create new order",
          params: ["customerId", "shippingMethodId", "paymentMethodId", "totalAmount"]
        },
        {
          method: "PATCH",
          path: "/api/orders/:id",
          description: "Update order status",
          params: ["id (path parameter)", "status"]
        },
        {
          method: "GET",
          path: "/api/orders/:orderId/items",
          description: "Get order items",
          params: ["orderId (path parameter)"]
        }
      ]
    },
    {
      category: "Mobile App Order API",
      items: [
        {
          method: "GET",
          path: "/api/mobile/orders/:customerId",
          description: "Get customer orders with pagination and filtering for mobile app",
          params: ["customerId (path)", "page (query)", "limit (query)", "status (query)", "search (query)"]
        },
        {
          method: "GET",
          path: "/api/mobile/orders/:customerId/:orderId",
          description: "Get detailed order with full item details for mobile app",
          params: ["customerId (path)", "orderId (path)"]
        },
        {
          method: "POST",
          path: "/api/mobile/orders",
          description: "Create order from cart for mobile app",
          params: ["customerId", "cartItems", "shippingAddress", "paymentMethodId", "shippingMethodId", "notes"]
        },
        {
          method: "GET",
          path: "/api/mobile/orders/:customerId/:orderId/tracking",
          description: "Track order status with timeline for mobile app",
          params: ["customerId (path)", "orderId (path)"]
        },
        {
          method: "POST",
          path: "/api/mobile/orders/:customerId/:orderId/cancel",
          description: "Cancel order for mobile app",
          params: ["customerId (path)", "orderId (path)", "reason (body)"]
        },
        {
          method: "GET",
          path: "/api/mobile/orders/:customerId/stats",
          description: "Get order statistics for mobile app dashboard",
          params: ["customerId (path parameter)"]
        }
      ]
    },
    {
      category: "Shop API",
      items: [
        {
          method: "POST",
          path: "/api/shop/register",
          description: "Register new customer account",
          params: ["name", "email", "phone", "address", "city", "state", "zipCode"]
        },
        {
          method: "POST",
          path: "/api/shop/login",
          description: "Customer login",
          params: ["email", "password"]
        },
        {
          method: "GET",
          path: "/api/shop/products",
          description: "Get products for shop frontend",
          params: []
        },
        {
          method: "GET",
          path: "/api/shop/cart/:customerId",
          description: "Get customer's cart items",
          params: ["customerId (path parameter)"]
        },
        {
          method: "POST",
          path: "/api/shop/cart",
          description: "Add item to cart",
          params: ["customerId", "productId", "quantity"]
        }
      ]
    }
  ];

  const getMethodColor = (method: string) => {
    switch (method) {
      case "GET":
        return "bg-green-100 text-green-800 dark:bg-green-800 dark:text-green-100";
      case "POST":
        return "bg-blue-100 text-blue-800 dark:bg-blue-800 dark:text-blue-100";
      case "PATCH":
        return "bg-yellow-100 text-yellow-800 dark:bg-yellow-800 dark:text-yellow-100";
      case "DELETE":
        return "bg-red-100 text-red-800 dark:bg-red-800 dark:text-red-100";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-100";
    }
  };

  const exampleRequests = {
    customers: `// Create new customer
fetch('/api/customers', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    name: 'John Doe',
    email: 'john@example.com',
    phone: '+1234567890',
    address: '123 Main St',
    city: 'New York',
    state: 'NY',
    zipCode: '10001'
  })
})`,
    products: `// Get all products
fetch('/api/products')
  .then(response => response.json())
  .then(data => console.log(data));

// Create new product
fetch('/api/products', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    name: 'Sample Product',
    sku: 'SP001',
    price: 29.99,
    description: 'A sample product',
    stockQuantity: 100
  })
})`,
    orders: `// Get customer orders
fetch('/api/orders')
  .then(response => response.json())
  .then(data => console.log(data));

// Create new order
fetch('/api/orders', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    customerId: 1,
    shippingMethodId: 1,
    paymentMethodId: 1,
    totalAmount: 99.99
  })
})`
  };

  return (
    <div className="container mx-auto py-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <Link href="/settings">
            <Button variant="ghost" className="mb-2">
              <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mr-2 h-4 w-4">
                <path d="M19 12H5M12 19l-7-7 7-7" />
              </svg>
              Back to Settings
            </Button>
          </Link>
          <h1 className="text-2xl font-bold">API Documentation</h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Complete reference for the REST API endpoints
          </p>
        </div>
      </div>

      <div className="grid gap-6">
        <Card>
          <CardHeader>
            <CardTitle>API Overview</CardTitle>
            <CardDescription>
              This REST API provides access to manage customers, products, orders, and shop functionality.
              All endpoints return JSON responses and expect JSON request bodies where applicable.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <h4 className="font-medium mb-2">Base URL</h4>
                <div className="bg-gray-100 dark:bg-gray-800 p-3 rounded-md font-mono text-sm">
                  {window.location.origin}
                </div>
              </div>
              <div>
                <h4 className="font-medium mb-2">Response Format</h4>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  All responses are in JSON format. Successful requests return data with appropriate HTTP status codes.
                  Error responses include error messages and relevant details.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Tabs defaultValue="endpoints" className="w-full">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="endpoints">API Endpoints</TabsTrigger>
            <TabsTrigger value="examples">Code Examples</TabsTrigger>
          </TabsList>
          
          <TabsContent value="endpoints" className="space-y-6">
            {endpoints.map((category) => (
              <Card key={category.category}>
                <CardHeader>
                  <CardTitle>{category.category}</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {category.items.map((endpoint, index) => (
                      <div key={index} className="border rounded-lg p-4">
                        <div className="flex items-center gap-3 mb-3">
                          <Badge className={getMethodColor(endpoint.method)}>
                            {endpoint.method}
                          </Badge>
                          <code className="bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded text-sm">
                            {endpoint.path}
                          </code>
                        </div>
                        <p className="text-sm text-gray-600 dark:text-gray-400 mb-3">
                          {endpoint.description}
                        </p>
                        {endpoint.params.length > 0 && (
                          <div>
                            <h5 className="font-medium text-sm mb-2">Parameters:</h5>
                            <div className="flex flex-wrap gap-2">
                              {endpoint.params.map((param, paramIndex) => (
                                <Badge key={paramIndex} variant="outline" className="text-xs">
                                  {param}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            ))}
          </TabsContent>

          <TabsContent value="examples" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Customer Management</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="bg-gray-900 rounded-lg p-4 relative">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="absolute top-2 right-2 text-gray-400 hover:text-white"
                    onClick={() => copyToClipboard(exampleRequests.customers)}
                  >
                    <Copy className="h-4 w-4" />
                  </Button>
                  <pre className="text-green-400 text-sm overflow-x-auto">
                    <code>{exampleRequests.customers}</code>
                  </pre>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Product Management</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="bg-gray-900 rounded-lg p-4 relative">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="absolute top-2 right-2 text-gray-400 hover:text-white"
                    onClick={() => copyToClipboard(exampleRequests.products)}
                  >
                    <Copy className="h-4 w-4" />
                  </Button>
                  <pre className="text-green-400 text-sm overflow-x-auto">
                    <code>{exampleRequests.products}</code>
                  </pre>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Order Management</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="bg-gray-900 rounded-lg p-4 relative">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="absolute top-2 right-2 text-gray-400 hover:text-white"
                    onClick={() => copyToClipboard(exampleRequests.orders)}
                  >
                    <Copy className="h-4 w-4" />
                  </Button>
                  <pre className="text-green-400 text-sm overflow-x-auto">
                    <code>{exampleRequests.orders}</code>
                  </pre>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        <Card>
          <CardHeader>
            <CardTitle>Additional Resources</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 border rounded-lg">
                <div>
                  <h4 className="font-medium">Postman Collection</h4>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    Download our Postman collection to test API endpoints
                  </p>
                </div>
                <Button variant="outline" size="sm">
                  <ExternalLink className="h-4 w-4 mr-2" />
                  Download
                </Button>
              </div>
              <div className="flex items-center justify-between p-3 border rounded-lg">
                <div>
                  <h4 className="font-medium">OpenAPI Specification</h4>
                  <p className="text-sm text-gray-600 dark:text-gray-400">
                    View the complete API specification in OpenAPI format
                  </p>
                </div>
                <Button variant="outline" size="sm">
                  <ExternalLink className="h-4 w-4 mr-2" />
                  View Spec
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}