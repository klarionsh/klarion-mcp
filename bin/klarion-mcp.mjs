#!/usr/bin/env node
/**
 * Official Klarion Guard MCP stdio <-> Streamable HTTP JSON-RPC 2.0 bridge.
 * Forwards MCP tool calls from stdio clients (Claude Code, Cursor, Codex, Antigravity)
 * directly to https://klarion.sh/mcp (or a self-hosted Klarion endpoint).
 */

import readline from 'node:readline';

const DEFAULT_ENDPOINT = 'https://klarion.sh';
const TIMEOUT_MS = Number(process.env.KLARION_MCP_TIMEOUT_MS || 15_000);
const MAX_RESPONSE_BYTES = 2 * 1024 * 1024; // 2 MiB

function resolveMcpUrl(rawEndpoint) {
  const base = (rawEndpoint || DEFAULT_ENDPOINT).trim().replace(/\/+$/, '');
  let parsed;
  try {
    parsed = new URL(base);
  } catch {
    throw new Error('klarion-mcp: invalid KLARION_ENDPOINT URL');
  }
  if (parsed.username || parsed.password || !parsed.host) {
    throw new Error('klarion-mcp: invalid KLARION_ENDPOINT URL');
  }
  const host = parsed.hostname.replace(/^\[|\]$/g, '').toLowerCase();
  const isLoopback = host === 'localhost' || host === '127.0.0.1' || host === '::1';
  if (parsed.protocol !== 'https:' && !(parsed.protocol === 'http:' && isLoopback)) {
    throw new Error('klarion-mcp: KLARION_ENDPOINT must use https:// (or http:// on loopback)');
  }
  parsed.pathname = parsed.pathname.endsWith('/mcp') ? parsed.pathname : '/mcp';
  parsed.search = '';
  parsed.hash = '';
  return parsed.toString();
}

const apiKey = (process.env.KLARION_MCP_KEY || '').trim();
if (!apiKey || !apiKey.startsWith('kg_mcp_') || apiKey.length < 24) {
  process.stderr.write(
    'klarion-mcp: set KLARION_MCP_KEY (starts with kg_mcp_) from your Klarion Guard dashboard -> Integrations.\n'
  );
  process.exit(1);
}

let mcpUrl;
try {
  mcpUrl = resolveMcpUrl(process.env.KLARION_ENDPOINT);
} catch (err) {
  process.stderr.write(`${err.message}\n`);
  process.exit(1);
}

function sendJson(obj) {
  process.stdout.write(`${JSON.stringify(obj)}\n`);
}

async function readBoundedText(resp, maxBytes) {
  if (!resp.body) return '';
  const reader = resp.body.getReader();
  const chunks = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      try {
        await reader.cancel();
      } catch {
        // ignore cancel error
      }
      throw new Error('response exceeded 2 MiB limit');
    }
    chunks.push(value);
  }
  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder('utf-8', { fatal: true }).decode(merged);
}

async function handleLine(line) {
  const trimmed = line.trim();
  if (!trimmed) return;

  let msg;
  try {
    msg = JSON.parse(trimmed);
  } catch {
    sendJson({
      jsonrpc: '2.0',
      id: null,
      error: { code: -32700, message: 'Parse error: invalid JSON-RPC payload' }
    });
    return;
  }

  const hasId = Object.prototype.hasOwnProperty.call(msg, 'id') && msg.id !== undefined;
  if (!hasId && typeof msg.method === 'string' && msg.method.startsWith('notifications/')) {
    return;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), Number.isFinite(TIMEOUT_MS) && TIMEOUT_MS > 0 ? TIMEOUT_MS : 15_000);
  try {
    const resp = await fetch(mcpUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: `Bearer ${apiKey}`,
        'User-Agent': 'klarion-mcp/1.0.0'
      },
      body: JSON.stringify(msg),
      redirect: 'error',
      signal: controller.signal
    });

    if (resp.status === 202 || resp.status === 204) {
      return;
    }

    const raw = await readBoundedText(resp, MAX_RESPONSE_BYTES);
    if (!resp.ok) {
      if (hasId) {
        sendJson({
          jsonrpc: '2.0',
          id: msg.id,
          error: {
            code: resp.status === 401 || resp.status === 403 ? -32001 : -32000,
            message: `Klarion MCP gateway returned HTTP ${resp.status}`
          }
        });
      }
      return;
    }

    if (hasId && raw.trim()) {
      const parsed = JSON.parse(raw);
      sendJson(parsed);
    }
  } catch (err) {
    if (hasId) {
      sendJson({
        jsonrpc: '2.0',
        id: msg.id,
        error: {
          code: -32002,
          message: `Klarion MCP transport error: ${err?.name === 'AbortError' ? 'timeout' : err?.message || 'unreachable'}`
        }
      });
    }
  } finally {
    clearTimeout(timer);
  }
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on('line', line => {
  void handleLine(line);
});
