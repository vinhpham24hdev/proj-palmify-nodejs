import express from 'express';

const router = express.Router();

// Define types for the request and response
interface PointConversionPreviewRequest {
  member_id: string;
  point: number;
  sub_total: number;
  service_charge: number;
  order_surcharge: number;
  discount: number;
}

interface PointConversionPreviewResponse {
  amount: number;
  message_code: number;
}

// POST /point-conversion/preview - Preview point conversion
router.post('/point-conversion/preview', async (req, res) => {
  try {
    // Log URL and request body
    console.log(`=== POINT CONVERSION PREVIEW REQUEST ===`);
    console.log(`URL: ${req.protocol}://${req.get('host')}${req.originalUrl}`);
    console.log(`Body:`, JSON.stringify(req.body, null, 2));
    console.log(`=======================================`);
    
    const { member_id, point = 0, sub_total = 0, service_charge = 0, order_surcharge = 0, discount = 0 } = req.body;
    
    // Calculate the converted amount based on the multiplier from policy (100 points = 1 unit)
    // Using the hardcoded multiplier of 100 from the policy endpoint
    const amount = Math.floor(point / 100);
    
    // Return success response
    const response: PointConversionPreviewResponse = {
      amount,
      message_code: 0
    };

    // Log response
    console.log(`Response:`, JSON.stringify(response, null, 2));
    
    res.json(response);

  } catch (error) {
    console.error('Point conversion preview error:', error);
    
    // Return error response
    const errorResponse: PointConversionPreviewResponse = {
      amount: 0,
      message_code: 1
    };
    
    // Log error response
    console.log(`Response:`, JSON.stringify(errorResponse, null, 2));
    
    res.status(500).json(errorResponse);
  }
});

export default router;