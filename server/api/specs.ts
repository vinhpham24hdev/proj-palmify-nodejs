import { Express, Request, Response } from 'express';

export function registerSpecsRoutes(app: Express) {
  // OpenAPI Documentation endpoint
  app.get("/api/spec", (req: Request, res: Response) => {
    res.setHeader('Content-Type', 'application/json');
    const openApiSpec = {
      openapi: "3.0.0",
      info: {
        title: "E-commerce API",
        version: "1.0.0",
        description: "Complete API for managing products, collections, orders, customers, and more"
      },
      servers: [
        {
          url: `${req.protocol}://${req.get('host')}/api`,
          description: "API Server"
        }
      ],
      paths: {
        "/products": {
          get: {
            summary: "Get all products or filter by collection",
            tags: ["Products"],
            parameters: [
              {
                name: "collection",
                in: "query",
                description: "Filter products by collection name",
                required: false,
                schema: { type: "string" }
              }
            ],
            responses: {
              200: {
                description: "List of products",
                content: {
                  "application/json": {
                    schema: {
                      type: "array",
                      items: { $ref: "#/components/schemas/Product" }
                    }
                  }
                }
              }
            }
          },
          post: {
            summary: "Create a new product",
            tags: ["Products"],
            requestBody: {
              required: true,
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/CreateProduct" }
                }
              }
            },
            responses: {
              201: {
                description: "Product created successfully",
                content: {
                  "application/json": {
                    schema: { $ref: "#/components/schemas/Product" }
                  }
                }
              }
            }
          }
        },
        "/products/{id}": {
          get: {
            summary: "Get a specific product",
            tags: ["Products"],
            parameters: [
              {
                name: "id",
                in: "path",
                required: true,
                schema: { type: "integer" }
              }
            ],
            responses: {
              200: {
                description: "Product details",
                content: {
                  "application/json": {
                    schema: { $ref: "#/components/schemas/Product" }
                  }
                }
              },
              404: { description: "Product not found" }
            }
          }
        },
        "/collections": {
          get: {
            summary: "Get all collections",
            tags: ["Collections"],
            responses: {
              200: {
                description: "List of collections with product counts",
                content: {
                  "application/json": {
                    schema: {
                      type: "array",
                      items: { $ref: "#/components/schemas/Collection" }
                    }
                  }
                }
              }
            }
          },
          post: {
            summary: "Create a new collection",
            tags: ["Collections"],
            requestBody: {
              required: true,
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/CreateCollection" }
                }
              }
            },
            responses: {
              201: {
                description: "Collection created successfully",
                content: {
                  "application/json": {
                    schema: { $ref: "#/components/schemas/Collection" }
                  }
                }
              }
            }
          }
        },
        "/collections/{id}": {
          get: {
            summary: "Get a specific collection",
            tags: ["Collections"],
            parameters: [
              {
                name: "id",
                in: "path",
                required: true,
                schema: { type: "integer" }
              }
            ],
            responses: {
              200: {
                description: "Collection details",
                content: {
                  "application/json": {
                    schema: { $ref: "#/components/schemas/Collection" }
                  }
                }
              },
              404: { description: "Collection not found" }
            }
          }
        }
      },
      components: {
        schemas: {
          Product: {
            type: "object",
            properties: {
              id: { type: "integer", example: 1 },
              name: { type: "string", example: "Tempo Run Shoes" },
              description: { type: "string", example: "High-performance running shoes" },
              sku: { type: "string", example: "SKU-1750610590763-X4UN1" },
              price: { type: "number", example: 5000 },
              comparePrice: { type: "number", example: 5000 },
              costPerItem: { type: "number", example: 20 },
              stockQuantity: { type: "integer", example: 100 },
              trackQuantity: { type: "boolean", example: true },
              chargeTax: { type: "boolean", example: true },
              continueSelling: { type: "boolean", example: false },
              category: { type: "string", example: "Electronics" },
              subcategory: { type: "string", nullable: true, example: "Footwear" },
              type: { type: "string", nullable: true, example: "Athletic" },
              vendor: { type: "string", nullable: true, example: "Nike" },
              collections: { type: "string", nullable: true, example: "Summer" },
              tags: { type: "string", nullable: true, example: "running,sports" },
              imageUrl: { type: "string", nullable: true, example: "https://example.com/image.jpg" },
              imageGallery: { 
                type: "array", 
                items: { type: "string" },
                example: ["https://example.com/image1.jpg", "https://example.com/image2.jpg"]
              },
              variants: { type: "array", example: [] },
              isActive: { type: "boolean", example: true },
              createdAt: { type: "string", format: "date-time", example: "2025-06-22T16:44:55.384Z" }
            }
          },
          CreateProduct: {
            type: "object",
            required: ["name", "sku", "price", "category"],
            properties: {
              name: { type: "string", example: "New Product" },
              description: { type: "string", example: "Product description" },
              sku: { type: "string", example: "SKU-123456" },
              price: { type: "number", example: 2999 },
              category: { type: "string", example: "Electronics" },
              collections: { type: "string", example: "Summer" }
            }
          },
          Collection: {
            type: "object",
            properties: {
              id: { type: "integer", example: 1 },
              name: { type: "string", example: "Summer" },
              description: { type: "string", example: "Summer collection items" },
              imageUrl: { type: "string", nullable: true, example: "https://example.com/collection.jpg" },
              productCount: { type: "integer", example: 5 },
              createdAt: { type: "string", format: "date-time", example: "2025-06-22T16:53:12.283Z" },
              updatedAt: { type: "string", format: "date-time", example: "2025-06-22T16:53:12.283Z" }
            }
          },
          CreateCollection: {
            type: "object",
            required: ["name"],
            properties: {
              name: { type: "string", example: "New Collection" },
              description: { type: "string", example: "Collection description" },
              imageUrl: { type: "string", example: "https://example.com/image.jpg" }
            }
          }
        }
      }
    };
    
    res.json(openApiSpec);
  });

  // Simple API documentation endpoint
  app.get("/api/documentation", (req: Request, res: Response) => {
    const documentation = `
=== E-COMMERCE API DOCUMENTATION ===

BASE URL: http://localhost:5000

PRODUCTS API:
=============

GET /api/products
- Description: Get all products
- Query Parameters:
  * collection (optional): Filter by collection name
- Response: Array of product objects

POST /api/products
- Description: Create a new product
- Request Body: {
    "name": "string",
    "description": "string", 
    "price": "number",
    "sku": "string",
    "collections": ["string"]
  }
- Response: Created product object

GET /api/products/{id}
- Description: Get specific product by ID
- Parameters: id (number)
- Response: Product object

COLLECTIONS API:
================

GET /api/collections
- Description: Get all collections
- Response: Array of collection objects with product counts

POST /api/collections
- Description: Create a new collection
- Request Body: {
    "name": "string",
    "description": "string"
  }
- Response: Created collection object

GET /api/collections/{id}
- Description: Get specific collection by ID
- Parameters: id (number)
- Response: Collection object

EXAMPLES:
=========

Get all products:
curl -X GET "http://localhost:5000/api/products"

Filter products by collection:
curl -X GET "http://localhost:5000/api/products?collection=Summer"

Create a product:
curl -X POST "http://localhost:5000/api/products" \\
  -H "Content-Type: application/json" \\
  -d '{"name":"Test Product","price":29.99,"sku":"TEST001"}'

Get all collections:
curl -X GET "http://localhost:5000/api/collections"

Create a collection:
curl -X POST "http://localhost:5000/api/collections" \\
  -H "Content-Type: application/json" \\
  -d '{"name":"New Collection","description":"A test collection"}'

Full OpenAPI JSON specification available at: /api/spec
`;
    
    res.setHeader('Content-Type', 'text/plain');
    res.send(documentation);
  });
}