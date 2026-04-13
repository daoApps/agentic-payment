import { PolicyEngine, PolicyContext } from '../policy/PolicyEngine';
import { SessionManager } from '../session/SessionManager';
import { AuditLogger, PaymentReceipt } from '../audit/AuditLogger';
import { ethers } from 'ethers';

interface AgentPaymentRequest {
  agentId: string;
  taskId: string;
  recipient: string;
  amount: string;
  token: string;
  method: string;
  category: string;
  purpose: string;
}

interface AgentPaymentResponse {
  success: boolean;
  receiptId?: string;
  message?: string;
  requiresApproval?: boolean;
}

export class AgentInterface {
  private policyEngine: PolicyEngine;
  private sessionManager: SessionManager;
  private auditLogger: AuditLogger;
  private walletContract: ethers.Contract;
  private provider: ethers.providers.Provider;
  private signer: ethers.Signer;

  constructor(
    policyEngine: PolicyEngine,
    sessionManager: SessionManager,
    auditLogger: AuditLogger,
    walletContract: ethers.Contract,
    provider: ethers.providers.Provider,
    signer: ethers.Signer
  ) {
    this.policyEngine = policyEngine;
    this.sessionManager = sessionManager;
    this.auditLogger = auditLogger;
    this.walletContract = walletContract;
    this.provider = provider;
    this.signer = signer;
  }

  async requestPayment(request: AgentPaymentRequest): Promise<AgentPaymentResponse> {
    // 1. 创建策略上下文
    const policyContext: PolicyContext = {
      agentId: request.agentId,
      taskId: request.taskId,
      recipient: request.recipient,
      amount: request.amount,
      token: request.token,
      method: request.method,
      category: request.category,
      timestamp: Date.now(),
    };

    // 2. 检查策略
    const policyCheck = this.policyEngine.checkPolicy(policyContext);
    if (!policyCheck.allowed) {
      // 创建失败的审计记录
      const receipt = this.auditLogger.createReceipt({
        taskId: request.taskId,
        agentId: request.agentId,
        userId: await this.signer.getAddress(),
        recipient: request.recipient,
        amount: request.amount,
        token: request.token,
        method: request.method,
        category: request.category,
        sessionId: 'N/A',
        policyHit: [policyCheck.reason!],
        humanApproval: false,
        riskLevel: 'high',
        reason: policyCheck.reason,
      });

      this.auditLogger.updateReceipt(receipt.receiptId, {
        status: 'rejected',
        completedAt: Date.now(),
      });

      return {
        success: false,
        message: policyCheck.reason,
      };
    }

    // 3. 检查是否需要人工批准
    const requiresApproval = this.policyEngine.requiresHumanApproval(request.agentId, request.amount);
    if (requiresApproval) {
      // 创建需要批准的审计记录
      const receipt = this.auditLogger.createReceipt({
        taskId: request.taskId,
        agentId: request.agentId,
        userId: await this.signer.getAddress(),
        recipient: request.recipient,
        amount: request.amount,
        token: request.token,
        method: request.method,
        category: request.category,
        sessionId: 'N/A',
        policyHit: ['Human approval required'],
        humanApproval: true,
        riskLevel: 'medium',
        reason: 'Amount exceeds threshold for automatic approval',
      });

      return {
        success: false,
        receiptId: receipt.receiptId,
        message: 'Payment requires human approval',
        requiresApproval: true,
      };
    }

    // 4. 获取或创建会话
    const sessions = this.sessionManager.getAgentSessions(request.agentId);
    let session = sessions.find(s => 
      s.allowedRecipients.includes(request.recipient) || s.allowedRecipients.length === 0
    );

    if (!session) {
      // 创建新会话
      session = this.sessionManager.createSession(
        request.agentId,
        request.amount,
        request.amount, // 临时设置为请求金额
        24 * 60 * 60, // 24小时
        [request.recipient],
        [request.method]
      );
    }

    // 5. 执行支付
    try {
      // 创建审计记录
      const receipt = this.auditLogger.createReceipt({
        taskId: request.taskId,
        agentId: request.agentId,
        userId: await this.signer.getAddress(),
        recipient: request.recipient,
        amount: request.amount,
        token: request.token,
        method: request.method,
        category: request.category,
        sessionId: session.sessionId,
        policyHit: ['Policy approved'],
        humanApproval: false,
        riskLevel: 'low',
      });

      // 签名支付
      const domain = {
        name: 'AgentWallet',
        version: '1',
        chainId: await this.provider.getNetwork().then(net => net.chainId),
        verifyingContract: this.walletContract.address,
      };

      const types = {
        Payment: [
          { name: 'recipient', type: 'address' },
          { name: 'amount', type: 'uint256' },
          { name: 'method', type: 'bytes4' },
          { name: 'sessionId', type: 'bytes32' },
          { name: 'nonce', type: 'uint256' },
        ],
      };

      const value = {
        recipient: request.recipient,
        amount: ethers.utils.parseEther(request.amount),
        method: request.method,
        sessionId: session.sessionId,
        nonce: Date.now(),
      };

      const signature = this.sessionManager.signTypedDataWithSession(
        session.sessionId,
        domain,
        types,
        value
      );

      if (!signature) {
        throw new Error('Failed to sign payment');
      }

      // 调用合约执行支付
      const tx = await this.walletContract.executePayment(
        session.sessionId,
        request.recipient,
        ethers.utils.parseEther(request.amount),
        request.method,
        signature
      );

      await tx.wait();

      // 更新审计记录
      this.auditLogger.updateReceipt(receipt.receiptId, {
        status: 'completed',
        completedAt: Date.now(),
      });

      // 记录支出
      this.policyEngine.recordSpend(request.agentId, request.amount);

      return {
        success: true,
        receiptId: receipt.receiptId,
        message: 'Payment executed successfully',
      };
    } catch (error) {
      // 更新审计记录为失败
      const receipt = this.auditLogger.getReceiptsByStatus('pending').find(
        r => r.agentId === request.agentId && r.taskId === request.taskId
      );

      if (receipt) {
        this.auditLogger.updateReceipt(receipt.receiptId, {
          status: 'failed',
          reason: error instanceof Error ? error.message : 'Unknown error',
          completedAt: Date.now(),
        });
      }

      return {
        success: false,
        message: error instanceof Error ? error.message : 'Payment failed',
      };
    }
  }

  async approvePayment(receiptId: string): Promise<boolean> {
    const receipt = this.auditLogger.getReceipt(receiptId);
    if (!receipt || receipt.status !== 'pending') {
      return false;
    }

    // 执行支付逻辑（类似 requestPayment）
    // 这里简化处理，实际应该执行与 requestPayment 类似的支付流程

    this.auditLogger.updateReceipt(receiptId, {
      status: 'completed',
      completedAt: Date.now(),
    });

    return true;
  }

  async rejectPayment(receiptId: string, reason: string): Promise<boolean> {
    const receipt = this.auditLogger.getReceipt(receiptId);
    if (!receipt || receipt.status !== 'pending') {
      return false;
    }

    this.auditLogger.updateReceipt(receiptId, {
      status: 'rejected',
      reason,
      completedAt: Date.now(),
    });

    return true;
  }

  getPaymentStatus(receiptId: string): PaymentReceipt | null {
    return this.auditLogger.getReceipt(receiptId);
  }

  getAgentPayments(agentId: string): PaymentReceipt[] {
    return this.auditLogger.getAgentReceipts(agentId);
  }
}
