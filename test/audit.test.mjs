import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import { auditHtml, maxHtmlBytes, readSignals, reportSignals } from "../src/audit.mjs";

const before = await readFile(new URL("../examples/before.html", import.meta.url), "utf8");
const after = await readFile(new URL("../examples/after.html", import.meta.url), "utf8");

test("before and after produce one and seven passing checks", () => {
  assert.equal(auditHtml(before).checks.filter(({ status }) => status === "pass").length, 1);
  assert.deepEqual(auditHtml(before).priorities, ["viewport", "canonical", "h1"]);
  assert.equal(auditHtml(after).checks.filter(({ status }) => status === "pass").length, 7);
  assert.deepEqual(auditHtml(after).priorities, []);
});

test("handles absence, inert templates, decorative images, duplicates and invalid canonical", () => {
  assert.equal(readSignals("<h1>Hi</h1><template><img src=x></template>").image_alt, null);
  assert.equal(readSignals("<img src=x alt=''>").image_alt, true);
  assert.equal(readSignals("<img src=x>").image_alt, false);
  assert.equal(readSignals("<h1> </h1>").h1, false);
  assert.equal(readSignals("<title>A</title><title>B</title>").title, false);
  assert.equal(readSignals('<link rel=canonical href="javascript:void(0)">').canonical, false);
  assert.equal(readSignals("<html lang=it-IT><head><meta name=VIEWPORT content='initial-scale=1, WIDTH = device-width'></head>").viewport, true);
  assert.equal(reportSignals(readSignals("<h1>Hi</h1>"), "it").checks.find(({ id }) => id === "image_alt").status, "not_applicable");
});

test("rejects empty or oversized input", () => {
  assert.throws(() => auditHtml(" "), /empty_html/);
  assert.throws(() => auditHtml("è".repeat(maxHtmlBytes / 2 + 1)), /html_too_large/);
  assert.throws(() => auditHtml(after, "fr"), /invalid_locale/);
});

test("MCP discovers the tool and returns the same report as the core", async () => {
  const client = new Client({ name: "website-check-up-test", version: "1.0.0" });
  const transport = new StdioClientTransport({ command: process.execPath, args: ["bin/mcp.mjs"] });
  await client.connect(transport);
  try {
    assert.equal((await client.listTools()).tools[0].name, "audit_html");
    const result = await client.callTool({ name: "audit_html", arguments: { html: before, locale: "it" } });
    assert.deepEqual(result.structuredContent, auditHtml(before, "it"));
    const rejected = await client.callTool({ name: "audit_html", arguments: { html: " " } });
    assert.equal(rejected.isError, true);
  } finally {
    await client.close();
  }
});
