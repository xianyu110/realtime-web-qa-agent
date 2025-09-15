# 实时网页问答 Agent（LangChain + MCP）

一个最小可用的 TypeScript 项目，将 LangChain 与 MCP 兼容的网页工具结合，用“搜索 → 抓取 → 综合”流程生成实时答案。优先通过 MCP 服务器调用工具（如 Bright Data MCP 服务器或任意提供 `search`/`fetch` 类工具的 MCP 服务器）；若未配置 MCP，则回退到 Bright Data 的 HTTP Extract API（`/mcp/v1/extract`）。

## 功能特点
- 使用 LangChainJS 编排，支持 OpenAI 兼容聊天模型
- MCP stdio 客户端占位封装，可对接实际 MCP SDK
- 搜索 → 抓取 → 归纳出答案，附参考链接
- 插件化：工具名称、MCP 命令、回退 API 可配置

## 目录结构
- `src/index.ts`：CLI 入口，编排主流程
- `src/mcpClient.ts`：MCP 客户端占位 + Bright Data HTTP 回退实现
- `src/tools.ts`：LangChain Tools（`web_search`、`web_fetch`）
- `.env.example`：环境变量示例

## 环境要求
- Node.js 18+
- OpenAI 兼容 API Key（`OPENAI_API_KEY`）
- MCP 服务器（可选，推荐），例如 Bright Data：`npx @brightdata/mcp`
- 仅回退 Bright Data 时需：`BRIGHTDATA_API_TOKEN`

## 安装与配置
```bash
cd realtime-web-qa-agent
npm install
cp .env.example .env
# 打开 .env，填写 OPENAI_API_KEY，并按需配置 MCP 或回退的 BRIGHTDATA_API_TOKEN
```

## 运行
```bash
# 直接提问（构建后）
npm run qa -- "今天 AI 安全有哪些最新新闻？"

# 开发模式（ts-node）
npm run dev -- "OpenAI o4-mini 有哪些近期更新？"

# 启动网页（默认 http://localhost:8787）
npm run web
```

## 配置 MCP 服务器
默认尝试通过 stdio 启动 MCP 服务器。

- 在 `.env` 设置：`MCP_COMMAND`、`MCP_ARGS`
  - Bright Data 例子：
    - `MCP_COMMAND=npx`
    - `MCP_ARGS=@brightdata/mcp`
    - 如需鉴权可在环境中提供 `API_TOKEN` 或 `BRIGHTDATA_API_TOKEN`

> 说明：`src/mcpClient.ts` 中的 MCP stdio 仅为占位实现，建议替换为 `@modelcontextprotocol/sdk` 的正式客户端以通过 JSON-RPC 调用工具。

## 回退到 Bright Data HTTP API（可选）
若未配置 MCP，将使用 Bright Data 的 Extract API。

- `.env` 中设置：
  - `BRIGHTDATA_API_BASE`（默认 `https://api.brightdata.com/mcp/v1`）
  - `API_TOKEN` 或 `BRIGHTDATA_API_TOKEN`

也可参考以下（Cursor/Claude 等工具常用）JSON 片段并映射到本项目的 `.env`：

```json
{
  "mcpServers": {
    "Bright Data": {
      "command": "npx",
      "args": ["@brightdata/mcp"],
      "env": { "API_TOKEN": "<你的_API_TOKEN>" }
    }
  }
}
```

在本项目中等价配置为：

```
MCP_COMMAND=npx
MCP_ARGS=@brightdata/mcp
API_TOKEN=<你的_API_TOKEN>
```

## 脚本
- `npm run dev`：使用 tsx 运行 TS 源码
- `npm run build`：构建到 `dist`
- `npm run qa -- "问题"`：从构建产物运行 CLI

## 限制与注意
- 实际 MCP 工具名称可能不同，可在 `.env` 调整 `MCP_SEARCH_TOOL`、`MCP_FETCH_TOOL`
- 运行效果依赖网络与目标站点可访问性
- 请勿提交密钥；使用 `.env` 或你的密钥管理工具

## 许可证
MIT
