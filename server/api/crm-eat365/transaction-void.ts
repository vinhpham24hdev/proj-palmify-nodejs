import express from 'express';

const router = express.Router();

// POST /transaction/void - Void transaction
router.post('/void', async (req, res) => {
  try {
    // Log request body for debugging
    console.log('Transaction void request body:', req.body);
    
    // Return success response
    const response = {
      message_code: 0
    };

    res.json(response);

  } catch (error) {
    console.error('Transaction void error:', error);
    
    // Return error response
    const errorResponse = {
      message_code: 1
    };
    
    res.status(500).json(errorResponse);
  }
});

export default router;