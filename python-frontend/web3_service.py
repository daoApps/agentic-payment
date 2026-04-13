from __future__ import annotations
from web3 import Web3
from networks import NETWORKS
from typing import Optional, Dict, Any, Tuple
import json


class Web3Service:
    """Web3服务类，用于区块链交互"""
    
    def __init__(self):
        self.w3: Optional[Web3] = None
        self.current_network: Optional[str] = None
        self.connected_address: Optional[str] = None
        
    def connect_to_network(self, network_key: str) -> Tuple[bool, str]:
        """连接到指定的区块链网络"""
        try:
            if network_key not in NETWORKS:
                return False, f"网络 {network_key} 不存在"
                
            network_config = NETWORKS[network_key]
            self.w3 = Web3(Web3.HTTPProvider(network_config['rpc_url']))
            
            if not self.w3.is_connected():
                return False, f"无法连接到 {network_config['name']}"
                
            self.current_network = network_key
            return True, f"成功连接到 {network_config['name']}"
            
        except Exception as e:
            return False, f"连接网络失败: {str(e)}"
            
    def get_network_status(self) -> Dict[str, Any]:
        """获取当前网络状态"""
        if not self.w3 or not self.current_network:
            return {
                'connected': False,
                'network': None,
                'block_number': None,
                'gas_price': None
            }
            
        try:
            network_config = NETWORKS[self.current_network]
            return {
                'connected': self.w3.is_connected(),
                'network': network_config['name'],
                'chain_id': network_config['chain_id'],
                'block_number': self.w3.eth.block_number,
                'gas_price': Web3.from_wei(self.w3.eth.gas_price, 'gwei'),
                'explorer': network_config['explorer']
            }
        except Exception as e:
            return {
                'connected': False,
                'network': self.current_network,
                'error': str(e)
            }
            
    def get_balance(self, address: str) -> Optional[float]:
        """获取指定地址的ETH余额"""
        if not self.w3 or not self.w3.is_connected():
            return None
            
        try:
            balance_wei = self.w3.eth.get_balance(address)
            return float(Web3.from_wei(balance_wei, 'ether'))
        except Exception:
            return None
            
    def sign_transaction(self, tx_data: Dict[str, Any], private_key: str) -> Optional[str]:
        """签名交易（服务器端签名，生产环境应使用前端钱包）"""
        if not self.w3 or not self.w3.is_connected():
            return None
            
        try:
            signed_tx = self.w3.eth.account.sign_transaction(tx_data, private_key)
            return signed_tx.rawTransaction.hex()
        except Exception:
            return None
            
    def send_raw_transaction(self, raw_tx: str) -> Optional[str]:
        """发送原始交易"""
        if not self.w3 or not self.w3.is_connected():
            return None
            
        try:
            tx_hash = self.w3.eth.send_raw_transaction(raw_tx)
            return tx_hash.hex()
        except Exception:
            return None
            
    def get_transaction_receipt(self, tx_hash: str) -> Optional[Dict[str, Any]]:
        """获取交易收据"""
        if not self.w3 or not self.w3.is_connected():
            return None
            
        try:
            receipt = self.w3.eth.get_transaction_receipt(tx_hash)
            if receipt:
                return {
                    'transaction_hash': receipt['transactionHash'].hex(),
                    'block_number': receipt['blockNumber'],
                    'status': 'success' if receipt['status'] == 1 else 'failed',
                    'gas_used': receipt['gasUsed'],
                    'from': receipt['from'],
                    'to': receipt.get('to')
                }
            return None
        except Exception:
            return None


web3_service = Web3Service()
