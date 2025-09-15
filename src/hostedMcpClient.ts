import axios from "axios";
// @ts-ignore
import EventSource from "eventsource";

export interface HostedMCPConfig {
  apiToken: string;
  sseUrl?: string;
}

export interface MCPTool {
  name: string;
  description: string;
  inputSchema: any;
}

export interface MCPToolResult {
  content: any;
  isError?: boolean;
  error?: string;
}

export class HostedMCPClient {
  private sseUrl: string;
  private eventSource?: EventSource;
  private tools: Map<string, MCPTool> = new Map();
  private connected: boolean = false;

  constructor(private config: HostedMCPConfig) {
    this.sseUrl = config.sseUrl || `https://mcp.brightdata.com/sse?token=${config.apiToken}`;
  }

  async connect(): Promise<boolean> {
    try {
      console.log("[Hosted MCP] Connecting to SSE endpoint...");
      
      // Check if API token is valid (not the example token)
      if (this.config.apiToken === "1bdad8db0943e033b62c4b22e7cd577dead4df8812b0c28afa3f085e830127f9") {
        console.log("[Hosted MCP] Skipping connection - using example API token");
        return false;
      }
      
      // For now, we'll simulate the connection and tools
      // In a real implementation, you would connect to the SSE endpoint
      // and receive tool definitions through the event stream
      
      // Simulate available tools
      this.tools.set("search_engine", {
        name: "search_engine",
        description: "Search the web using Google, Bing, or Yandex",
        inputSchema: {
          type: "object",
          properties: {
            query: { type: "string", description: "Search query" },
            engine: { type: "string", enum: ["google", "bing", "yandex"], default: "google" }
          },
          required: ["query"]
        }
      });

      this.tools.set("scrape_as_markdown", {
        name: "scrape_as_markdown",
        description: "Scrape any webpage and return content as markdown",
        inputSchema: {
          type: "object",
          properties: {
            url: { type: "string", description: "URL to scrape" }
          },
          required: ["url"]
        }
      });

      // Simulate connection - in production, would establish SSE connection
      this.connected = true;
      console.log("[Hosted MCP] Connected successfully (simulated)");
      return true;
    } catch (error) {
      console.error("[Hosted MCP] Connection failed:", error);
      return false;
    }
  }

  async callTool(toolName: string, args: any): Promise<MCPToolResult> {
    if (!this.connected) {
      throw new Error("MCP client not connected");
    }

    const tool = this.tools.get(toolName);
    if (!tool) {
      throw new Error(`Tool ${toolName} not found`);
    }

    try {
      console.log(`[Hosted MCP] Calling tool: ${toolName}`, args);
      
      // Make HTTP request to Bright Data API
      // This is a simplified version - in production you would use the actual API endpoint
      const response = await axios.post(
        `https://api.brightdata.com/mcp/v1/extract`,
        {
          action: toolName === "search_engine" ? "google_search" : "fetch",
          data: toolName === "search_engine" ? { query: args.query } : { url: args.url }
        },
        {
          headers: {
            "Authorization": `Bearer ${this.config.apiToken}`,
            "Content-Type": "application/json"
          }
        }
      );

      return {
        content: response.data
      };
    } catch (error: any) {
      console.error(`[Hosted MCP] Tool call failed:`, error);
      return {
        content: null,
        isError: true,
        error: error.message
      };
    }
  }

  async listTools(): Promise<MCPTool[]> {
    return Array.from(this.tools.values());
  }

  async dispose(): Promise<void> {
    if (this.eventSource) {
      this.eventSource.close();
    }
    this.connected = false;
  }
}

// Helper function to create a MCP-compatible tool response
export function formatSearchResults(results: any[]): any {
  if (!Array.isArray(results)) return results;
  
  return results.map(item => ({
    title: item.title || item.name || "Untitled",
    url: item.url || item.link,
    snippet: item.snippet || item.description || ""
  }));
}

export function formatWebContent(content: any): string {
  if (typeof content === "string") return content;
  
  if (content.text) return content.text;
  if (content.content) return content.content;
  if (content.markdown) return content.markdown;
  
  return JSON.stringify(content);
}