# 区块链网络配置

NETWORKS = {
    'mainnet': {
        'name': 'Ethereum Mainnet',
        'rpc_url': 'https://eth.llamarpc.com',
        'chain_id': 1,
        'explorer': 'https://etherscan.io'
    },
    'sepolia': {
        'name': 'Sepolia Testnet',
        'rpc_url': 'https://sepolia.llamarpc.com',
        'chain_id': 11155111,
        'explorer': 'https://sepolia.etherscan.io'
    },
    'goerli': {
        'name': 'Goerli Testnet',
        'rpc_url': 'https://goerli.llamarpc.com',
        'chain_id': 5,
        'explorer': 'https://goerli.etherscan.io'
    },
    'monad_testnet': {
        'name': 'Monad Testnet',
        'rpc_url': 'https://testnet.monad.xyz',
        'chain_id': 1109,
        'explorer': 'https://testnet.monadscan.io'
    }
}

# 默认网络
DEFAULT_NETWORK = 'monad_testnet'