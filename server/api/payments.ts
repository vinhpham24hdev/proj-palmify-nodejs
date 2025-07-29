import { Response, Express, Request } from 'express';
import { paymentMethodsStorage } from '../storage/payments';
import { stripeStorage } from '../storage/stripe';
import { insertPaymentMethodSchema } from '@shared/schema';
import { ZodError } from 'zod';
import { adminAuth, AuthenticatedRequest } from '../middleware/auth';
import {
  // Express parameter types
  GetActivePaymentMethodsParams,
  GetActivePaymentMethodsResponse,
  GetActivePaymentMethodsRequestBody,
  GetActivePaymentMethodsQuery,
  GetPaymentMethodsParams,
  GetPaymentMethodsResponse,
  GetPaymentMethodsRequestBody,
  GetPaymentMethodsQuery,
  GetPaymentMethodParams,
  GetPaymentMethodResponse,
  GetPaymentMethodRequestBody,
  GetPaymentMethodQuery,
  CreatePaymentMethodParams,
  CreatePaymentMethodResponse,
  CreatePaymentMethodRequestBody,
  CreatePaymentMethodQuery,
  UpdatePaymentMethodParams,
  UpdatePaymentMethodResponse,
  UpdatePaymentMethodRequestBody,
  UpdatePaymentMethodQuery,
  DeletePaymentMethodParams,
  DeletePaymentMethodResponse,
  DeletePaymentMethodRequestBody,
  DeletePaymentMethodQuery
} from '../../types/payments';

// Helper function for Zod error handling
function handleZodError(error: ZodError, res: Response) {
  const errorMessages = error.errors.map(err => ({
    field: err.path.join('.'),
    message: err.message
  }));
  
  return res.status(400).json({
    message: "Validation failed",
    errors: errorMessages
  });
}

// Register payment methods API routes
export function registerPaymentMethodsRoutes(app: Express): void {
  
  // GET /api/payment-methods/active - Get active payment methods for client apps (must come before :id route)
  app.get<GetActivePaymentMethodsParams, GetActivePaymentMethodsResponse, GetActivePaymentMethodsRequestBody, GetActivePaymentMethodsQuery>("/api/payment-methods/active", async (req: Request<GetActivePaymentMethodsParams, GetActivePaymentMethodsResponse, GetActivePaymentMethodsRequestBody, GetActivePaymentMethodsQuery>, res: Response<GetActivePaymentMethodsResponse>) => {
    try {
      const allPaymentMethods = await paymentMethodsStorage.getPaymentMethods();
      
      // Filter active payment methods and validate integration configurations
      const activePaymentMethods = [];
      
      for (const method of allPaymentMethods) {
        if (!method.isActive) continue;
        
        // For integration payment methods, verify configuration
        if (method.type === 'integration' && method.provider === 'stripe') {
          try {
            const stripeSettings = await stripeStorage.getStripeSettings();
            
            // Skip Stripe if not configured properly
            if (!stripeSettings || !stripeSettings.publishableKey || !stripeSettings.secretKey) {
              console.log(`⚠️  Skipping Stripe payment method - not configured properly`);
              continue;
            }
          } catch (error) {
            console.log(`⚠️  Skipping Stripe payment method - configuration check failed:`, error);
            continue;
          }
        }
        
        // Include the payment method if it passes all checks
        activePaymentMethods.push({
          id: method.id,
          name: method.name,
          description: method.description,
          type: method.type,
          provider: method.provider,
          iconType: method.iconType,
          iconName: method.iconName,
          instructions: method.instructions,
          order: method.order || 0
        });
      }
      
      // Sort by order
      activePaymentMethods.sort((a, b) => (a.order || 0) - (b.order || 0));

      res.json(activePaymentMethods as GetActivePaymentMethodsResponse);
    } catch (error) {
      console.error("Error fetching active payment methods:", error);
      res.status(500).json({ error: "Failed to fetch active payment methods" } as GetActivePaymentMethodsResponse);
    }
  });

  // GET /api/payment-methods - Get all payment methods (admin)
  app.get<GetPaymentMethodsParams, GetPaymentMethodsResponse, GetPaymentMethodsRequestBody, GetPaymentMethodsQuery>("/api/payment-methods", async (req: Request<GetPaymentMethodsParams, GetPaymentMethodsResponse, GetPaymentMethodsRequestBody, GetPaymentMethodsQuery>, res: Response<GetPaymentMethodsResponse>) => {
    try {
      const paymentMethods = await paymentMethodsStorage.getPaymentMethods();
      res.json(paymentMethods as GetPaymentMethodsResponse);
    } catch (error) {
      console.error("Error fetching payment methods:", error);
      res.status(500).json({ message: "Failed to get payment methods" } as GetPaymentMethodsResponse);
    }
  });

  // GET /api/payment-methods/:id - Get single payment method
  app.get<GetPaymentMethodParams, GetPaymentMethodResponse, GetPaymentMethodRequestBody, GetPaymentMethodQuery>("/api/payment-methods/:id", async (req: Request<GetPaymentMethodParams, GetPaymentMethodResponse, GetPaymentMethodRequestBody, GetPaymentMethodQuery>, res: Response<GetPaymentMethodResponse>) => {
    try {
      const id = parseInt(req.params.id);
      const paymentMethod = await paymentMethodsStorage.getPaymentMethod(id);
      if (!paymentMethod) {
        return res.status(404).json({ message: "Payment method not found" } as GetPaymentMethodResponse);
      }
      res.json(paymentMethod as GetPaymentMethodResponse);
    } catch (error) {
      console.error("Error fetching payment method:", error);
      res.status(500).json({ message: "Failed to get payment method" } as GetPaymentMethodResponse);
    }
  });

  // POST /api/payment-methods - Create new payment method
  app.post<CreatePaymentMethodParams, CreatePaymentMethodResponse, CreatePaymentMethodRequestBody, CreatePaymentMethodQuery>("/api/payment-methods", adminAuth, async (req: AuthenticatedRequest<CreatePaymentMethodParams, CreatePaymentMethodResponse, CreatePaymentMethodRequestBody, CreatePaymentMethodQuery>, res: Response<CreatePaymentMethodResponse>) => {
    try {
      const paymentMethodData = insertPaymentMethodSchema.parse(req.body);
      const paymentMethod = await paymentMethodsStorage.createPaymentMethod(paymentMethodData);
      res.status(201).json(paymentMethod as CreatePaymentMethodResponse);
    } catch (error) {
      console.error("Error creating payment method:", error);
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      res.status(500).json({ message: "Failed to create payment method" } as CreatePaymentMethodResponse);
    }
  });

  // PATCH /api/payment-methods/:id - Update payment method
  app.patch<UpdatePaymentMethodParams, UpdatePaymentMethodResponse, UpdatePaymentMethodRequestBody, UpdatePaymentMethodQuery>("/api/payment-methods/:id", adminAuth, async (req: AuthenticatedRequest<UpdatePaymentMethodParams, UpdatePaymentMethodResponse, UpdatePaymentMethodRequestBody, UpdatePaymentMethodQuery>, res: Response<UpdatePaymentMethodResponse>) => {
    try {
      const id = parseInt(req.params.id);
      const paymentMethodData = insertPaymentMethodSchema.partial().parse(req.body);
      const paymentMethod = await paymentMethodsStorage.updatePaymentMethod(id, paymentMethodData);
      if (!paymentMethod) {
        return res.status(404).json({ message: "Payment method not found" } as UpdatePaymentMethodResponse);
      }
      res.json(paymentMethod as UpdatePaymentMethodResponse);
    } catch (error) {
      console.error("Error updating payment method:", error);
      if (error instanceof ZodError) {
        return handleZodError(error, res);
      }
      res.status(500).json({ message: "Failed to update payment method" } as UpdatePaymentMethodResponse);
    }
  });

  // DELETE /api/payment-methods/:id - Delete payment method
  app.delete<DeletePaymentMethodParams, DeletePaymentMethodResponse, DeletePaymentMethodRequestBody, DeletePaymentMethodQuery>("/api/payment-methods/:id", adminAuth, async (req: AuthenticatedRequest<DeletePaymentMethodParams, DeletePaymentMethodResponse, DeletePaymentMethodRequestBody, DeletePaymentMethodQuery>, res: Response<DeletePaymentMethodResponse>) => {
    try {
      const id = parseInt(req.params.id);
      const success = await paymentMethodsStorage.deletePaymentMethod(id);
      if (!success) {
        return res.status(404).json({ message: "Payment method not found" } as DeletePaymentMethodResponse);
      }
      res.status(204).end();
    } catch (error) {
      console.error("Error deleting payment method:", error);
      res.status(500).json({ message: "Failed to delete payment method" } as DeletePaymentMethodResponse);
    }
  });
}