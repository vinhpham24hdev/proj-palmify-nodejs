// Hardcoded member point simulation system
// Similar to coupon simulation but for point balances

interface MemberPointData {
  member_id: string;
  phone_number: string;
  first_name: string;
  last_name: string;
  accumulated_points: number;
  point_balance: number;
  credit: number;
  remarks: string;
  date_of_birth: string;
  gender: string;
}

interface PointTransaction {
  reference_id: string;
  member_id: string;
  points_redeemed: number;
  timestamp: number;
  status: 'redeemed' | 'rolled_back';
}

// Hardcoded member data with point balances
const memberPointDatabase: Record<string, MemberPointData> = {
  "2025000001": {
    member_id: "2025000001",
    phone_number: "+85298765432",
    first_name: "Alice",
    last_name: "Wong",
    accumulated_points: 7500,
    point_balance: 7500,
    credit: 0,
    remarks: "",
    date_of_birth: "",
    gender: "F"
  },
  "2025000002": {
    member_id: "2025000002",
    phone_number: "+85261135771",
    first_name: "John",
    last_name: "Doe",
    accumulated_points: 5000,
    point_balance: 5000,
    credit: 50, // Add some credit for testing
    remarks: "",
    date_of_birth: "",
    gender: "M"
  },
  "2025000003": {
    member_id: "2025000003",
    phone_number: "+85212345678",
    first_name: "Maria",
    last_name: "Garcia",
    accumulated_points: 3200,
    point_balance: 3200,
    credit: 0,
    remarks: "",
    date_of_birth: "",
    gender: "F"
  },
  "2025000004": {
    member_id: "2025000004",
    phone_number: "+85287654321",
    first_name: "David",
    last_name: "Chen",
    accumulated_points: 8900,
    point_balance: 8900,
    credit: 0,
    remarks: "",
    date_of_birth: "",
    gender: "M"
  }
};

// Get member point data
export function getMemberPointData(member_id: string): MemberPointData | null {
  return memberPointDatabase[member_id] || null;
}

// Reduce points after successful redemption
export function reducePointBalance(member_id: string, points_redeemed: number): boolean {
  const member = memberPointDatabase[member_id];
  if (!member) {
    return false;
  }

  if (member.point_balance < points_redeemed) {
    return false; // Insufficient points
  }

  member.point_balance -= points_redeemed;
  console.log(`Point simulation: Reduced ${points_redeemed} points for member ${member_id}, new balance: ${member.point_balance}`);
  return true;
}

// Reset member points (for testing)
export function resetMemberPoints(member_id: string): boolean {
  const member = memberPointDatabase[member_id];
  if (!member) {
    return false;
  }

  member.point_balance = member.accumulated_points;
  console.log(`Point simulation: Reset points for member ${member_id} to ${member.accumulated_points}`);
  return true;
}

// Add points to member (for testing)
export function addMemberPoints(member_id: string, points_to_add: number): boolean {
  const member = memberPointDatabase[member_id];
  if (!member) {
    return false;
  }

  member.point_balance += points_to_add;
  member.accumulated_points += points_to_add;
  console.log(`Point simulation: Added ${points_to_add} points for member ${member_id}, new balance: ${member.point_balance}`);
  return true;
}

// Transaction tracking for rollbacks
const pointTransactions: Record<string, PointTransaction> = {};

// Record a point redemption transaction
export function recordPointTransaction(reference_id: string, member_id: string, points_redeemed: number): void {
  pointTransactions[reference_id] = {
    reference_id,
    member_id,
    points_redeemed,
    timestamp: Date.now(),
    status: 'redeemed'
  };
  console.log(`Point transaction recorded: ${reference_id} - ${member_id} redeemed ${points_redeemed} points`);
}

// Get transaction details for rollback
export function getPointTransaction(reference_id: string): PointTransaction | null {
  return pointTransactions[reference_id] || null;
}

// Mark transaction as rolled back
export function markTransactionRolledBack(reference_id: string): boolean {
  const transaction = pointTransactions[reference_id];
  if (!transaction) {
    return false;
  }
  
  if (transaction.status === 'rolled_back') {
    console.log(`Transaction ${reference_id} already rolled back`);
    return false; // Already rolled back
  }
  
  transaction.status = 'rolled_back';
  console.log(`Transaction ${reference_id} marked as rolled back`);
  return true;
}

// Get all members (for debugging)
export function getAllMemberPointData(): Record<string, MemberPointData> {
  return memberPointDatabase;
}

// Get all transactions (for debugging)
export function getAllPointTransactions(): Record<string, PointTransaction> {
  return pointTransactions;
}

// Credit simulation for member query system
const memberCreditSimulation: Record<string, number> = {
  "2025000001": 25,   // Alice - 25 credit
  "2025000002": 500,  // John - 500 credit (increased as requested)
  "2025000003": 15,   // Maria - 15 credit
  "2025000004": 75    // David - 75 credit
};

// Get simulated credit balance for member query
export function getSimulatedCreditBalance(member_id: string): number {
  return memberCreditSimulation[member_id] || 0;
}

// Add or deduct credit from member account using simulation
export function addMemberCredit(member_id: string, credit_amount: number): boolean {
  const currentBalance = getSimulatedCreditBalance(member_id);
  
  if (currentBalance === 0 && memberCreditSimulation[member_id] === undefined) {
    console.log(`Point simulation: Member ${member_id} not found for credit operation`);
    return false;
  }

  // Prevent negative credit balances
  const newBalance = currentBalance + credit_amount;
  if (newBalance < 0) {
    console.log(`Point simulation: Cannot deduct credit. Member ${member_id} would have negative balance: ${newBalance}`);
    return false;
  }

  // Update the simulated credit balance
  memberCreditSimulation[member_id] = newBalance;
  
  const operation = credit_amount >= 0 ? 'added' : 'deducted';
  const amount = Math.abs(credit_amount);
  console.log(`Point simulation: ${operation} ${amount} credit for member ${member_id}, new balance: ${newBalance}`);
  return true;
}