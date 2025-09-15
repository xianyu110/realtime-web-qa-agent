# 使用 LangChain + Bright Data MCP 构建实时网页问答 Agent：突破 AI 应用的数据获取瓶颈

在 AI 时代，大语言模型（LLM）的智能体需要实时访问网页数据来增强推理能力。传统的爬虫复杂、维护成本高，而 Bright Data 的 MCP（Model Context Protocol）Server 提供了一个优雅的解决方案。今天，我将和大家分享如何结合 LangChain 和 Bright Data MCP 构建一个"实时网页问答 Agent"。

## 🎯 为什么需要实时网页数据访问？

LLM 智能体需要实时上下文来增强推理能力，但传统爬虫复杂、维护成本高。Bright Data MCP 提供"即插即用"的网页数据访问能力，让 AI 应用能够：

- 突破训练数据的时效性限制
- 访问动态渲染的现代网页内容
- 自动处理反爬虫机制
- 支持全球范围的数据访问

## 🌟 Bright Data MCP Server 简介

Bright Data 是全球排名居首的网络数据平台，为几乎所有行业 2 万多家组织的公共数据需求提供支持。其 MCP Server 具有以下特点：

### 核心优势
- **免费使用**：每月 5,000 次请求，前 3 个月免费
- **两种部署方式**：远程托管(推荐)与本地部署
- **支持 SSE 和标准 HTTP**：适配各种应用场景
- **免维护**：自动解锁、自动处理 JavaScript 渲染

### 技术亮点
- 支持多种模式（Rapid、Pro）通过 URL 参数控制
- 集成 Claude、Cursor、LangChain、n8n 等主流工具
- 提供 unlocker、browser 等多种访问模式
- 支持高级用户的自定义配置

## 🏗️ 系统架构

我们的实时网页问答 Agent 采用了清晰的分层架构：

```
┌─────────────────────┐
│   前端界面          │ ← 现代化的 React/Vue UI
├─────────────────────┤
│   API 服务器        │ ← Express.js REST API
├─────────────────────┤
│   LangChain 编排层  │ ← 智能工作流管理
├─────────────────────┤
│   MCP 工具层        │ ← 标准化工具接口
├─────────────────────┤
│ Bright Data MCP     │ ← 数据获取引擎
└─────────────────────┘
```

## 🔧 核心实现

### 1. 配置 Bright Data MCP

Bright Data 提供两种 MCP 集成方式：

#### 方式一：Hosted MCP（推荐）

使用托管的 MCP 服务器，通过 SSE（Server-Sent Events）连接：

```typescript
// 配置 Hosted MCP 客户端
const hostedMcp = new HostedMCPClient({
  apiToken: "your_brightdata_api_token"
});

// 连接到 Bright Data 的托管服务
await hostedMcp.connect();

// 使用工具
const searchResults = await hostedMcp.callTool("search_engine", {
  query: "最新 AI 技术",
  engine: "google"
});
```

#### 方式二：本地 MCP 服务器

通过 stdio 启动本地 MCP 服务器：

```json
{
  "mcpServers": {
    "Bright Data": {
      "command": "npx",
      "args": ["@brightdata/mcp"],
      "env": {
        "API_TOKEN": "your_api_token",
        "WEB_UNLOCKER_ZONE": "china",
        "BROWSER_ZONE": "china"
      }
    }
  }
}
```

### 2. 智能问答流水线

整个问答过程分为五个关键步骤：

```typescript
export async function runQA(question: string): Promise<QAResult> {
  // 步骤1：问题理解与查询扩展
  const queries = await llm.invoke({
    prompt: `将问题扩展为2-3个搜索查询：${question}`,
    format: { queries: ["query1", "query2", "query3"] }
  });
  
  // 步骤2：并行搜索 - 使用 Bright Data MCP
  const searchResults = await Promise.all(
    queries.map(q => mcpClient.search(q))
  );
  
  // 步骤3：智能筛选最相关的URL
  const relevantUrls = await llm.selectRelevant(searchResults, question);
  
  // 步骤4：深度内容抓取
  const pages = await Promise.all(
    relevantUrls.map(url => mcpClient.fetch(url, {
      mode: 'browser',  // 处理动态内容
      pro: 1           // 使用Pro模式确保质量
    }))
  );
  
  // 步骤5：综合答案生成
  const answer = await llm.synthesize(question, pages);
  
  return { answer, sources: relevantUrls, usedMcp: true };
}
```

### 3. MCP 工具封装

通过 LangChain 的 DynamicTool 封装 Bright Data MCP：

```typescript
import { DynamicTool } from "@langchain/core/tools";
import { Client } from "@modelcontextprotocol/sdk/client";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio";

export function createBrightDataTools() {
  const transport = new StdioClientTransport({
    command: "npx",
    args: ["@brightdata/mcp"],
    env: { API_TOKEN: process.env.BRIGHTDATA_API_TOKEN }
  });
  
  const client = new Client({ name: "langchain-agent" });
  await client.connect(transport);
  
  return {
    searchTool: new DynamicTool({
      name: "web_search",
      description: "Search the web using Google",
      func: async (query) => {
        const result = await client.callTool("web.search", { query });
        return JSON.stringify(result);
      }
    }),
    
    fetchTool: new DynamicTool({
      name: "web_fetch",
      description: "Fetch and extract content from any URL",
      func: async (url) => {
        const result = await client.callTool("web.fetch", { 
          url,
          selector: "body",  // 可自定义选择器
          mode: "browser"    // 使用浏览器模式
        });
        return result.content;
      }
    })
  };
}
```

## 💡 实战示例

### 示例一：Python 调用 MCP API 实时抓取 Google 搜索结果

```python
import asyncio
from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client

async def search_google(query):
    server_params = StdioServerParameters(
        command="npx",
        args=["@brightdata/mcp"],
        env={"API_TOKEN": "your_token"}
    )
    
    async with stdio_client(server_params) as (read, write):
        async with ClientSession(read, write) as session:
            result = await session.call_tool(
                "web.search",
                arguments={"query": query}
            )
            return result

# 使用示例
results = await search_google("最新 AI 技术突破")
```

### 示例二：在 Claude Desktop Extension 中集成

```javascript
// claude_desktop_config.json
{
  "mcpServers": {
    "brightdata": {
      "command": "npx",
      "args": ["@brightdata/mcp"],
      "env": {
        "API_TOKEN": process.env.BRIGHTDATA_TOKEN
      }
    }
  }
}
```

### 示例三：使用 n8n + MCP 实现自动化工作流

```javascript
// n8n workflow node
{
  "name": "Bright Data MCP",
  "type": "n8n-nodes-mcp",
  "parameters": {
    "operation": "web.fetch",
    "url": "={{ $json.targetUrl }}",
    "options": {
      "mode": "browser",
      "waitForSelector": ".main-content"
    }
  }
}
```

### 示例四：结合 LangChain 构建完整的问答系统

这正是我们项目的核心实现，通过 LangChain 编排多个 MCP 工具调用，实现：

1. **智能查询规划**：理解用户意图，生成多个搜索查询
2. **并行数据获取**：同时搜索和抓取多个数据源
3. **内容理解与过滤**：提取关键信息，过滤无关内容
4. **答案综合生成**：基于多源数据生成准确、全面的答案

## 🚀 快速开始

### 1. 获取 Bright Data API Token

访问 [Bright Data](https://bright.cn/ai/mcp-server) 注册账号，获取免费的 API Token。

### 2. 安装依赖

```bash
# 克隆项目
git clone <repository-url>
cd realtime-web-qa-agent

# 安装依赖
npm install

# 安装 Bright Data MCP
npm install @brightdata/mcp
```

### 3. 配置环境变量

```env
# .env 文件
OPENAI_API_KEY=your_openai_key
BRIGHTDATA_API_TOKEN=your_brightdata_token
MCP_COMMAND=npx
MCP_ARGS=@brightdata/mcp
WEB_UNLOCKER_ZONE=china
BROWSER_ZONE=china
```

### 4. 启动服务

```bash
# 开发模式
npm run dev

# 生产模式
npm run build && npm start

# 访问 http://localhost:8787
```

## 🎨 用户界面特性

- **现代化设计**：基于 Tailwind CSS 的响应式界面
- **实时反馈**：显示搜索、抓取、生成的每个步骤
- **来源追踪**：清晰展示信息来源，确保可信度
- **快速示例**：预设常见问题，一键体验

## 📊 性能优化策略

1. **并行处理**：同时执行多个搜索和抓取任务
2. **智能缓存**：避免重复抓取相同页面
3. **内容截断**：限制单页内容大小，加快处理速度
4. **降级策略**：MCP 不可用时自动切换到备用方案

## 🛡️ 最佳实践

### 使用建议
- 前 3 个月充分利用免费额度进行开发测试
- 根据需求选择 Rapid 或 Pro 模式
- 合理使用 URL 参数控制抓取行为
- 实现错误重试和降级机制

### 安全考虑
- 使用环境变量管理 API Token
- 实施请求频率限制
- 验证用户输入，防止恶意请求
- 定期轮换 API Token

## 🎯 应用场景

1. **实时问答系统**：回答需要最新信息的问题
2. **竞品监控**：自动追踪竞争对手动态
3. **价格追踪**：监控电商平台价格变化
4. **新闻聚合**：汇总特定主题的最新报道
5. **学术研究**：收集最新的研究进展

## 💭 总结

通过结合 LangChain 的智能编排能力和 Bright Data MCP 的强大数据获取能力，我们成功构建了一个生产级的实时网页问答系统。这个项目展示了如何：

- 使用 MCP 协议标准化工具调用
- 通过 Bright Data 轻松获取网页数据
- 利用 LangChain 实现智能工作流
- 构建用户友好的 AI 应用界面

最重要的是，Bright Data MCP 让我们无需关心爬虫细节，专注于业务逻辑的实现。无论是个人开发者还是企业团队，都可以快速构建强大的 AI 应用。

---

**项目资源**
- 项目代码：[GitHub Repository]
- Bright Data MCP：https://bright.cn/ai/mcp-server
- 官方文档：https://docs.brightdata.com/api-reference/MCP-Server
- NPM 包：https://www.npmjs.com/package/@brightdata/mcp
- 免费试用：https://get.brightdata.com/afftest

**技术栈**：TypeScript、LangChain、Bright Data MCP、Express.js、React

如果你正在构建需要实时网页数据的 AI 应用，Bright Data MCP + LangChain 绝对是你的最佳选择。立即开始，享受每月 5,000 次的免费额度吧！

Happy Coding! 🚀