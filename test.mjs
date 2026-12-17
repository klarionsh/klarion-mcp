import assert from 'node:assert/strict';
import http from 'node:http';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const binPath = path.join(__dirname, 'bin', 'klarion-mcp.mjs');
const testKey = 'kg_mcp_0123456789abcdef0123456789abcdef';

let seenAuth = '';
const server = http.createServer((req, res) => {
  seenAuth = req.headers.authorization || '';
  const chunks = [];
  req.on('data', c => chunks.push(c));
  req.on('end', () => {
    const body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
    if (body.method === 'initialize') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ jsonrpc: '2.0', id: body.id, result: { protocolVersion: '2025-03-26', serverInfo: { name: 'klarion-mock' } } }));
      return;
    }
    if (body.method === 'tools/list') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ jsonrpc: '2.0', id: body.id, result: { tools: [{ name: 'klarion_list_sites' }] } }));
      return;
    }
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ jsonrpc: '2.0', id: body.id, result: { ok: true } }));
  });
});

await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
const { port } = server.address();

try {
  const child = spawn(process.execPath, [binPath], {
    env: { ...process.env, KLARION_MCP_KEY: testKey, KLARION_ENDPOINT: `http://127.0.0.1:${port}` },
    stdio: ['pipe', 'pipe', 'pipe']
  });

  const lines = [];
  const done = new Promise((resolve, reject) => {
    let buf = '';
    child.stdout.on('data', d => {
      buf += d.toString('utf8');
      while (buf.includes('\n')) {
        const idx = buf.indexOf('\n');
        lines.push(JSON.parse(buf.slice(0, idx)));
        buf = buf.slice(idx + 1);
        if (lines.length === 2) resolve();
      }
    });
    child.on('error', reject);
  });

  child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: {} }) + '\n');
  child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n');
  child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/list', params: {} }) + '\n');
  child.stdin.end();

  await done;
  assert.equal(seenAuth, `Bearer ${testKey}`);
  assert.equal(lines[0].id, 1);
  assert.equal(lines[0].result.serverInfo.name, 'klarion-mock');
  assert.equal(lines[1].id, 2);
  assert.equal(lines[1].result.tools[0].name, 'klarion_list_sites');
  console.log('PASS: @klarion/mcp stdio bridge roundtrip verified');
} finally {
  server.close();
}
