import { DynamicTool } from "@langchain/core/tools";
import { MCPConnection, BrightDataHTTPClient } from "./mcpClient.js";
import { HostedMCPClient, formatSearchResults, formatWebContent } from "./hostedMcpClient.js";
import { mockSearch, mockFetch } from "./mockSearch.js";

export function createSearchTool(opts: {
  mcp?: MCPConnection;
  hostedMcp?: HostedMCPClient;
  mcpToolName?: string;
  bright?: BrightDataHTTPClient;
}) {
  return new DynamicTool({
    name: "web_search",
    description:
      "Search the web for recent information. Returns a list of {title, url, snippet}.",
    async func(query: string) {
      // Try Hosted MCP first
      if (opts.hostedMcp) {
        try {
          const result = await opts.hostedMcp.callTool("search_engine", { query, engine: "google" });
          if (result.content) {
            const formatted = formatSearchResults(result.content);
            return JSON.stringify(formatted, null, 2);
          }
        } catch (e: any) {
          console.log("[Search] Hosted MCP failed:", e.message);
        }
      }
      
      // Try local MCP
      if (opts.mcp && opts.mcpToolName) {
        try {
          const result = await opts.mcp.callTool(opts.mcpToolName, { query });
          return JSON.stringify(result);
        } catch (e: any) {
          // fall through to brightdata
        }
      }
      
      // Try Bright Data HTTP
      if (opts.bright) {
        const items = await opts.bright.search(query, 5);
        return JSON.stringify(items, null, 2);
      }
      
      // Fallback to mock data
      console.log("[Mock] Using mock search for:", query);
      const mockResults = await mockSearch(query);
      return JSON.stringify(mockResults, null, 2);
    },
  });
}

export function createFetchTool(opts: {
  mcp?: MCPConnection;
  hostedMcp?: HostedMCPClient;
  mcpToolName?: string;
  bright?: BrightDataHTTPClient;
}) {
  return new DynamicTool({
    name: "web_fetch",
    description:
      "Fetch a web page and return visible text. Input must be a full URL.",
    async func(inputUrl: string) {
      const url = inputUrl.trim();
      if (!/^https?:\/\//i.test(url)) {
        throw new Error("Input must be an absolute http(s) URL");
      }
      
      // Try Hosted MCP first
      if (opts.hostedMcp) {
        try {
          const result = await opts.hostedMcp.callTool("scrape_as_markdown", { url });
          if (result.content) {
            const formatted = formatWebContent(result.content);
            return formatted.slice(0, 20000);
          }
        } catch (e: any) {
          console.log("[Fetch] Hosted MCP failed:", e.message);
        }
      }
      
      // Try local MCP
      if (opts.mcp && opts.mcpToolName) {
        try {
          const result = await opts.mcp.callTool(opts.mcpToolName, { url });
          return typeof result === "string" ? result : JSON.stringify(result);
        } catch (e: any) {
          // fall back
        }
      }
      
      // Try Bright Data HTTP
      if (opts.bright) {
        const text = await opts.bright.fetchText(url);
        return text.slice(0, 20000);
      }
      
      // Fallback to mock data
      console.log("[Mock] Using mock fetch for:", url);
      const mockContent = await mockFetch(url);
      return mockContent.slice(0, 20000);
    },
  });
}

