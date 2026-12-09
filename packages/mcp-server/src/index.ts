#!/usr/bin/env node
/**
 * FormRelay Model Context Protocol (MCP) Server (stdio JSON-RPC 2.0).
 *
 * Lets AI coding agents (Cursor, Claude Code, Gemini CLI, Windsurf) create forms,
 * inspect submissions, run synthetic health checks, and verify compliance proofs
 * directly against any FormRelay deployment using Bearer API key auth.
 *
 * Environment variables:
 *   FORMRELAY_URL      Base URL of your FormRelay Worker (e.g. https://forms.yourdomain.com)
 *   FORMRELAY_API_KEY  Scoped Bearer API key created in FormRelay Admin -> API Keys
 */

import * as readline from "node:readline";

const BASE_URL = (process.env.FORMRELAY_URL || "http://localhost:8787").replace(/\/+$/, "");
const API_KEY = process.env.FORMRELAY_API_KEY || "";

type JsonRpcRequest = {
  jsonrpc: "2.0";
  id?: string | number | null;
  method: string;
  params?: Record<string, unknown>;
};

const TOOLS = [
  {
    name: "list_forms",
    description: "List all active forms in the authenticated FormRelay workspace.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    name: "create_form",
    description: "Create a new FormRelay form endpoint with optional notification email and redirect URL.",
    inputSchema: {
      type: "object",
      properties: {
        name: { type: "string", description: "Display name of the form" },
        notify_email: { type: "string", description: "Recipient email for submission alerts" },
        redirect_url: { type: "string", description: "Optional post-submit redirect URL" },
      },
      required: ["name"],
    },
  },
  {
    name: "list_submissions",
    description: "List recent submissions for a specific form ID.",
    inputSchema: {
      type: "object",
      properties: {
        form_id: { type: "string", description: "FormRelay form ID" },
        limit: { type: "number", description: "Max rows to return (default 25)" },
      },
      required: ["form_id"],
    },
  },
  {
    name: "run_synthetic_check",
    description: "Trigger an immediate synthetic uptime probe against a form's active webhooks.",
    inputSchema: {
      type: "object",
      properties: {
        form_id: { type: "string", description: "FormRelay form ID" },
      },
      required: ["form_id"],
    },
  },
  {
    name: "export_compliance_proof",
    description: "Fetch the tamper-evident hash chain verification proof and recent synthetic checks for a form.",
    inputSchema: {
      type: "object",
      properties: {
        form_id: { type: "string", description: "FormRelay form ID" },
      },
      required: ["form_id"],
    },
  },
  {
    name: "get_billing_plans",
    description: "Return FormRelay's active SaaS plan catalog and limits.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
];

async function apiRequest(path: string, init: RequestInit = {}): Promise<unknown> {
  const headers: Record<string, string> = {
    Accept: "application/json",
    ...(init.body ? { "content-type": "application/json" } : {}),
    ...(API_KEY ? { Authorization: `Bearer ${API_KEY}` } : {}),
  };
  const res = await fetch(`${BASE_URL}${path}`, { ...init, headers });
  const text = await res.text();
  let parsed: unknown = text;
  try {
    parsed = JSON.parse(text);
  } catch {
    // keep raw text
  }
  if (!res.ok) {
    throw new Error(`FormRelay API HTTP ${res.status}: ${typeof parsed === "string" ? parsed : JSON.stringify(parsed)}`);
  }
  return parsed;
}

async function callTool(name: string, args: Record<string, unknown>): Promise<unknown> {
  switch (name) {
    case "list_forms":
      return apiRequest("/api/v1/forms");
    case "create_form":
      return apiRequest("/api/v1/forms", { method: "POST", body: JSON.stringify(args) });
    case "list_submissions": {
      const formId = encodeURIComponent(String(args.form_id || ""));
      const limit = Number(args.limit ?? 25);
      return apiRequest(`/api/v1/forms/${formId}/submissions?limit=${limit}`);
    }
    case "run_synthetic_check": {
      const formId = encodeURIComponent(String(args.form_id || ""));
      return apiRequest(`/api/v1/compliance/forms/${formId}/synthetic-check`, { method: "POST" });
    }
    case "export_compliance_proof": {
      const formId = encodeURIComponent(String(args.form_id || ""));
      return apiRequest(`/api/v1/compliance/forms/${formId}/proof`);
    }
    case "get_billing_plans":
      return apiRequest("/billing/plans");
    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}

function send(msg: Record<string, unknown>): void {
  process.stdout.write(JSON.stringify(msg) + "\n");
}

async function handleMessage(req: JsonRpcRequest): Promise<void> {
  if (req.method === "notifications/initialized") return;
  try {
    if (req.method === "initialize") {
      send({
        jsonrpc: "2.0",
        id: req.id ?? null,
        result: {
          protocolVersion: "2024-11-05",
          capabilities: { tools: {} },
          serverInfo: { name: "formrelay-mcp", version: "1.0.0" },
        },
      });
      return;
    }
    if (req.method === "tools/list") {
      send({ jsonrpc: "2.0", id: req.id ?? null, result: { tools: TOOLS } });
      return;
    }
    if (req.method === "tools/call") {
      const name = String(req.params?.name ?? "");
      const args = (req.params?.arguments ?? {}) as Record<string, unknown>;
      const data = await callTool(name, args);
      send({
        jsonrpc: "2.0",
        id: req.id ?? null,
        result: { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] },
      });
      return;
    }
    send({
      jsonrpc: "2.0",
      id: req.id ?? null,
      error: { code: -32601, message: `Method not found: ${req.method}` },
    });
  } catch (err) {
    send({
      jsonrpc: "2.0",
      id: req.id ?? null,
      error: { code: -32000, message: err instanceof Error ? err.message : String(err) },
    });
  }
}

const rl = readline.createInterface({ input: process.stdin, terminal: false });
rl.on("line", (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;
  try {
    const req = JSON.parse(trimmed) as JsonRpcRequest;
    void handleMessage(req);
  } catch {
    send({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } });
  }
});
