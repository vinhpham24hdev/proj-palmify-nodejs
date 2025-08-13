import { Request, Response } from 'express';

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

    // Hardcoded response as requested
    const policy: PointConversionPolicy = {
      maximum_point_redeemable: 5000,
      minimum_point_required: 500,
      multiplier: 100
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