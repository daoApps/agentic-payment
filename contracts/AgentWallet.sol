// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/utils/cryptography/ECDSA.sol";
import "@openzeppelin/contracts/utils/cryptography/EIP712.sol";

contract AgentWallet is AccessControl, EIP712 {
    bytes32 public constant AGENT_ROLE = keccak256("AGENT_ROLE");
    bytes32 public constant ADMIN_ROLE = keccak256("ADMIN_ROLE");

    struct Session {
        address agentAddress;
        uint256 maxAmount;
        uint256 dailyLimit;
        uint256 dailySpent;
        uint256 expiresAt;
        mapping(address => bool) allowedRecipients;
        mapping(bytes4 => bool) allowedMethods;
    }

    mapping(bytes32 => Session) public sessions;
    mapping(address => bytes32[]) public agentSessions;

    event SessionCreated(bytes32 indexed sessionId, address indexed agentAddress, uint256 maxAmount, uint256 dailyLimit, uint256 expiresAt);
    event SessionRevoked(bytes32 indexed sessionId);
    event PaymentExecuted(bytes32 indexed sessionId, address indexed recipient, uint256 amount, bytes4 method);
    event DailyLimitReset(address indexed agentAddress, uint256 newDailySpent);

    constructor() EIP712("AgentWallet", "1") {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(ADMIN_ROLE, msg.sender);
    }

    function createSession(
        address agentAddress,
        uint256 maxAmount,
        uint256 dailyLimit,
        uint256 expiresAt,
        address[] calldata allowedRecipients,
        bytes4[] calldata allowedMethods
    ) external onlyRole(ADMIN_ROLE) returns (bytes32) {
        bytes32 sessionId = keccak256(abi.encodePacked(agentAddress, block.timestamp, msg.sender));
        
        Session storage session = sessions[sessionId];
        session.agentAddress = agentAddress;
        session.maxAmount = maxAmount;
        session.dailyLimit = dailyLimit;
        session.dailySpent = 0;
        session.expiresAt = expiresAt;
        
        for (uint i = 0; i < allowedRecipients.length; i++) {
            session.allowedRecipients[allowedRecipients[i]] = true;
        }
        
        for (uint i = 0; i < allowedMethods.length; i++) {
            session.allowedMethods[allowedMethods[i]] = true;
        }
        
        agentSessions[agentAddress].push(sessionId);
        
        emit SessionCreated(sessionId, agentAddress, maxAmount, dailyLimit, expiresAt);
        return sessionId;
    }

    function executePayment(
        bytes32 sessionId,
        address recipient,
        uint256 amount,
        bytes4 method,
        bytes calldata signature
    ) external {
        Session storage session = sessions[sessionId];
        
        require(session.expiresAt > block.timestamp, "Session expired");
        require(session.allowedRecipients[recipient], "Recipient not allowed");
        require(session.allowedMethods[method], "Method not allowed");
        require(amount <= session.maxAmount, "Amount exceeds max limit");
        require(session.dailySpent + amount <= session.dailyLimit, "Daily limit exceeded");
        
        bytes32 digest = _hashTypedDataV4(
            keccak256(
                abi.encode(
                    keccak256("Payment(address recipient,uint256 amount,bytes4 method,bytes32 sessionId,uint256 nonce)"),
                    recipient,
                    amount,
                    method,
                    sessionId,
                    block.timestamp
                )
            )
        );
        
        address signer = ECDSA.recover(digest, signature);
        require(signer == session.agentAddress, "Invalid signature");
        
        session.dailySpent += amount;
        
        (bool success, ) = recipient.call{value: amount}("");
        require(success, "Transfer failed");
        
        emit PaymentExecuted(sessionId, recipient, amount, method);
    }

    function revokeSession(bytes32 sessionId) external onlyRole(ADMIN_ROLE) {
        require(sessions[sessionId].agentAddress != address(0), "Session does not exist");
        
        address agentAddress = sessions[sessionId].agentAddress;
        
        // Remove session from agent's session list
        bytes32[] storage agentSessionList = agentSessions[agentAddress];
        for (uint i = 0; i < agentSessionList.length; i++) {
            if (agentSessionList[i] == sessionId) {
                agentSessionList[i] = agentSessionList[agentSessionList.length - 1];
                agentSessionList.pop();
                break;
            }
        }
        
        delete sessions[sessionId];
        emit SessionRevoked(sessionId);
    }

    function resetDailyLimit(address agentAddress) external onlyRole(ADMIN_ROLE) {
        bytes32[] storage agentSessionList = agentSessions[agentAddress];
        for (uint i = 0; i < agentSessionList.length; i++) {
            sessions[agentSessionList[i]].dailySpent = 0;
        }
        emit DailyLimitReset(agentAddress, 0);
    }

    receive() external payable {}
}
