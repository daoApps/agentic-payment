const { agentInterface, policyEngine, sessionManager } = require('./src');

async function examplePayment() {
  console.log('=== Agentic Payment System Example ===\n');

  // 1. 配置 Agent 策略
  console.log('1. Setting up policy for agent...');
  policyEngine.setPolicy('agent-1', {
    maxAmount: '0.5', // 0.5 ETH
    dailyLimit: '2.0', // 2 ETH
    weeklyLimit: '10.0', // 10 ETH
    allowedRecipients: ['0xRecipient1', '0xRecipient2'],
    allowedTokens: ['0x0000000000000000000000000000000000000000'], // 原生代币
    allowedMethods: ['0x00000000'],
    requireHumanApproval: '1.0', // 1 ETH
    allowedCategories: ['api', 'storage'],
    blockedCategories: ['personal_transfer'],
    expiresAt: Date.now() + 7 * 24 * 60 * 60 * 1000, // 7天
  });
  console.log('Policy set successfully\n');

  // 2. 创建会话
  console.log('2. Creating session for agent...');
  const session = sessionManager.createSession(
    'agent-1',
    '0.5',
    '2.0',
    24 * 60 * 60, // 24小时
    ['0xRecipient1'],
    ['0x00000000']
  );
  console.log('Session created:', session.sessionId);
  console.log('Session address:', session.address);
  console.log('Session expires at:', new Date(session.expiresAt).toISOString());
  console.log('\n');

  // 3. Agent 请求支付
  console.log('3. Agent requesting payment...');
  const paymentRequest = {
    agentId: 'agent-1',
    taskId: 'task-123',
    recipient: '0xRecipient1',
    amount: '0.3', // 0.3 ETH
    token: '0x0000000000000000000000000000000000000000',
    method: '0x00000000',
    category: 'api',
    purpose: 'Payment for API usage',
  };

  const response = await agentInterface.requestPayment(paymentRequest);
  console.log('Payment request response:', response);
  console.log('\n');

  // 4. 检查支付状态
  if (response.receiptId) {
    console.log('4. Checking payment status...');
    const status = agentInterface.getPaymentStatus(response.receiptId);
    console.log('Payment status:', status);
    console.log('\n');
  }

  // 5. 获取 Agent 的支付历史
  console.log('5. Getting agent payment history...');
  const payments = agentInterface.getAgentPayments('agent-1');
  console.log('Agent payments:', payments);
  console.log('\n');

  console.log('=== Example completed ===');
}

examplePayment().catch(console.error);
