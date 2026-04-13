# Agentic Payment - Frontend

前端界面为 Agentic Payment 系统提供直观的用户界面，用于管理钱包、策略、会话密钥和支付历史。

## 技术栈

- **React 18+** - 用户界面框架
- **TypeScript** - 类型安全
- **Vite** - 快速的开发构建工具
- **Tailwind CSS** - 实用优先的 CSS 框架
- **React Router** - 路由管理
- **Zustand** - 状态管理
- **React Query** - 数据获取和缓存
- **React Hook Form** - 表单处理
- **Ethers.js** - 区块链交互
- **Lucide React** - 图标库
- **Recharts** - 图表库

## 功能特性

### Dashboard（仪表板）
- 总支出概览
- 每日支出统计
- 待审批支付数量
- 活跃会话显示
- 支出活动图表
- 钱包连接状态

### Payment History（支付历史）
- 支付记录列表
- 搜索和筛选功能
- 状态和风险级别徽章
- 支付详情查看

### Policies（策略管理）
- 创建和编辑支付策略
- 配置单笔最大金额
- 设置每日/每周限额
- 管理允许和阻止的类别
- 配置人工审批阈值

### Sessions（会话密钥）
- 创建和撤销会话密钥
- 查看会话详情
- 管理会话权限
- 会话过期状态显示

### Settings（设置）
- 钱包连接管理
- 网络配置
- 数据导入导出
- 安全设置

## 快速开始

### 安装依赖

```bash
npm install
```

### 开发模式

```bash
npm run dev
```

访问 http://localhost:5173 查看应用。

### 构建生产版本

```bash
npm run build
```

### 预览生产构建

```bash
npm run preview
```

## 项目结构

```
frontend/
├── src/
│   ├── components/        # 可复用组件
│   │   └── Navigation.tsx
│   ├── pages/            # 页面组件
│   │   ├── Dashboard.tsx
│   │   ├── History.tsx
│   │   ├── Policies.tsx
│   │   ├── Sessions.tsx
│   │   └── Settings.tsx
│   ├── store/            # 状态管理
│   │   └── index.ts
│   ├── types/            # TypeScript 类型
│   │   └── index.ts
│   ├── App.tsx           # 主应用组件
│   ├── main.tsx          # 应用入口
│   └── index.css         # 全局样式
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
└── tailwind.config.js
```

## 开发规范

- 使用 TypeScript 进行类型检查
- 遵循 Tailwind CSS 的实用优先设计方法
- 使用 Zustand 管理全局状态
- 使用 React Query 处理异步数据
- 组件化设计，保持代码可复用性

## 浏览器支持

- Chrome (最新版本)
- Firefox (最新版本)
- Safari (最新版本)
- Edge (最新版本)
