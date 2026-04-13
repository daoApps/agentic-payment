# Agentic Pay

## 项目概述

Agentic Pay 是一个安全、高效的代理支付系统，专为区块链支付场景设计。它提供了完整的支付管理、会话密钥管理、支付策略配置和多链支持功能。

## 核心特性

### 🔐 安全特性
- **CSRF保护**：完整的跨站请求伪造防护
- **密码加密**：使用bcrypt进行密码哈希
- **会话管理**：安全的会话ID生成和管理
- **多因素认证**：预留扩展接口

### 📊 功能特性
- **支付历史**：完整的交易记录和查询
- **支付策略**：可配置的支付限额和规则
- **会话密钥**：代理会话管理和权限控制
- **多链支持**：以太坊主网、Sepolia、Goerli、Monad测试网
- **MetaMask集成**：前端钱包连接
- **多语言支持**：中英文双语界面

### 🚀 部署特性
- **Docker容器化**：轻量级容器部署
- **CI/CD自动化**：GitHub Actions集成
- **环境变量管理**：配置文件和环境变量支持
- **数据库备份**：自动备份和清理

### ⚡ 性能特性
- **缓存机制**：减少数据库查询
- **异步处理**：FastAPI异步框架
- **模板缓存**：Jinja2模板优化

## 技术栈

- **后端**：FastAPI, Python 3.14
- **数据库**：SQLite (生产环境可配置为PostgreSQL)
- **前端**：HTML, Bootstrap 5, JavaScript
- **区块链**：Web3.py, MetaMask
- **部署**：Docker, GitHub Actions

## 快速开始

### 系统要求
- Python 3.14+
- Docker (可选，用于容器化部署)
- MetaMask浏览器扩展 (用于钱包连接)

### 安装步骤

1. **克隆仓库**
```bash
git clone <repository-url>
cd agentic-payment/python-frontend
```

2. **安装依赖**
```bash
pip install -r requirements.txt
```

3. **配置环境**
```bash
cp .env.example .env
# 编辑.env文件配置环境变量
```

4. **运行应用**
```bash
python main.py
```

应用将在 `http://127.0.0.1:8000` 启动

### Docker部署

1. **构建镜像**
```bash
docker build -t agentic-pay .
```

2. **运行容器**
```bash
docker run -d \
  -p 8000:8000 \
  --name agentic-pay \
  --env-file .env \
  -v $(pwd)/backups:/app/backups \
  agentic-pay
```

## 目录结构

```
agentic-payment/
└── python-frontend/
    ├── .github/              # GitHub Actions配置
    ├── scripts/               # 辅助脚本
    ├── static/               # 静态文件
    │   └── js/              # JavaScript文件
    ├── templates/            # HTML模板
    ├── .dockerignore         # Docker忽略文件
    ├── .env.example          # 环境变量模板
    ├── DEPLOYMENT_GUIDE.md   # 部署指南
    ├── Dockerfile            # Dockerfile
    ├── README.md             # 项目说明
    ├── agentic_pay.db        # SQLite数据库
    ├── cache_service.py      # 缓存服务
    ├── config.py             # 配置管理
    ├── csrf_protection.py    # CSRF保护
    ├── logger.py             # 日志系统
    ├── main.py               # 主应用
    ├── networks.py           # 网络配置
    ├── requirements.txt      # 依赖文件
    ├── security.py           # 安全管理
    ├── translations.py       # 翻译文件
    └── web3_service.py       # Web3服务
```

## 主要功能模块

### 1. 仪表盘
- 总支出统计
- 今日支出
- 待审批交易
- 活跃会话数
- 支出趋势图表
- 钱包状态

### 2. 支付历史
- 交易记录查询
- 交易详情查看
- 状态筛选
- 风险等级展示

### 3. 支付策略
- 为代理配置支付限额
- 每日/每周限额设置
- 人工审批阈值设置
- 允许/禁止的交易类别

### 4. 会话密钥
- 创建代理会话
- 会话权限管理
- 会话状态监控
- 会话撤销功能

### 5. 设置
- 钱包连接/断开
- 区块链网络选择
- 语言切换
- 网络状态查看

## 区块链集成

### 支持的网络
- **Ethereum Mainnet** (主网)
- **Sepolia Testnet** (测试网)
- **Goerli Testnet** (测试网)
- **Monad Testnet** (测试网)

### 钱包集成
- **MetaMask** 前端集成
- 网络自动切换
- 余额查询
- 交易签名和发送

## 安全配置

### 环境变量
- `APP_SECRET_KEY`：应用密钥
- `SESSION_COOKIE_SECURE`：是否使用HTTPS
- `CSRF_ENABLED`：是否启用CSRF保护
- `LOG_LEVEL`：日志级别

### 安全最佳实践
- 使用强密码
- 启用HTTPS
- 定期备份数据库
- 配置防火墙
- 定期更新依赖

## CI/CD配置

项目使用GitHub Actions进行自动化部署：
- 自动测试和代码检查
- 自动构建Docker镜像
- 推送到Docker Hub

### 所需Secrets
- `DOCKER_USERNAME`：Docker Hub用户名
- `DOCKER_PASSWORD`：Docker Hub密码

## 数据库管理

### 备份策略
- 自动时间戳备份
- 保留最近7天的备份
- 可配置的备份目录

### 备份命令
```bash
# 基本备份
python scripts/backup_db.py

# 自定义路径
python scripts/backup_db.py /path/to/db.db /path/to/backups
```

### 定期备份
```bash
# 每天凌晨2点备份
0 2 * * * cd /path/to/project && python scripts/backup_db.py
```

## 开发指南

### 代码风格
- 使用Flake8进行代码检查
- 最大行长度：120字符
- 遵循PEP 8规范

### 测试
- 运行测试：`python -m pytest`
- 代码检查：`flake8 --max-line-length=120 .`

### 调试
- 设置 `APP_DEBUG=true` 启用调试模式
- 查看日志文件：`tail -f app.log`

## 贡献

欢迎贡献代码！请遵循以下步骤：

1. Fork 仓库
2. 创建特性分支
3. 提交更改
4. 推送到分支
5. 创建 Pull Request

## 许可证

本项目采用 MIT 许可证。详见 [LICENSE](LICENSE) 文件。

## 联系方式

- **项目维护者**：[Your Name]
- **Email**：[your-email@example.com]
- **GitHub**：[your-github-username]

## 致谢

- **FastAPI**：高性能异步Web框架
- **Web3.py**：以太坊区块链集成
- **Bootstrap**：前端UI框架
- **SQLAlchemy**：ORM框架
- **Docker**：容器化平台

---

**Agentic Pay** - 安全、高效的代理支付系统 🚀
