export interface PaymentReceipt {
  receiptId: string;
  taskId: string;
  agentId: string;
  userId: string;
  recipient: string;
  amount: string;
  token: string;
  method: string;
  category: string;
  sessionId: string;
  policyHit: string[];
  humanApproval: boolean;
  riskLevel: 'low' | 'medium' | 'high';
  status: 'pending' | 'approved' | 'rejected' | 'completed' | 'failed';
  reason?: string;
  timestamp: number;
  completedAt?: number;
}

export interface PaymentPolicy {
  maxAmount: string;
  dailyLimit: string;
  weeklyLimit: string;
  allowedRecipients: string[];
  allowedTokens: string[];
  allowedMethods: string[];
  requireHumanApproval: string;
  allowedCategories: string[];
  blockedCategories: string[];
  expiresAt: number;
}

export interface Session {
  sessionId: string;
  agentId: string;
  address: string;
  maxAmount: string;
  dailyLimit: string;
  expiresAt: number;
  allowedRecipients: string[];
  allowedMethods: string[];
  createdAt: number;
}

export interface AgentPaymentRequest {
  agentId: string;
  taskId: string;
  recipient: string;
  amount: string;
  token: string;
  method: string;
  category: string;
  purpose: string;
}

export interface AgentPaymentResponse {
  success: boolean;
  receiptId?: string;
  message?: string;
  requiresApproval?: boolean;
}
