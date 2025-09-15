# 实时网页问答 Agent 设置指南

## 快速开始

### 1. 安装依赖
```bash
cd realtime-web-qa-agent
npm install
```

### 2. 配置环境变量
复制环境变量示例文件并编辑：
```bash
cp .env.example .env
```

编辑 `.env` 文件，配置以下必要参数：

#### 必需配置
- `OPENAI_API_KEY`: 你的 OpenAI API 密钥（或兼容的 API 密钥）
- `OPENAI_MODEL`: 使用的模型（默认：gpt-4o-mini）

#### Hosted MCP 配置（推荐）
使用 Bright Data 的托管 MCP 服务：
```env
USE_HOSTED_MCP=true
BRIGHTDATA_API_TOKEN=你的_BRIGHTDATA_API_TOKEN
```

#### 本地 MCP 配置（备选）
如果你想使用本地 MCP 服务器：
```env
USE_HOSTED_MCP=false
MCP_COMMAND=npx
MCP_ARGS=@brightdata/mcp
API_TOKEN=你的_BRIGHTDATA_API_TOKEN
```

#### 回退配置（可选）
如果没有 MCP 服务器，可以使用 Bright Data HTTP API：
```env
BRIGHTDATA_API_TOKEN=你的_BRIGHTDATA_API_TOKEN
```

### 3. 运行服务

#### 启动 Web 服务（推荐）
```bash
npm run web
```
然后访问 http://localhost:8787

#### 命令行模式
```bash
npm run dev -- "你的问题"
```

## 功能特点

1. **智能问答流程**
   - 自动扩展搜索查询
   - 智能筛选相关内容
   - 综合多源信息生成答案

2. **现代化界面**
   - 响应式设计
   - 实时状态反馈
   - 快速示例问题

3. **双重数据源**
   - 优先使用 MCP 协议
   - 自动回退到 HTTP API

## 常见问题

### Q: 如何获取 Bright Data API Token？
A: 访问 [Bright Data](https://brightdata.com) 注册账号并获取 API Token。

### Q: 支持哪些 OpenAI 兼容的 API？
A: 支持任何兼容 OpenAI Chat Completions API 的服务，包括：
- OpenAI
- Azure OpenAI
- 本地部署的兼容服务

### Q: 如何更改端口？
A: 在 `src/server.ts` 中修改 `PORT` 变量（默认 8787）。

## 注意事项

- 确保 Node.js 版本 >= 18
- API 调用会产生费用，请注意使用额度
- 网页抓取效果依赖目标网站的可访问性