#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";
import { auditHtml, maxHtmlBytes } from "../src/audit.mjs";
import manifest from "../package.json" with { type: "json" };

const server = new McpServer({ name: manifest.name, version: manifest.version });
server.registerTool(
  "audit_html",
  {
    description: "Check seven basic signals in provided static HTML. Returns findings and suggested corrections.",
    inputSchema: { html: z.string().min(1).max(maxHtmlBytes), locale: z.enum(["en", "it"]).optional() },
    annotations: { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false }
  },
  ({ html, locale }) => {
    try {
      const report = auditHtml(html, locale);
      return { structuredContent: report, content: [{ type: "text", text: JSON.stringify(report) }] };
    } catch (error) {
      return { isError: true, content: [{ type: "text", text: error.message }] };
    }
  }
);
await server.connect(new StdioServerTransport());
