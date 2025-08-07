import express from 'express';

const router = express.Router();

// POST /transaction/refund - Refund transaction
router.post('/refund', async (req, res) => {
  try {
    // Log request body for debugging
    console.log('Transaction refund request body:', JSON.stringify(req.body, null, 2));
    
    // Return success response
    const response = {
      message_code: 0
    };

    res.json(response);

  } catch (error) {
    console.error('Transaction refund error:', error);
    
    // Return error response
    const errorResponse = {
      message_code: 1
    };
    
    res.status(500).json(errorResponse);
  }
});

export default router;