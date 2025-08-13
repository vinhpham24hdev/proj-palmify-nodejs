import express from 'express';
import { getMemberPointData, addMemberCredit, getSimulatedCreditBalance } from './point-simulation';

const router = express.Router();

interface CreditTransaction {
  transaction_id: string;
  reference_id: string;
  member_id: string;
  order_reference_id: string;
  amount: number;
  transaction_timestamp: number;
  transaction_type: 'SALE' | 'REFUND'; // Support both transaction types
  status: 'completed' | 'failed';
}

// In-memory storage for credit transactions
const creditTransactions: Record<string, CreditTransaction> = {};

// Generate unique transaction ID
function generateTransactionId(): string {
  return `CT${Date.now()}${Math.random().toString(36).substr(2, 5).toUpperCase()}`;
}

// POST /deduct - Deduct credit from member account (mounted at /credit so becomes /credit/deduct)
router.post('/deduct', async (req, res) => {
  try {
    // Log URL and request body
    console.log(`=== CREDIT DEDUCTION REQUEST ===`);
    console.log(`URL: ${req.protocol}://${req.get('host')}${req.originalUrl}`);
    console.log(`Body:`, JSON.stringify(req.body, null, 2));
    console.log(`=================================`);

    const { member_id, reference_id, order_reference_id, amount } = req.body;

    // Validate required fields
    if (!member_id || !reference_id || !order_reference_id) {
      const errorResponse = {
        message_code: 4000 // Invalid credit deduction
      };
      console.log(`Credit deduction validation failed: Missing required fields`);
      console.log(`Response:`, JSON.stringify(errorResponse, null, 2));
      return res.status(200).json(errorResponse);
    }

    // Validate amount - should be a positive number
    if (amount === null || amount === undefined || amount <= 0) {
      const errorResponse = {
        message_code: 4000 // Invalid credit deduction
      };
      console.log(`Credit deduction validation failed: Invalid amount: ${amount}`);
      console.log(`Response:`, JSON.stringify(errorResponse, null, 2));
      return res.status(200).json(errorResponse);
    }

    // Check if member exists
    const memberData = getMemberPointData(member_id);
    if (!memberData) {
      const errorResponse = {
        message_code: 4000 // Invalid credit deduction
      };
      console.log(`Credit deduction failed: Member ${member_id} not found`);
      console.log(`Response:`, JSON.stringify(errorResponse, null, 2));
      return res.status(200).json(errorResponse);
    }

    // Get simulated credit balance instead of using memberData.credit directly
    const creditBalance = getSimulatedCreditBalance(member_id);
    console.log(`Credit deduction: Member ${member_id} has credit balance: ${creditBalance}`);

    // Check if member has sufficient credit
    if (creditBalance < amount) {
      const errorResponse = {
        message_code: 4000 // Invalid credit deduction
      };
      console.log(`Credit deduction failed: Member ${member_id} has insufficient credit. Balance: ${creditBalance}, Required: ${amount}`);
      console.log(`Response:`, JSON.stringify(errorResponse, null, 2));
      return res.status(200).json(errorResponse);
    }

    // Generate transaction ID and timestamp
    const transaction_id = generateTransactionId();
    const transaction_timestamp = Date.now();

    // Deduct credit from member account using simulation
    const creditDeducted = addMemberCredit(member_id, -amount); // Negative amount to deduct
    if (!creditDeducted) {
      const errorResponse = {
        message_code: 4000 // Invalid credit deduction
      };
      console.log(`Credit deduction failed for member ${member_id}`);
      console.log(`Response:`, JSON.stringify(errorResponse, null, 2));
      return res.status(200).json(errorResponse);
    }

    // Store transaction record
    const transaction: CreditTransaction = {
      transaction_id,
      reference_id,
      member_id,
      order_reference_id,
      amount,
      transaction_timestamp,
      transaction_type: 'SALE',
      status: 'completed'
    };

    creditTransactions[transaction_id] = transaction;

    // Success response
    const response = {
      transaction: {
        transaction_id,
        transaction_timestamp,
        reference_id,
        amount,
        transaction_type: 'SALE'
      },
      message_code: 0
    };

    console.log(`Credit deduction success: Member ${member_id} deducted ${amount} credit for order ${order_reference_id}`);
    console.log(`Response:`, JSON.stringify(response, null, 2));
    
    res.status(200).json(response);

  } catch (error) {
    console.error('Credit deduction error:', error);
    
    const errorResponse = {
      message_code: 1 // System error
    };
    
    console.log(`Response:`, JSON.stringify(errorResponse, null, 2));
    res.status(500).json(errorResponse);
  }
});

// POST /refund - Refund credit to member account (mounted at /credit so becomes /credit/refund)
router.post('/refund', async (req, res) => {
  try {
    // Log URL and request body
    console.log(`=== CREDIT REFUND REQUEST ===`);
    console.log(`URL: ${req.protocol}://${req.get('host')}${req.originalUrl}`);
    console.log(`Body:`, JSON.stringify(req.body, null, 2));
    console.log(`==============================`);

    const { member_id, reference_id, order_reference_id, amount } = req.body;

    // Validate required fields
    if (!member_id || !reference_id || !order_reference_id) {
      const errorResponse = {
        message_code: 4000 // Invalid credit refund
      };
      console.log(`Credit refund validation failed: Missing required fields`);
      console.log(`Response:`, JSON.stringify(errorResponse, null, 2));
      return res.status(200).json(errorResponse);
    }

    // Validate amount - should be a positive number (null is allowed per spec but needs value)
    if (amount === null || amount === undefined) {
      const errorResponse = {
        message_code: 4000 // Invalid credit refund - amount required
      };
      console.log(`Credit refund validation failed: Amount cannot be null or undefined: ${amount}`);
      console.log(`Response:`, JSON.stringify(errorResponse, null, 2));
      return res.status(200).json(errorResponse);
    }
    
    if (typeof amount !== 'number' || amount <= 0) {
      const errorResponse = {
        message_code: 4000 // Invalid credit refund - invalid amount
      };
      console.log(`Credit refund validation failed: Invalid amount (must be positive number): ${amount}`);
      console.log(`Response:`, JSON.stringify(errorResponse, null, 2));
      return res.status(200).json(errorResponse);
    }

    // Check if member exists
    const memberData = getMemberPointData(member_id);
    if (!memberData) {
      const errorResponse = {
        message_code: 4000 // Invalid credit refund
      };
      console.log(`Credit refund failed: Member ${member_id} not found`);
      console.log(`Response:`, JSON.stringify(errorResponse, null, 2));
      return res.status(200).json(errorResponse);
    }

    // Generate transaction ID and timestamp
    const transaction_id = generateTransactionId();
    const transaction_timestamp = Date.now();

    // Add credit to member account (refund is positive amount)
    const creditAdded = addMemberCredit(member_id, amount);
    if (!creditAdded) {
      const errorResponse = {
        message_code: 4000 // Invalid credit refund
      };
      console.log(`Credit refund failed for member ${member_id}`);
      console.log(`Response:`, JSON.stringify(errorResponse, null, 2));
      return res.status(200).json(errorResponse);
    }

    // Store transaction record (store as REFUND for consistency)
    const transaction: CreditTransaction = {
      transaction_id,
      reference_id,
      member_id,
      order_reference_id,
      amount,
      transaction_timestamp,
      transaction_type: 'REFUND', // Store as REFUND for transaction query consistency
      status: 'completed'
    };

    creditTransactions[transaction_id] = transaction;

    // Success response
    const response = {
      transaction: {
        transaction_id,
        transaction_timestamp,
        reference_id,
        amount,
        transaction_type: 'REFUND'
      },
      message_code: 0
    };

    console.log(`Credit refund success: Member ${member_id} refunded ${amount} credit for order ${order_reference_id}`);
    console.log(`Response:`, JSON.stringify(response, null, 2));
    
    res.status(200).json(response);

  } catch (error) {
    console.error('Credit refund error:', error);
    
    const errorResponse = {
      message_code: 1 // System error
    };
    
    console.log(`Response:`, JSON.stringify(errorResponse, null, 2));
    res.status(500).json(errorResponse);
  }
});

// POST /transaction/query - Query credit transaction by member_id and reference_id
router.post('/transaction/query', async (req, res) => {
  try {
    // Log URL and request body
    console.log(`=== CREDIT TRANSACTION QUERY REQUEST ===`);
    console.log(`URL: ${req.protocol}://${req.get('host')}${req.originalUrl}`);
    console.log(`Body:`, JSON.stringify(req.body, null, 2));
    console.log(`========================================`);

    const { member_id, reference_id } = req.body;

    // Validate required fields
    if (!member_id || !reference_id) {
      const errorResponse = {
        message_code: 4000 // Invalid transaction query
      };
      console.log(`Credit transaction query validation failed: Missing required fields`);
      console.log(`Response:`, JSON.stringify(errorResponse, null, 2));
      return res.status(200).json(errorResponse);
    }

    // Find transaction by reference_id and member_id
    let foundTransaction: CreditTransaction | null = null;
    for (const transaction of Object.values(creditTransactions)) {
      if (transaction.reference_id === reference_id && transaction.member_id === member_id) {
        foundTransaction = transaction;
        break;
      }
    }

    if (!foundTransaction) {
      const errorResponse = {
        message_code: 4003 // Invalid transaction query - transaction not found
      };
      console.log(`Credit transaction not found for member ${member_id} and reference ${reference_id}`);
      console.log(`Response:`, JSON.stringify(errorResponse, null, 2));
      return res.status(200).json(errorResponse);
    }

    // Success response
    const response = {
      transaction: {
        transaction_id: foundTransaction.transaction_id,
        transaction_timestamp: foundTransaction.transaction_timestamp,
        reference_id: foundTransaction.reference_id,
        amount: foundTransaction.amount,
        transaction_type: foundTransaction.transaction_type
      },
      message_code: 0
    };

    console.log(`Credit transaction query success: Found transaction for member ${member_id} and reference ${reference_id}`);
    console.log(`Response:`, JSON.stringify(response, null, 2));
    
    res.status(200).json(response);

  } catch (error) {
    console.error('Credit transaction query error:', error);
    
    const errorResponse = {
      message_code: 1 // System error
    };
    
    console.log(`Response:`, JSON.stringify(errorResponse, null, 2));
    res.status(500).json(errorResponse);
  }
});

// Export transaction storage for debugging
export function getAllCreditTransactions(): Record<string, CreditTransaction> {
  return creditTransactions;
}

export default router;