import "dotenv/config";
import { MCPConnection } from "./mcpClient.js";

async function main() {
  const mcpCommand = process.env.MCP_COMMAND || "npx";
  const mcpArgs = (process.env.MCP_ARGS || "@brightdata/mcp").split(/\s+/).filter(Boolean);
  const token = process.env.API_TOKEN || process.env.BRIGHTDATA_API_TOKEN;
  if (!token) {
    console.error("Missing API token. Set API_TOKEN or BRIGHTDATA_API_TOKEN in .env");
    process.exit(1);
  }
  const conn = new MCPConnection({
    command: mcpCommand,
    args: mcpArgs,
    env: { API_TOKEN: token, BRIGHTDATA_API_TOKEN: token },
  });
  const ok = await conn.connect();
  if (!ok) {
    console.error("Failed to start/connect MCP server");
    process.exit(1);
  }
  const tools = await conn.listTools();
  console.log("Tools:", tools.map((t: any) => t.name));

  const searchTool = process.env.MCP_SEARCH_TOOL || "web.search";
  try {
    const out = await conn.callTool(searchTool, { query: "AI 安全 新闻" });
    console.log("\nSearch output (truncated):\n", String(out).slice(0, 1000));
  } catch (e: any) {
    console.error("Search tool call failed:", e?.message || e);
  }
  await conn.dispose();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

