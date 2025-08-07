import express from 'express';

const router = express.Router();

// POST /transaction/close - Close transaction
router.post('/close', async (req, res) => {
  try {
    // Log request body for debugging
    console.log('Transaction close request body:', req.body);
    
    // Return success response
    const response = {
      message_code: 0
    };

    res.json(response);

  } catch (error) {
    console.error('Transaction close error:', error);
    
    // Return error response
    const errorResponse = {
      message_code: 1
    };
    
    res.status(500).json(errorResponse);
  }
});

export default router;