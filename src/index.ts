import { PolicyEngine } from './policy/PolicyEngine';
import { SessionManager } from './session/SessionManager';
import { AuditLogger } from './audit/AuditLogger';
import { AgentInterface } from './agent/AgentInterface';
import { ethers } from 'ethers';
import fs from 'fs';
import path from 'path';

// 读取合约 ABI
const abiPath = path.join(__dirname, '../contracts/AgentWallet.json');
const abi = JSON.parse(fs.readFileSync(abiPath, 'utf8')).abi;

// 配置
const config = {
  rpcUrl: 'https://testnet.monad.xyz', // Monad 测试网
  walletAddress: '0xYourDeployedWalletAddress', // 部署后的钱包合约地址
  privateKey: '0xYourPrivateKey', // 用户私钥（仅用于测试）
};

// 初始化组件
const policyEngine = new PolicyEngine();
const sessionManager = new SessionManager();
const auditLogger = new AuditLogger();

// 初始化 ethers
const provider = new ethers.providers.JsonRpcProvider(config.rpcUrl);
const signer = new ethers.Wallet(config.privateKey, provider);
const walletContract = new ethers.Contract(config.walletAddress, abi, signer);

// 初始化 Agent 接口
const agentInterface = new AgentInterface(
  policyEngine,
  sessionManager,
  auditLogger,
  walletContract,
  provider,
  signer
);

// 导出 API
export {
  agentInterface,
  policyEngine,
  sessionManager,
  auditLogger,
  PolicyEngine,
  SessionManager,
  AuditLogger,
  AgentInterface,
};

// CLI 示例
if (require.main === module) {
  console.log('Agentic Payment System initialized');
  console.log('Wallet address:', config.walletAddress);
  console.log('Connected to:', config.rpcUrl);
  
  // 示例：创建会话
  const session = sessionManager.createSession(
    'test-agent-1',
    '1.0', // 1 ETH
    '5.0', // 5 ETH 每日
    24 * 60 * 60, // 24小时
    ['0xRecipientAddress'],
    ['0x00000000']
  );
  
  console.log('Created session:', session.sessionId);
  console.log('Session address:', session.address);
}
