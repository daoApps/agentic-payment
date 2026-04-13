import { ethers } from 'ethers';

export interface PaymentPolicy {
  maxAmount: string; // 单笔最大金额
  dailyLimit: string; // 每日限额
  weeklyLimit: string; // 每周限额
  allowedRecipients: string[]; // 允许的收款地址
  allowedTokens: string[]; // 允许的代币
  allowedMethods: string[]; // 允许的方法
  requireHumanApproval: string; // 需要人工批准的金额阈值
  allowedCategories: string[]; // 允许的类别
  blockedCategories: string[]; // 禁止的类别
  expiresAt: number; // 过期时间
}

export interface PolicyContext {
  agentId: string;
  taskId: string;
  recipient: string;
  amount: string;
  token: string;
  method: string;
  category: string;
  timestamp: number;
}

export class PolicyEngine {
  private policies: Map<string, PaymentPolicy> = new Map(); // agentId -> policy
  private dailySpends: Map<string, Map<string, string>> = new Map(); // agentId -> date -> amount
  private weeklySpends: Map<string, Map<string, string>> = new Map(); // agentId -> week -> amount

  constructor() {
    // 初始化默认策略
    this.policies.set('default', {
      maxAmount: '1000000000000000000', // 1 ETH
      dailyLimit: '5000000000000000000', // 5 ETH
      weeklyLimit: '30000000000000000000', // 30 ETH
      allowedRecipients: [], // 空数组表示允许所有
      allowedTokens: ['0x0000000000000000000000000000000000000000'], // 原生代币
      allowedMethods: ['0x00000000'], // 空方法
      requireHumanApproval: '3000000000000000000', // 3 ETH
      allowedCategories: ['api', 'storage', 'compute'],
      blockedCategories: ['personal_transfer'],
      expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000, // 7天
    });
  }

  setPolicy(agentId: string, policy: PaymentPolicy): void {
    this.policies.set(agentId, policy);
  }

  getPolicy(agentId: string): PaymentPolicy {
    return this.policies.get(agentId) || this.policies.get('default')!;
  }

  checkPolicy(context: PolicyContext): { allowed: boolean; reason?: string } {
    const policy = this.getPolicy(context.agentId);

    // 检查过期时间
    if (Date.now() > policy.expiresAt) {
      return { allowed: false, reason: 'Policy expired' };
    }

    // 检查金额
    const amountWei = ethers.utils.parseEther(context.amount);
    const maxAmountWei = ethers.utils.parseEther(policy.maxAmount);
    if (amountWei.gt(maxAmountWei)) {
      return { allowed: false, reason: 'Amount exceeds max limit' };
    }

    // 检查每日限额
    const today = new Date().toISOString().split('T')[0];
    const dailySpend = this.dailySpends.get(context.agentId)?.get(today) || '0';
    const dailySpendWei = ethers.utils.parseEther(dailySpend);
    const dailyLimitWei = ethers.utils.parseEther(policy.dailyLimit);
    if (dailySpendWei.add(amountWei).gt(dailyLimitWei)) {
      return { allowed: false, reason: 'Daily limit exceeded' };
    }

    // 检查每周限额
    const weekStart = new Date();
    weekStart.setDate(weekStart.getDate() - weekStart.getDay());
    const weekKey = weekStart.toISOString().split('T')[0];
    const weeklySpend = this.weeklySpends.get(context.agentId)?.get(weekKey) || '0';
    const weeklySpendWei = ethers.utils.parseEther(weeklySpend);
    const weeklyLimitWei = ethers.utils.parseEther(policy.weeklyLimit);
    if (weeklySpendWei.add(amountWei).gt(weeklyLimitWei)) {
      return { allowed: false, reason: 'Weekly limit exceeded' };
    }

    // 检查收款地址
    if (policy.allowedRecipients.length > 0 && !policy.allowedRecipients.includes(context.recipient)) {
      return { allowed: false, reason: 'Recipient not allowed' };
    }

    // 检查代币
    if (!policy.allowedTokens.includes(context.token)) {
      return { allowed: false, reason: 'Token not allowed' };
    }

    // 检查方法
    if (policy.allowedMethods.length > 0 && !policy.allowedMethods.includes(context.method)) {
      return { allowed: false, reason: 'Method not allowed' };
    }

    // 检查类别
    if (policy.blockedCategories.includes(context.category)) {
      return { allowed: false, reason: 'Category blocked' };
    }

    if (policy.allowedCategories.length > 0 && !policy.allowedCategories.includes(context.category)) {
      return { allowed: false, reason: 'Category not allowed' };
    }

    return { allowed: true };
  }

  recordSpend(agentId: string, amount: string): void {
    // 记录每日支出
    const today = new Date().toISOString().split('T')[0];
    if (!this.dailySpends.has(agentId)) {
      this.dailySpends.set(agentId, new Map());
    }
    const dailyMap = this.dailySpends.get(agentId)!;
    const currentDaily = dailyMap.get(today) || '0';
    const newDaily = ethers.utils.formatEther(
      ethers.utils.parseEther(currentDaily).add(ethers.utils.parseEther(amount))
    );
    dailyMap.set(today, newDaily);

    // 记录每周支出
    const weekStart = new Date();
    weekStart.setDate(weekStart.getDate() - weekStart.getDay());
    const weekKey = weekStart.toISOString().split('T')[0];
    if (!this.weeklySpends.has(agentId)) {
      this.weeklySpends.set(agentId, new Map());
    }
    const weeklyMap = this.weeklySpends.get(agentId)!;
    const currentWeekly = weeklyMap.get(weekKey) || '0';
    const newWeekly = ethers.utils.formatEther(
      ethers.utils.parseEther(currentWeekly).add(ethers.utils.parseEther(amount))
    );
    weeklyMap.set(weekKey, newWeekly);
  }

  requiresHumanApproval(agentId: string, amount: string): boolean {
    const policy = this.getPolicy(agentId);
    const amountWei = ethers.utils.parseEther(amount);
    const thresholdWei = ethers.utils.parseEther(policy.requireHumanApproval);
    return amountWei.gt(thresholdWei);
  }

  resetDailyLimits(): void {
    this.dailySpends.clear();
  }

  resetWeeklyLimits(): void {
    this.weeklySpends.clear();
  }
}
