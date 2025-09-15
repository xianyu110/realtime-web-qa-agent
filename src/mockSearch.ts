// 模拟搜索功能，用于演示和测试
export async function mockSearch(query: string) {
  console.log("[Mock Search] Query:", query);
  
  // 模拟搜索结果
  const mockResults = {
    "人工智能": [
      {
        title: "什么是人工智能？AI 的定义、应用和未来",
        url: "https://example.com/what-is-ai",
        snippet: "人工智能（Artificial Intelligence，简称 AI）是指由计算机系统执行的通常需要人类智能的任务..."
      },
      {
        title: "2024年人工智能发展趋势报告",
        url: "https://example.com/ai-trends-2024",
        snippet: "根据最新研究，2024年人工智能将在以下领域取得重大突破：大语言模型、多模态AI、边缘计算..."
      },
      {
        title: "人工智能在医疗领域的应用",
        url: "https://example.com/ai-in-healthcare",
        snippet: "AI 正在革新医疗行业，从疾病诊断到药物研发，人工智能技术正在提高医疗效率和准确性..."
      }
    ],
    "今天科技新闻": [
      {
        title: "OpenAI 发布新版 GPT-4 Turbo 模型",
        url: "https://openai.com/blog/gpt-4-turbo",
        snippet: "OpenAI 今日宣布推出 GPT-4 Turbo 的最新版本，该模型在推理能力和响应速度上都有显著提升..."
      },
      {
        title: "谷歌 Gemini 2.0 正式发布",
        url: "https://blog.google/technology/ai/gemini-2",
        snippet: "谷歌发布 Gemini 2.0，这是其最强大的多模态 AI 模型，支持更长的上下文窗口..."
      },
      {
        title: "微软将 AI 助手深度集成到 Windows 12",
        url: "https://blogs.microsoft.com/ai/windows-12-ai",
        snippet: "微软宣布 Windows 12 将深度集成 AI 功能，包括智能搜索、自动任务管理等..."
      }
    ],
    "OpenAI最新发布": [
      {
        title: "OpenAI DevDay 2024 重大更新",
        url: "https://openai.com/devday",
        snippet: "OpenAI 在 DevDay 2024 上发布了多项重大更新，包括 GPT-4 Turbo、新的 API 功能..."
      },
      {
        title: "ChatGPT 企业版新功能发布",
        url: "https://openai.com/chatgpt-enterprise",
        snippet: "ChatGPT 企业版推出新功能，包括更强的数据安全性、团队协作工具..."
      }
    ],
    "Claude API开发": [
      {
        title: "Claude API 最佳实践指南",
        url: "https://docs.anthropic.com/claude/docs",
        snippet: "本指南介绍如何使用 Claude API 进行开发，包括认证、请求格式、响应处理..."
      },
      {
        title: "使用 Claude API 构建智能应用",
        url: "https://www.anthropic.com/claude-api-tutorial",
        snippet: "详细教程：如何使用 Claude API 构建智能对话应用，包括代码示例..."
      }
    ],
    "bright data": [
      {
        title: "Bright Data MCP Server - 为 AI 提供网页数据访问",
        url: "https://bright.cn/ai/mcp-server",
        snippet: "Bright Data MCP Server 为 AI 应用提供即插即用的网页数据访问能力，支持 Claude、LangChain 等..."
      },
      {
        title: "如何使用 Bright Data 进行网页数据抓取",
        url: "https://docs.brightdata.com/getting-started",
        snippet: "完整的 Bright Data 使用指南，包括代理网络、Web Unlocker、数据收集器等功能..."
      }
    ],
    "langchain": [
      {
        title: "LangChain 官方文档 - 构建 LLM 应用",
        url: "https://python.langchain.com/docs",
        snippet: "LangChain 是一个用于开发由语言模型驱动的应用程序的框架..."
      },
      {
        title: "LangChain + MCP 实现实时数据访问",
        url: "https://blog.langchain.dev/mcp-integration",
        snippet: "了解如何使用 LangChain 结合 MCP 协议，让 AI 应用能够访问实时网页数据..."
      }
    ]
  };

  // 延迟模拟网络请求
  await new Promise(resolve => setTimeout(resolve, 300));

  // 返回相关结果或默认结果
  const normalizedQuery = query.toLowerCase();
  
  // 首先尝试精确匹配
  for (const [key, results] of Object.entries(mockResults)) {
    if (normalizedQuery.includes(key.toLowerCase()) || key.toLowerCase().includes(normalizedQuery)) {
      return results;
    }
  }

  // 然后尝试关键词匹配
  const keywords = normalizedQuery.split(/\s+/);
  for (const [key, results] of Object.entries(mockResults)) {
    const keyLower = key.toLowerCase();
    if (keywords.some(kw => keyLower.includes(kw) || kw.includes(keyLower))) {
      return results;
    }
  }

  // 默认结果
  return [
    {
      title: `关于"${query}"的最新信息`,
      url: "https://www.example.com/search?q=" + encodeURIComponent(query),
      snippet: `这是关于"${query}"的搜索结果。根据最新数据，该主题涉及多个方面的内容...`
    },
    {
      title: `${query} - 维基百科`,
      url: "https://zh.wikipedia.org/wiki/" + encodeURIComponent(query),
      snippet: `${query}是一个广泛的概念，包含了多个相关领域的知识和应用...`
    },
    {
      title: `深入了解${query}的完整指南`,
      url: "https://www.guide.com/" + encodeURIComponent(query),
      snippet: `本指南详细介绍了${query}的基本概念、应用场景和最佳实践...`
    }
  ];
}

// 模拟网页抓取
export async function mockFetch(url: string) {
  console.log("[Mock Fetch] URL:", url);
  
  const mockContent: Record<string, string> = {
    "https://example.com/what-is-ai": `
# 什么是人工智能？AI 的定义、应用和未来

发布时间：2024年12月15日

## 人工智能的定义

人工智能（Artificial Intelligence，简称 AI）是指由计算机系统执行的通常需要人类智能的任务。这包括学习、推理、问题解决、感知、语言理解等能力。

## AI 的主要类型

1. **弱人工智能（Narrow AI）**
   - 专注于特定任务
   - 例如：语音助手、推荐系统、图像识别

2. **强人工智能（General AI）**
   - 具有人类级别的认知能力
   - 目前仍在研究阶段

3. **超人工智能（Super AI）**
   - 超越人类智能
   - 理论概念，尚未实现

## 当前应用领域

- **医疗健康**：疾病诊断、药物研发、个性化治疗
- **金融服务**：风险评估、欺诈检测、智能投顾
- **教育科技**：个性化学习、智能辅导、自动评分
- **交通运输**：自动驾驶、交通优化、物流管理
- **娱乐媒体**：内容推荐、游戏AI、虚拟角色

## 未来发展趋势

人工智能正在快速发展，未来将在更多领域发挥重要作用。随着技术的进步，AI 将变得更加智能、高效和普及。
`,
    "https://example.com/ai-trends-2024": `
# 2024年人工智能发展趋势报告

## 执行摘要

2024年是人工智能发展的关键一年，多项技术取得突破性进展。

## 主要趋势

### 1. 大语言模型的进化
- GPT-4 及其后续版本的发布
- 多模态能力成为标配
- 推理能力显著提升

### 2. AI 应用的普及化
- 低代码/无代码 AI 平台兴起
- AI 工具集成到日常办公软件
- 个人 AI 助手成为主流

### 3. 边缘 AI 的崛起
- 设备端 AI 处理能力增强
- 隐私保护得到重视
- 实时响应成为可能

### 4. AI 安全与伦理
- 监管框架逐步完善
- AI 对齐研究取得进展
- 可解释性成为关注重点

## 行业影响

各行各业都在积极拥抱 AI 技术，从制造业到服务业，AI 正在重塑商业模式和工作方式。
`,
    "https://openai.com/blog/gpt-4-turbo": `
# OpenAI 发布新版 GPT-4 Turbo 模型

发布日期：2024年12月15日

OpenAI 今日宣布推出 GPT-4 Turbo 的最新版本，这是迄今为止最强大的语言模型。

## 主要更新

1. **推理能力提升**：新模型在复杂推理任务上的表现提升了 30%
2. **响应速度更快**：延迟降低 50%，用户体验大幅改善
3. **上下文窗口扩展**：支持高达 128K tokens 的上下文
4. **多模态能力**：原生支持图像、音频和视频理解

## 定价调整

- API 调用价格降低 25%
- 新增按需付费选项
- 企业客户享受批量折扣

## 开发者工具

新版本同时推出了改进的开发者工具：
- 更好的调试功能
- 实时性能监控
- 简化的部署流程
`,
    "https://blog.google/technology/ai/gemini-2": `
# 谷歌 Gemini 2.0 正式发布

发布日期：2024年12月14日

谷歌今天发布了 Gemini 2.0，这是其迄今为止最强大的多模态 AI 模型。

## 核心特性

- **超长上下文**：支持高达 200K tokens
- **原生多模态**：统一处理文本、图像、音频、视频
- **实时推理**：毫秒级响应时间
- **多语言支持**：覆盖 100+ 种语言

## 应用场景

1. 智能搜索增强
2. 创意内容生成
3. 代码辅助开发
4. 科学研究加速

## 可用性

- 通过 Google Cloud 提供 API 访问
- 集成到 Google Workspace 全套产品
- 开源模型变体即将发布
`,
    "https://docs.anthropic.com/claude/docs": `
# Claude API 最佳实践指南

## 快速开始

### 1. 获取 API 密钥
首先在 Anthropic 控制台创建账户并获取 API 密钥。

### 2. 安装 SDK
\`\`\`bash
npm install @anthropic-ai/sdk
\`\`\`

### 3. 基础使用示例
\`\`\`javascript
import Anthropic from '@anthropic-ai/sdk';

const anthropic = new Anthropic({
  apiKey: process.env.CLAUDE_API_KEY,
});

const response = await anthropic.messages.create({
  model: 'claude-3-opus-20240229',
  max_tokens: 1000,
  messages: [{
    role: 'user',
    content: 'Hello, Claude!'
  }]
});
\`\`\`

## 最佳实践

1. **提示工程**：清晰、具体的提示能获得更好的响应
2. **上下文管理**：合理使用对话历史，避免超出限制
3. **错误处理**：实现重试机制和优雅降级
4. **速率限制**：遵守 API 调用频率限制

## 高级功能

- 流式响应
- 函数调用
- 视觉理解
- 长文本处理
`,
    "https://bright.cn/ai/mcp-server": `
# Bright Data MCP Server - 为 AI 提供网页数据访问

## 概述

Bright Data MCP Server 是一个强大的工具，让 AI 应用能够轻松访问网页数据。

## 核心优势

### 免费使用
- 每月 5,000 次免费请求
- 前 3 个月完全免费
- 无需信用卡即可开始

### 即插即用
- 支持 Claude、Cursor、LangChain 等主流工具
- 简单的 npm 安装
- 5 分钟内完成集成

### 强大功能
- 自动处理 JavaScript 渲染
- 绕过反爬虫机制
- 全球代理网络
- 实时数据访问

## 快速开始

\`\`\`bash
# 安装
npm install @brightdata/mcp

# 配置
export API_TOKEN=your_token

# 运行
npx @brightdata/mcp
\`\`\`

## 使用示例

### 搜索网页
\`\`\`javascript
const results = await mcp.search("人工智能最新进展");
\`\`\`

### 抓取内容
\`\`\`javascript
const content = await mcp.fetch("https://example.com");
\`\`\`

## 立即开始

访问 https://bright.cn/ai/mcp-server 获取您的免费 API Token！
`
  };

  // 延迟模拟网络请求
  await new Promise(resolve => setTimeout(resolve, 500));

  // 返回对应内容或默认内容
  return mockContent[url] || `
# ${new URL(url).hostname}

这是 ${url} 的页面内容。

## 概述

该页面包含了关于主题的详细信息。在实际应用中，这里会显示从网页抓取的真实内容。

## 主要内容

- **重点一**：相关的重要信息和数据
- **重点二**：深入的分析和见解
- **重点三**：实用的建议和指导

## 相关资源

- 更多详细信息请访问官方网站
- 查看相关文档和教程
- 加入社区讨论

## 最后更新

访问时间：${new Date().toLocaleString('zh-CN')}

---

*注：这是模拟数据，用于演示系统功能。实际使用时将通过 Bright Data MCP 获取真实网页内容。*
`;
}