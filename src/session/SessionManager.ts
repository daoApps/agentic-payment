import { ethers } from 'ethers';

interface Session {
  sessionId: string;
  agentId: string;
  privateKey: string;
  publicKey: string;
  address: string;
  maxAmount: string;
  dailyLimit: string;
  expiresAt: number;
  allowedRecipients: string[];
  allowedMethods: string[];
  createdAt: number;
}

export class SessionManager {
  private sessions: Map<string, Session> = new Map(); // sessionId -> session
  private agentSessions: Map<string, string[]> = new Map(); // agentId -> sessionIds

  createSession(
    agentId: string,
    maxAmount: string,
    dailyLimit: string,
    duration: number, // 会话持续时间（秒）
    allowedRecipients: string[] = [],
    allowedMethods: string[] = []
  ): Session {
    // 生成临时密钥对
    const wallet = ethers.Wallet.createRandom();
    const sessionId = ethers.utils.keccak256(
      ethers.utils.toUtf8Bytes(`${agentId}-${Date.now()}-${Math.random()}`)
    );

    const session: Session = {
      sessionId,
      agentId,
      privateKey: wallet.privateKey,
      publicKey: wallet.publicKey,
      address: wallet.address,
      maxAmount,
      dailyLimit,
      expiresAt: Date.now() + duration * 1000,
      allowedRecipients,
      allowedMethods,
      createdAt: Date.now(),
    };

    this.sessions.set(sessionId, session);

    if (!this.agentSessions.has(agentId)) {
      this.agentSessions.set(agentId, []);
    }
    this.agentSessions.get(agentId)!.push(sessionId);

    return session;
  }

  getSession(sessionId: string): Session | null {
    const session = this.sessions.get(sessionId);
    if (!session) return null;

    // 检查是否过期
    if (Date.now() > session.expiresAt) {
      this.revokeSession(sessionId);
      return null;
    }

    return session;
  }

  getAgentSessions(agentId: string): Session[] {
    const sessionIds = this.agentSessions.get(agentId) || [];
    const validSessions: Session[] = [];

    for (const sessionId of sessionIds) {
      const session = this.getSession(sessionId);
      if (session) {
        validSessions.push(session);
      }
    }

    return validSessions;
  }

  revokeSession(sessionId: string): boolean {
    const session = this.sessions.get(sessionId);
    if (!session) return false;

    // 从 agent 的会话列表中移除
    const agentSessions = this.agentSessions.get(session.agentId);
    if (agentSessions) {
      const index = agentSessions.indexOf(sessionId);
      if (index !== -1) {
        agentSessions.splice(index, 1);
      }
    }

    // 删除会话
    this.sessions.delete(sessionId);
    return true;
  }

  revokeAgentSessions(agentId: string): boolean {
    const sessionIds = this.agentSessions.get(agentId);
    if (!sessionIds) return false;

    for (const sessionId of sessionIds) {
      this.sessions.delete(sessionId);
    }

    this.agentSessions.delete(agentId);
    return true;
  }

  signWithSession(sessionId: string, message: string): string | null {
    const session = this.getSession(sessionId);
    if (!session) return null;

    const wallet = new ethers.Wallet(session.privateKey);
    return wallet.signMessage(message);
  }

  signTypedDataWithSession(
    sessionId: string,
    domain: any,
    types: any,
    value: any
  ): string | null {
    const session = this.getSession(sessionId);
    if (!session) return null;

    const wallet = new ethers.Wallet(session.privateKey);
    return wallet._signTypedData(domain, types, value);
  }

  isSessionValid(sessionId: string): boolean {
    const session = this.getSession(sessionId);
    return session !== null;
  }

  cleanupExpiredSessions(): number {
    let count = 0;
    const now = Date.now();

    for (const [sessionId, session] of this.sessions.entries()) {
      if (now > session.expiresAt) {
        this.revokeSession(sessionId);
        count++;
      }
    }

    return count;
  }
}
