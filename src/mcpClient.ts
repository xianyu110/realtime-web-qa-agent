import { spawn, ChildProcessWithoutNullStreams } from "node:child_process";
import axios, { AxiosInstance } from "axios";
// MCP SDK client (stdio)
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
import { Client } from "@modelcontextprotocol/sdk/client";
// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-ignore
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio";

export type MCPToolCallArgs = Record<string, any>;

export interface MCPConfig {
  command?: string;
  args?: string[];
  env?: Record<string, string | undefined>;
  searchToolName?: string; // e.g., 'web.search'
  fetchToolName?: string; // e.g., 'web.fetch'
}

export interface BrightDataHTTPConfig {
  baseUrl: string; // default https://api.brightdata.com/mcp/v1
  apiToken: string;
}

export interface SearchResultItem {
  title: string;
  url: string;
  snippet?: string;
}

export class MCPConnection {
  private client?: any; // avoid strict type dependence on SDK
  private transport?: any;
  private child?: ChildProcessWithoutNullStreams;
  constructor(private cfg: MCPConfig) {}

  async connect(): Promise<boolean> {
    if (!this.cfg.command) return false;
    try {
      this.transport = new StdioClientTransport({
        command: this.cfg.command,
        args: this.cfg.args ?? [],
        env: { ...process.env, ...(this.cfg.env ?? {}) },
      });
      this.client = new Client({ name: "realtime-web-qa-agent", version: "0.1.0" }, { 
        capabilities: {} 
      });
      await this.client.connect(this.transport);
      return true;
    } catch (e) {
      // eslint-disable-next-line no-console
      console.error("[MCP] connect error:", (e as any)?.message || e);
      return false;
    }
  }

  async dispose(): Promise<void> {
    try {
      await this.transport?.close?.();
    } catch {}
    if (this.child && !this.child.killed) this.child.kill();
  }

  async listTools(): Promise<any[]> {
    if (!this.client) throw new Error("MCP client not connected");
    const res = await this.client.listTools();
    const tools = res?.tools ?? res; // defensive
    return Array.isArray(tools) ? tools : [];
  }

  async callTool(toolName: string, args: MCPToolCallArgs): Promise<any> {
    if (!this.client) throw new Error("MCP client not connected");
    const result = await this.client.callTool({ name: toolName, arguments: args });
    // Try to normalize output into text/json
    // Common shapes: { content: [{ type: 'text', text: '...' }], isError?: boolean }
    const content = result?.content ?? result;
    if (Array.isArray(content)) {
      const textParts: string[] = [];
      for (const c of content) {
        if (typeof c === "string") textParts.push(c);
        else if (c?.type === "text" && c?.text) textParts.push(String(c.text));
        else if (c?.type === "json" && c?.data) textParts.push(JSON.stringify(c.data));
      }
      return textParts.join("\n");
    }
    if (typeof content === "string") return content;
    return JSON.stringify(result);
  }
}

export class BrightDataHTTPClient {
  private http: AxiosInstance;
  constructor(private cfg: BrightDataHTTPConfig) {
    this.http = axios.create({
      baseURL: cfg.baseUrl.replace(/\/$/, ""),
      headers: {
        Authorization: `Bearer ${cfg.apiToken}`,
        "Content-Type": "application/json",
      },
      timeout: 30000,
    });
  }

  async extract(payload: Record<string, any>): Promise<any> {
    const { data } = await this.http.post("/extract", payload);
    return data;
  }

  async search(query: string, num = 5): Promise<SearchResultItem[]> {
    const url = `https://www.google.com/search?q=${encodeURIComponent(
      query
    )}&num=${num}`;
    const res = await this.extract({
      url,
      browser: true,
      unlocker: true,
      pro: 1,
      wait_for: { selector: "div#search", timeout: 12000 },
      extract: {
        results: {
          selector: "div.g",
          multiple: true,
          fields: {
            title: "h3",
            url: { selector: "a", attribute: "href" },
            snippet: "div.VwiC3b",
          },
        },
      },
    });
    const items =
      res?.data?.extract?.results?.map((r: any) => ({
        title: (r?.title ?? "").trim(),
        url: r?.url ?? "",
        snippet: (r?.snippet ?? "").trim(),
      })) ?? [];
    return items.filter((r: SearchResultItem) => r.url);
  }

  async fetchText(targetUrl: string): Promise<string> {
    const res = await this.extract({
      url: targetUrl,
      browser: true,
      unlocker: true,
      pro: 1,
      wait_for: { selector: "body", timeout: 12000 },
      extract: {
        text: {
          selector: "body",
          multiple: false,
          attr: null,
        },
      },
    });
    const text = res?.data?.extract?.text ?? "";
    return typeof text === "string" ? text : JSON.stringify(text);
  }
}
