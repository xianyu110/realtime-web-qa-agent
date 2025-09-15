import "dotenv/config";
import { ChatOpenAI } from "@langchain/openai";
import { z } from "zod";
import { MCPConnection, BrightDataHTTPClient } from "./mcpClient.js";
import { HostedMCPClient } from "./hostedMcpClient.js";
import { createSearchTool, createFetchTool } from "./tools.js";

export interface QAResult {
  answer: string;
  sources: string[];
  usedMcp: boolean;
}

export async function runQA(question: string): Promise<QAResult> {
  const openaiApiKey = process.env.OPENAI_API_KEY;
  const openaiBaseUrl = process.env.OPENAI_BASE_URL;
  const openaiModel = process.env.OPENAI_MODEL || "gpt-4o-mini";

  const mcpCommand = process.env.MCP_COMMAND;
  const mcpArgs = process.env.MCP_ARGS?.split(/\s+/).filter(Boolean);
  const mcpSearchTool = process.env.MCP_SEARCH_TOOL || "web.search";
  const mcpFetchTool = process.env.MCP_FETCH_TOOL || "web.fetch";

  const brightApiBase = process.env.BRIGHTDATA_API_BASE || "https://api.brightdata.com/mcp/v1";
  const brightApiToken = process.env.BRIGHTDATA_API_TOKEN || process.env.API_TOKEN || "";

  const llm = openaiApiKey
    ? new ChatOpenAI({
        apiKey: openaiApiKey,
        model: openaiModel,
        configuration: openaiBaseUrl ? { baseURL: openaiBaseUrl } : undefined,
        temperature: 0.2,
      })
    : undefined;

  // Try Hosted MCP first
  let hostedMcp: HostedMCPClient | undefined;
  let hostedMcpOk = false;
  const useHostedMcp = process.env.USE_HOSTED_MCP === 'true' || !mcpCommand;
  
  if (useHostedMcp && brightApiToken) {
    console.log("[Pipeline] Trying Hosted MCP connection...");
    hostedMcp = new HostedMCPClient({ apiToken: brightApiToken });
    hostedMcpOk = await hostedMcp.connect();
  }

  // Fallback to local MCP if hosted fails
  let mcp: MCPConnection | undefined;
  let mcpOk = false;
  
  if (!hostedMcpOk && mcpCommand) {
    mcp = new MCPConnection({
      command: mcpCommand,
      args: mcpArgs,
      env: { 
        BRIGHTDATA_API_TOKEN: brightApiToken, 
        API_TOKEN: brightApiToken,
        WEB_UNLOCKER_ZONE: process.env.WEB_UNLOCKER_ZONE || "china",
        BROWSER_ZONE: process.env.BROWSER_ZONE || "china"
      },
      searchToolName: mcpSearchTool,
      fetchToolName: mcpFetchTool,
    });
    mcpOk = await mcp.connect();
  }

  // 如果 token 是示例值，则不使用 Bright Data
  const isValidToken = brightApiToken && 
    brightApiToken !== "1bdad8db0943e033b62c4b22e7cd577dead4df8812b0c28afa3f085e830127f9" &&
    brightApiToken.length > 10;
    
  const bright = isValidToken
    ? new BrightDataHTTPClient({ baseUrl: brightApiBase, apiToken: brightApiToken })
    : undefined;
    
  if (!hostedMcpOk && !mcpOk && !bright) {
    console.log("[Pipeline] No MCP or Bright Data available, will use mock data");
  }

  const searchTool = createSearchTool({ 
    hostedMcp: hostedMcpOk ? hostedMcp : undefined,
    mcp: mcpOk ? mcp : undefined, 
    mcpToolName: mcpSearchTool, 
    bright 
  });
  
  const fetchTool = createFetchTool({ 
    hostedMcp: hostedMcpOk ? hostedMcp : undefined,
    mcp: mcpOk ? mcp : undefined, 
    mcpToolName: mcpFetchTool, 
    bright 
  });

  // 1) plan queries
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

  // 2) search
  const results: { title: string; url: string; snippet?: string }[] = [];
  for (const q of queries) {
    try {
      const raw = await searchTool.invoke(q);
      const parsed = JSON.parse(String(raw));
      if (Array.isArray(parsed)) results.push(...parsed);
    } catch {}
  }

  // 3) shortlist
  let shortlist: { urls: string[] };
  if (llm) {
    const shortlistPrompt = `From the following search results, pick the 3 most relevant URLs to answer the user question. Return JSON { urls: string[] }.\nQuestion: ${question}\nResults: ${JSON.stringify(results).slice(0, 6000)}`;
    shortlist = await llm
      .withStructuredOutput(z.object({ urls: z.array(z.string()).min(1).max(3) }))
      .invoke(shortlistPrompt);
  } else {
    shortlist = { urls: results.slice(0, 2).map((r) => r.url) };
  }

  // 4) fetch pages
  const pages: { url: string; text: string }[] = [];
  for (const url of shortlist.urls) {
    try {
      const text = await fetchTool.invoke(url);
      pages.push({ url, text: String(text) });
    } catch {}
  }

  // 5) synthesize
  let answer = "";
  if (llm) {
    const finalPrompt = `基于以下最新网页内容，回答用户问题。请：\n- 优先引用近期来源并在答案末尾列出参考链接\n- 用中文简洁作答，结构化要点\n\n用户问题：${question}\n\n网页内容（至多 3 篇）：\n${pages
      .map((p, i) => `【${i + 1}】URL: ${p.url}\n${p.text.slice(0, 3000)}`)
      .join("\n\n")}\n`;
    const msg = await llm.invoke(finalPrompt);
    answer = String(msg.content ?? "");
  } else {
    answer = pages
      .map((p, i) => `【${i + 1}】${p.url}\n${p.text.slice(0, 400)}`)
      .join("\n\n");
  }

  const sources = pages.map((p) => p.url);
  
  // Cleanup
  if (hostedMcp) await hostedMcp.dispose();
  if (mcp) await mcp.dispose();
  
  return { answer, sources, usedMcp: hostedMcpOk || mcpOk };
}

