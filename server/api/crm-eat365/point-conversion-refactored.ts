// Point conversion router - handles policy, redemption, and rollback operations
import express from 'express';
import { handlePointConversionPolicyGet } from './point-conversion-policy';
import { 
  getMemberPointData, 
  reducePointBalance, 
  addMemberPoints, 
  recordPointTransaction, 
  getPointTransaction, 
  markTransactionRolledBack 
} from './point-simulation';

const router = express.Router();

// Configuration Constants
const POINT_CONVERSION_RATE = 100; // 100 points = 1 amount unit
const MIN_POINTS = 500;
const MAX_POINTS = 5000;
const POINT_MULTIPLE = 100;

// Message Codes
const MESSAGE_CODES = {
  SUCCESS: 0,
  SYSTEM_ERROR: 1,
  VALIDATION_ERROR: 3001,
  MEMBER_NOT_FOUND: 3002,
  INSUFFICIENT_POINTS: 3003,
  POINT_OPERATION_FAILED: 3004,
  TRANSACTION_NOT_FOUND: 3005,
  MEMBER_MISMATCH: 3006,
  ALREADY_ROLLED_BACK: 3007
} as const;

// Helper Functions
function validatePointAmount(point: number): { isValid: boolean; errorCode?: number } {
  if (!point || point <= 0) {
    return { isValid: false, errorCode: MESSAGE_CODES.VALIDATION_ERROR };
  }
  
  if (point % POINT_MULTIPLE !== 0) {
    return { isValid: false, errorCode: MESSAGE_CODES.VALIDATION_ERROR };
  }
  
  if (point < MIN_POINTS || point > MAX_POINTS) {
    return { isValid: false, errorCode: MESSAGE_CODES.VALIDATION_ERROR };
  }
  
  return { isValid: true };
}

function calculateConvertedAmount(points: number): number {
  return Math.floor(points / POINT_CONVERSION_RATE);
}

function generateReferenceId(): string {
  return `PCR${Date.now()}${Math.random().toString(36).substr(2, 5).toUpperCase()}`;
}

function logRequest(endpoint: string, req: any): void {
  console.log(`=== ${endpoint.toUpperCase()} REQUEST ===`);
  console.log(`URL: ${req.protocol}://${req.get('host')}${req.originalUrl}`);
  console.log(`Body:`, JSON.stringify(req.body, null, 2));
  console.log(`=========================================`);
}

function logResponse(response: any): void {
  console.log(`Response:`, JSON.stringify(response, null, 2));
}

function createErrorResponse(messageCode: number): object {
  return { message_code: messageCode };
}

function createSuccessResponse(data: object = {}): object {
  return { ...data, message_code: MESSAGE_CODES.SUCCESS };
}

// Route Handlers

// POST /policy/get - Get point conversion policy
router.post('/policy/get', handlePointConversionPolicyGet);

// POST /preview - Preview point conversion (calculate amount without redeeming)
router.post('/preview', async (req, res) => {
  try {
    logRequest('POINT CONVERSION PREVIEW', req);
    
    const { point = 0 } = req.body;
    
    // Validate point amount
    const validation = validatePointAmount(point);
    if (!validation.isValid) {
      const errorResponse = createErrorResponse(MESSAGE_CODES.VALIDATION_ERROR);
      logResponse(errorResponse);
      return res.status(200).json(errorResponse);
    }
    
    // Calculate converted amount
    const amount = calculateConvertedAmount(point);
    
    const response = createSuccessResponse({ amount });
    logResponse(response);
    res.json(response);

  } catch (error) {
    console.error('Point preview error:', error);
    const errorResponse = createErrorResponse(MESSAGE_CODES.SYSTEM_ERROR);
    logResponse(errorResponse);
    res.status(500).json(errorResponse);
  }
});

// POST /redeem - Redeem points for converted amount
router.post('/redeem', async (req, res) => {
  try {
    logRequest('POINT CONVERSION REDEEM', req);
    
    const { member_id, point = 0 } = req.body;
    
    // Validate point amount
    const validation = validatePointAmount(point);
    if (!validation.isValid) {
      const errorResponse = createErrorResponse(MESSAGE_CODES.VALIDATION_ERROR);
      logResponse(errorResponse);
      return res.status(200).json(errorResponse);
    }
    
    // Check if member exists
    const memberData = getMemberPointData(member_id);
    if (!memberData) {
      const errorResponse = createErrorResponse(MESSAGE_CODES.MEMBER_NOT_FOUND);
      console.log(`Member ${member_id} not found in simulation system`);
      logResponse(errorResponse);
      return res.status(200).json(errorResponse);
    }

    // Check if member has sufficient points
    if (memberData.point_balance < point) {
      const errorResponse = createErrorResponse(MESSAGE_CODES.INSUFFICIENT_POINTS);
      console.log(`Member ${member_id} has insufficient points. Balance: ${memberData.point_balance}, Required: ${point}`);
      logResponse(errorResponse);
      return res.status(200).json(errorResponse);
    }

    // Reduce points from member balance
    const pointReduced = reducePointBalance(member_id, point);
    if (!pointReduced) {
      const errorResponse = createErrorResponse(MESSAGE_CODES.POINT_OPERATION_FAILED);
      console.log(`Point reduction failed for member ${member_id}`);
      logResponse(errorResponse);
      return res.status(200).json(errorResponse);
    }

    // Calculate converted amount and generate reference ID
    const amount = calculateConvertedAmount(point);
    const reference_id = generateReferenceId();
    
    // Record transaction for potential rollback
    recordPointTransaction(reference_id, member_id, point);
    
    const response = createSuccessResponse({ amount, reference_id });
    console.log(`Member ${member_id} redeemed ${point} points for ${amount} amount units`);
    logResponse(response);
    res.json(response);

  } catch (error) {
    console.error('Point redeem error:', error);
    const errorResponse = createErrorResponse(MESSAGE_CODES.SYSTEM_ERROR);
    logResponse(errorResponse);
    res.status(500).json(errorResponse);
  }
});

// POST /rollback - Rollback a point redemption transaction
router.post('/rollback', async (req, res) => {
  try {
    logRequest('POINT CONVERSION ROLLBACK', req);

    const { member_id, reference_id } = req.body;

    // Validate required fields
    if (!member_id || !reference_id) {
      const errorResponse = createErrorResponse(MESSAGE_CODES.VALIDATION_ERROR);
      console.log('Missing required fields: member_id or reference_id');
      logResponse(errorResponse);
      return res.status(200).json(errorResponse);
    }

    // Check if member exists
    const memberData = getMemberPointData(member_id);
    if (!memberData) {
      const errorResponse = createErrorResponse(MESSAGE_CODES.MEMBER_NOT_FOUND);
      console.log(`Member ${member_id} not found in simulation system`);
      logResponse(errorResponse);
      return res.status(200).json(errorResponse);
    }

    // Get transaction details
    const transaction = getPointTransaction(reference_id);
    if (!transaction) {
      const errorResponse = createErrorResponse(MESSAGE_CODES.TRANSACTION_NOT_FOUND);
      console.log(`Transaction ${reference_id} not found`);
      logResponse(errorResponse);
      return res.status(200).json(errorResponse);
    }

    // Verify member ID matches transaction
    if (transaction.member_id !== member_id) {
      const errorResponse = createErrorResponse(MESSAGE_CODES.MEMBER_MISMATCH);
      console.log(`Member ID mismatch. Transaction: ${transaction.member_id}, Request: ${member_id}`);
      logResponse(errorResponse);
      return res.status(200).json(errorResponse);
    }

    // Check if already rolled back
    if (transaction.status === 'rolled_back') {
      const errorResponse = createErrorResponse(MESSAGE_CODES.ALREADY_ROLLED_BACK);
      console.log(`Transaction ${reference_id} already rolled back`);
      logResponse(errorResponse);
      return res.status(200).json(errorResponse);
    }

    // Add points back to member
    const pointAdded = addMemberPoints(member_id, transaction.points_redeemed);
    if (!pointAdded) {
      const errorResponse = createErrorResponse(MESSAGE_CODES.POINT_OPERATION_FAILED);
      console.log(`Point addition failed for member ${member_id}`);
      logResponse(errorResponse);
      return res.status(200).json(errorResponse);
    }

    // Mark transaction as rolled back
    markTransactionRolledBack(reference_id);

    const response = createSuccessResponse();
    console.log(`Rolled back ${transaction.points_redeemed} points for member ${member_id}, reference ${reference_id}`);
    logResponse(response);
    res.status(200).json(response);

  } catch (error) {
    console.error('Point rollback error:', error);
    const errorResponse = createErrorResponse(MESSAGE_CODES.SYSTEM_ERROR);
    logResponse(errorResponse);
    res.status(500).json(errorResponse);
  }
});

export default router;