// Web3钱包集成模块
class Web3Wallet {
    constructor() {
        this.provider = null;
        this.signer = null;
        this.address = null;
        this.chainId = null;
        this.isConnected = false;
    }

    // 检查MetaMask是否安装
    isMetaMaskInstalled() {
        return typeof window !== 'undefined' && typeof window.ethereum !== 'undefined';
    }

    // 连接MetaMask钱包
    async connectMetaMask() {
        if (!this.isMetaMaskInstalled()) {
            throw new Error('请先安装MetaMask钱包');
        }

        try {
            const accounts = await window.ethereum.request({
                method: 'eth_requestAccounts'
            });

            this.address = accounts[0];
            this.provider = new ethers.BrowserProvider(window.ethereum);
            this.signer = await this.provider.getSigner();
            this.chainId = await this.provider.getNetwork().then(n => n.chainId);
            this.isConnected = true;

            // 监听账户变化
            window.ethereum.on('accountsChanged', (accounts) => {
                if (accounts.length === 0) {
                    this.disconnect();
                } else {
                    this.address = accounts[0];
                    this.onAccountChanged(accounts[0]);
                }
            });

            // 监听网络变化
            window.ethereum.on('chainChanged', (chainId) => {
                this.chainId = chainId;
                this.onNetworkChanged(chainId);
            });

            return {
                address: this.address,
                chainId: this.chainId
            };
        } catch (error) {
            throw new Error('连接钱包失败: ' + error.message);
        }
    }

    // 断开连接
    disconnect() {
        this.provider = null;
        this.signer = null;
        this.address = null;
        this.chainId = null;
        this.isConnected = false;
        this.onDisconnect();
    }

    // 获取当前地址
    getAddress() {
        return this.address;
    }

    // 获取余额
    async getBalance() {
        if (!this.provider || !this.address) {
            return null;
        }
        try {
            const balance = await this.provider.getBalance(this.address);
            return ethers.formatEther(balance);
        } catch (error) {
            console.error('获取余额失败:', error);
            return null;
        }
    }

    // 签名消息
    async signMessage(message) {
        if (!this.signer) {
            throw new Error('钱包未连接');
        }
        try {
            return await this.signer.signMessage(message);
        } catch (error) {
            throw new Error('签名失败: ' + error.message);
        }
    }

    // 发送交易
    async sendTransaction(to, value, data = '0x') {
        if (!this.signer) {
            throw new Error('钱包未连接');
        }
        try {
            const tx = await this.signer.sendTransaction({
                to: to,
                value: ethers.parseEther(value.toString()),
                data: data
            });
            
            const receipt = await tx.wait();
            return {
                hash: receipt.hash,
                status: receipt.status === 1 ? 'success' : 'failed',
                blockNumber: receipt.blockNumber,
                gasUsed: receipt.gasUsed.toString()
            };
        } catch (error) {
            throw new Error('交易失败: ' + error.message);
        }
    }

    // 切换网络
    async switchNetwork(chainId) {
        if (!this.isMetaMaskInstalled()) {
            throw new Error('请先安装MetaMask钱包');
        }
        
        try {
            await window.ethereum.request({
                method: 'wallet_switchEthereumChain',
                params: [{ chainId: '0x' + chainId.toString(16) }]
            });
            this.chainId = chainId;
            return true;
        } catch (switchError) {
            // 如果网络不存在，则添加网络
            if (switchError.code === 4902) {
                const networkInfo = this.getNetworkInfo(chainId);
                if (networkInfo) {
                    try {
                        await window.ethereum.request({
                            method: 'wallet_addEthereumChain',
                            params: [networkInfo]
                        });
                        this.chainId = chainId;
                        return true;
                    } catch (addError) {
                        throw new Error('添加网络失败: ' + addError.message);
                    }
                }
            }
            throw new Error('切换网络失败: ' + switchError.message);
        }
    }

    // 获取网络信息
    getNetworkInfo(chainId) {
        const networks = {
            1: {
                chainId: '0x1',
                chainName: 'Ethereum Mainnet',
                nativeCurrency: {
                    name: 'Ether',
                    symbol: 'ETH',
                    decimals: 18
                },
                rpcUrls: ['https://eth.llamarpc.com'],
                blockExplorerUrls: ['https://etherscan.io']
            },
            11155111: {
                chainId: '0xaa36a7',
                chainName: 'Sepolia Testnet',
                nativeCurrency: {
                    name: 'Sepolia Ether',
                    symbol: 'ETH',
                    decimals: 18
                },
                rpcUrls: ['https://sepolia.llamarpc.com'],
                blockExplorerUrls: ['https://sepolia.etherscan.io']
            },
            5: {
                chainId: '0x5',
                chainName: 'Goerli Testnet',
                nativeCurrency: {
                    name: 'Goerli Ether',
                    symbol: 'ETH',
                    decimals: 18
                },
                rpcUrls: ['https://goerli.llamarpc.com'],
                blockExplorerUrls: ['https://goerli.etherscan.io']
            },
            1109: {
                chainId: '0x455',
                chainName: 'Monad Testnet',
                nativeCurrency: {
                    name: 'Monad',
                    symbol: 'MON',
                    decimals: 18
                },
                rpcUrls: ['https://testnet.monad.xyz'],
                blockExplorerUrls: ['https://testnet.monadscan.io']
            }
        };
        
        return networks[chainId] || null;
    }

    // 账户变化回调（可重写）
    onAccountChanged(address) {
        console.log('账户已切换:', address);
    }

    // 网络变化回调（可重写）
    onNetworkChanged(chainId) {
        console.log('网络已切换:', chainId);
    }

    // 断开连接回调（可重写）
    onDisconnect() {
        console.log('钱包已断开');
    }
}

// 初始化全局钱包实例
const wallet = new Web3Wallet();

// 页面加载时检查钱包状态
document.addEventListener('DOMContentLoaded', async () => {
    const walletButton = document.getElementById('connect-wallet-btn');
    if (walletButton) {
        walletButton.addEventListener('click', async () => {
            try {
                const result = await wallet.connectMetaMask();
                console.log('钱包连接成功:', result);
                
                // 这里可以添加连接成功后的逻辑
                // 例如：更新UI、调用后端API等
                
            } catch (error) {
                console.error(error.message);
                alert(error.message);
            }
        });
    }
});
