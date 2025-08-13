import { Request, Response } from 'express';
import { z } from 'zod';

// Request body validation schema
const pointConversionPolicyRequestSchema = z.object({
  member_id: z.string(),
  sub_total: z.number(),
  service_charge: z.number(),
  order_surcharge: z.number(),
  discount: z.number()
});

// Response type definitions
interface PointConversionPolicy {
  maximum_point_redeemable: number;
  minimum_point_required: number;
  multiplier: number;
}

interface PointConversionPolicyResponse {
  policy: PointConversionPolicy;
  message_code: number;
}

export async function handlePointConversionPolicyGet(req: Request, res: Response): Promise<void> {
  try {
    // Log URL and request body
    console.log(`=== POINT CONVERSION POLICY REQUEST ===`);
    console.log(`URL: ${req.protocol}://${req.get('host')}${req.originalUrl}`);
    console.log(`Body:`, JSON.stringify(req.body, null, 2));
    console.log(`=======================================`);

    // Validate request body
    const validationResult = pointConversionPolicyRequestSchema.safeParse(req.body);
    
    if (!validationResult.success) {
      console.log(`Validation failed:`, validationResult.error.issues);
      const errorResponse = {
        policy: {
          maximum_point_redeemable: 0,
          minimum_point_required: 0,
          multiplier: 0
        },
        message_code: 1
      };
      console.log(`Response:`, JSON.stringify(errorResponse, null, 2));
      res.status(400).json(errorResponse);
      return;
    }

    const { member_id, sub_total, service_charge, order_surcharge, discount } = validationResult.data;

    // Calculate total order amount
    const totalAmount = sub_total + service_charge + order_surcharge - discount;

    // Define point conversion policy rules
    const policy: PointConversionPolicy = {
      maximum_point_redeemable: Math.floor(totalAmount * 0.5), // Can redeem up to 50% of order value in points
      minimum_point_required: 100, // Minimum 100 points required to redeem
      multiplier: 1 // 1 point = 1 unit of currency
    };

    const response: PointConversionPolicyResponse = {
      policy,
      message_code: 0
    };

    // Log response
  console.log(`Response:`, JSON.stringify(response, null, 2));
  
  res.json(response);

  } catch (error) {
    console.error('Point conversion policy error:', error);
    
    const errorResponse = {
      policy: {
        maximum_point_redeemable: 0,
        minimum_point_required: 0,
        multiplier: 0
      },
      message_code: 1
    };
    
    // Log error response
    console.log(`Response:`, JSON.stringify(errorResponse, null, 2));
    
    res.status(500).json(errorResponse);
  }
}