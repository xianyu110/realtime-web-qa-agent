import "dotenv/config";
import { ChatOpenAI } from "@langchain/openai";
import { z } from "zod";
import { MCPConnection, BrightDataHTTPClient } from "./mcpClient.js";
import { createSearchTool, createFetchTool } from "./tools.js";

// Config
const openaiApiKey = process.env.OPENAI_API_KEY;
const openaiBaseUrl = process.env.OPENAI_BASE_URL;
const openaiModel = process.env.OPENAI_MODEL || "gpt-4o-mini";

const mcpCommand = process.env.MCP_COMMAND;
const mcpArgs = process.env.MCP_ARGS?.split(/\s+/).filter(Boolean);
const mcpSearchTool = process.env.MCP_SEARCH_TOOL || "web.search";
const mcpFetchTool = process.env.MCP_FETCH_TOOL || "web.fetch";

const brightApiBase = process.env.BRIGHTDATA_API_BASE || "https://api.brightdata.com/mcp/v1";
const brightApiToken = process.env.BRIGHTDATA_API_TOKEN || process.env.API_TOKEN || "";

// Basic validation
if (!openaiApiKey) {
  console.warn("[warn] OPENAI_API_KEY not set. The agent will not run correctly.");
}

async function main() {
  const question = process.argv.slice(2).join(" ").trim();
  if (!question) {
    console.error("Usage: npm run dev -- \"<your question>\"");
    process.exit(1);
  }

  // Init LLM (optional). If missing, run a fallback non-LLM path.
  const llm = openaiApiKey
    ? new ChatOpenAI({
        apiKey: openaiApiKey,
        model: openaiModel,
        configuration: openaiBaseUrl ? { baseURL: openaiBaseUrl } : undefined,
        temperature: 0.2,
      })
    : undefined;

  // Configure MCP connection (best effort)
  const mcp = new MCPConnection({
    command: mcpCommand,
    args: mcpArgs,
    env: { BRIGHTDATA_API_TOKEN: brightApiToken, API_TOKEN: brightApiToken },
    searchToolName: mcpSearchTool,
    fetchToolName: mcpFetchTool,
  });
  const mcpOk = await mcp.connect();

  // Fallback Bright Data HTTP client
  const bright = brightApiToken
    ? new BrightDataHTTPClient({ baseUrl: brightApiBase, apiToken: brightApiToken })
    : undefined;

  const searchTool = createSearchTool({ mcp: mcpOk ? mcp : undefined, mcpToolName: mcpSearchTool, bright });
  const fetchTool = createFetchTool({ mcp: mcpOk ? mcp : undefined, mcpToolName: mcpFetchTool, bright });

  // 1) Expand query to search terms
  let queries: string[] = [];
  if (llm) {
    const searchPrompt = `You are a web research planner. Given the user question, produce 2-3 focused search queries in Chinese.\nUser question: "${question}"\nReturn JSON: { queries: string[] }`;
    const searchPlan = await llm
      .withStructuredOutput(z.object({ queries: z.array(z.string()).min(1).max(3) }))
      .invoke(searchPrompt);
    queries = searchPlan.queries;
  } else {
    queries = [question];
  }

  // 2) Run search for each query
  const results: { title: string; url: string; snippet?: string }[] = [];
  for (const q of queries) {
    const raw = await searchTool.invoke(q);
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) results.push(...parsed);
    } catch {
      // ignore parsing errors
    }
  }

  // 3) Ask LLM to pick top URLs
  let shortlist: { urls: string[] };
  if (llm) {
    const shortlistPrompt = `From the following search results, pick the 3 most relevant URLs to answer the user question. Return JSON { urls: string[] }.\nQuestion: ${question}\nResults: ${JSON.stringify(results).slice(0, 6000)}`;
    shortlist = await llm
      .withStructuredOutput(z.object({ urls: z.array(z.string()).min(1).max(3) }))
      .invoke(shortlistPrompt);
  } else {
    const urls = results.slice(0, 2).map((r) => r.url);
    shortlist = { urls };
  }

  // 4) Fetch pages
  const pages: { url: string; text: string }[] = [];
  for (const url of shortlist.urls) {
    try {
      const text = await fetchTool.invoke(url);
      pages.push({ url, text: String(text) });
    } catch (e: any) {
      // continue
    }
  }

  // 5) Synthesize answer
  if (llm) {
    const finalPrompt = `基于以下最新网页内容，回答用户问题。请：
- 优先引用近期来源并在答案末尾列出参考链接
- 用中文简洁作答，结构化要点

用户问题：${question}

网页内容（至多 3 篇）：
${pages
  .map((p, i) => `【${i + 1}】URL: ${p.url}\n${p.text.slice(0, 3000)}`)
  .join("\n\n")}
`;
    const answer = await llm.invoke(finalPrompt);
    console.log("\n=== 答案 ===\n");
    console.log(answer.content);
    if (pages.length) {
      console.log("\n参考链接:");
      for (const p of pages) console.log("-", p.url);
    }
  } else {
    console.log("\n=== Fallback（无 LLM）：抓取结果预览 ===\n");
    for (const p of pages) {
      console.log(`URL: ${p.url}`);
      console.log(p.text.slice(0, 500));
      console.log("\n---\n");
    }
  }

  await mcp.dispose();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
