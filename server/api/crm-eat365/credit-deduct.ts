import express from 'express';
import { getMemberPointData } from './point-simulation';

const router = express.Router();

// Credit deduction transaction tracking
interface CreditTransaction {
  transaction_id: string;
  member_id: string;
  reference_id: string;
  order_reference_id: string;
  amount: number | null;
  transaction_timestamp: number;
  transaction_type: 'SALE';
}

const creditTransactions: Record<string, CreditTransaction> = {};

// Generate unique transaction ID
function generateTransactionId(): string {
  return `TXN${Date.now()}${Math.random().toString(36).substr(2, 5).toUpperCase()}`;
}

// POST /deduct - Deduct credit from member account
router.post('/deduct', async (req, res) => {
  try {
    // Log URL and request body
    console.log(`=== CREDIT DEDUCT REQUEST ===`);
    console.log(`URL: ${req.protocol}://${req.get('host')}${req.originalUrl}`);
    console.log(`Body:`, JSON.stringify(req.body, null, 2));
    console.log(`===============================`);

    const { member_id, reference_id, order_reference_id, amount } = req.body;

    // Validate required fields
    if (!member_id || !reference_id || !order_reference_id) {
      const errorResponse = {
        message_code: 3001 // Validation error
      };
      console.log(`Credit deduct validation failed: Missing required fields`);
      console.log(`Response:`, JSON.stringify(errorResponse, null, 2));
      return res.status(200).json(errorResponse);
    }

    // Check if member exists in simulation system
    const memberData = getMemberPointData(member_id);
    if (!memberData) {
      const errorResponse = {
        message_code: 3002 // Member not found
      };
      console.log(`Credit deduct failed: Member ${member_id} not found in simulation system`);
      console.log(`Response:`, JSON.stringify(errorResponse, null, 2));
      return res.status(200).json(errorResponse);
    }

    // Generate transaction details
    const transaction_id = generateTransactionId();
    const transaction_timestamp = Date.now();
    
    // Create transaction record
    const transaction: CreditTransaction = {
      transaction_id,
      member_id,
      reference_id,
      order_reference_id,
      amount,
      transaction_timestamp,
      transaction_type: 'SALE'
    };

    // Store transaction
    creditTransactions[transaction_id] = transaction;

    console.log(`Credit deduct: Created transaction ${transaction_id} for member ${member_id}`);
    console.log(`Transaction details:`, JSON.stringify(transaction, null, 2));

    const response = {
      transaction: {
        transaction_id,
        transaction_timestamp,
        reference_id,
        amount,
        transaction_type: 'SALE' as const
      },
      message_code: 0
    };

    console.log(`Response:`, JSON.stringify(response, null, 2));
    res.status(200).json(response);

  } catch (error) {
    console.error('Credit deduct error:', error);
    
    const errorResponse = {
      message_code: 1 // System error
    };
    
    console.log(`Response:`, JSON.stringify(errorResponse, null, 2));
    res.status(500).json(errorResponse);
  }
});

// Get all credit transactions (for debugging)
export function getAllCreditTransactions(): Record<string, CreditTransaction> {
  return creditTransactions;
}

export default router;