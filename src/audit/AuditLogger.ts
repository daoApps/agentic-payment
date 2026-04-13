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

export class AuditLogger {
  private receipts: Map<string, PaymentReceipt> = new Map(); // receiptId -> receipt
  private agentReceipts: Map<string, string[]> = new Map(); // agentId -> receiptIds
  private userReceipts: Map<string, string[]> = new Map(); // userId -> receiptIds

  createReceipt(receipt: Omit<PaymentReceipt, 'receiptId' | 'timestamp' | 'status'>): PaymentReceipt {
    const receiptId = this.generateReceiptId();
    const newReceipt: PaymentReceipt = {
      ...receipt,
      receiptId,
      status: 'pending',
      timestamp: Date.now(),
    };

    this.receipts.set(receiptId, newReceipt);

    // 按 agent 索引
    if (!this.agentReceipts.has(receipt.agentId)) {
      this.agentReceipts.set(receipt.agentId, []);
    }
    this.agentReceipts.get(receipt.agentId)!.push(receiptId);

    // 按用户索引
    if (!this.userReceipts.has(receipt.userId)) {
      this.userReceipts.set(receipt.userId, []);
    }
    this.userReceipts.get(receipt.userId)!.push(receiptId);

    return newReceipt;
  }

  updateReceipt(receiptId: string, updates: Partial<PaymentReceipt>): PaymentReceipt | null {
    const receipt = this.receipts.get(receiptId);
    if (!receipt) return null;

    const updatedReceipt = {
      ...receipt,
      ...updates,
    };

    this.receipts.set(receiptId, updatedReceipt);
    return updatedReceipt;
  }

  getReceipt(receiptId: string): PaymentReceipt | null {
    return this.receipts.get(receiptId) || null;
  }

  getAgentReceipts(agentId: string): PaymentReceipt[] {
    const receiptIds = this.agentReceipts.get(agentId) || [];
    return receiptIds.map(id => this.receipts.get(id)!).filter(Boolean);
  }

  getUserReceipts(userId: string): PaymentReceipt[] {
    const receiptIds = this.userReceipts.get(userId) || [];
    return receiptIds.map(id => this.receipts.get(id)!).filter(Boolean);
  }

  getReceiptsByStatus(status: PaymentReceipt['status']): PaymentReceipt[] {
    return Array.from(this.receipts.values()).filter(receipt => receipt.status === status);
  }

  getReceiptsByDateRange(startTime: number, endTime: number): PaymentReceipt[] {
    return Array.from(this.receipts.values()).filter(
      receipt => receipt.timestamp >= startTime && receipt.timestamp <= endTime
    );
  }

  exportReceipts(format: 'json' | 'csv'): string {
    const receipts = Array.from(this.receipts.values());

    if (format === 'json') {
      return JSON.stringify(receipts, null, 2);
    } else {
      const headers = [
        'receiptId', 'taskId', 'agentId', 'userId', 'recipient', 'amount', 'token',
        'method', 'category', 'sessionId', 'policyHit', 'humanApproval', 'riskLevel',
        'status', 'reason', 'timestamp', 'completedAt'
      ];

      const rows = receipts.map(receipt => [
        receipt.receiptId,
        receipt.taskId,
        receipt.agentId,
        receipt.userId,
        receipt.recipient,
        receipt.amount,
        receipt.token,
        receipt.method,
        receipt.category,
        receipt.sessionId,
        receipt.policyHit.join(','),
        receipt.humanApproval,
        receipt.riskLevel,
        receipt.status,
        receipt.reason || '',
        receipt.timestamp,
        receipt.completedAt || ''
      ]);

      const csvContent = [
        headers.join(','),
        ...rows.map(row => row.join(','))
      ].join('\n');

      return csvContent;
    }
  }

  private generateReceiptId(): string {
    return `receipt_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
}
