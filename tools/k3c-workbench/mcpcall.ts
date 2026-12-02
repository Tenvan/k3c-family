// Rückfall, wenn die Session den MCP-Server k3c-workbench nicht verbunden hat, die Workbench aber läuft:
// ruft ein Tool direkt per HTTP (JSON-RPC) auf. Aufruf: task k3c-workbench:mcp -- <tool> '<json>' | @datei.json
// Gleiche Regeln wie über MCP (plan_* schreibt die Planung); der Hook planGuard lässt den Aufruf zu.
import { readFileSync } from 'node:fs';

const port = Number(process.env.K3C_DEV_PORT ?? 5180);
const url = `http://127.0.0.1:${port}/mcp`;
const root = process.cwd();

/** Argumente als JSON-Text oder @Pfad zu einer JSON-Datei. */
export function parseArgs(raw: string | undefined): Record<string, unknown> {
  if (!raw) return {};
  const text = raw.startsWith('@') ? readFileSync(raw.slice(1), 'utf8') : raw;
  return JSON.parse(text) as Record<string, unknown>;
}

/** Letzte JSON-Zeile einer Antwort (SSE `data:` oder reines JSON). */
export function lastJson(body: string): { result?: { content?: { text: string }[]; isError?: boolean }; error?: unknown } {
  const lines = body.split('\n').map((l) => l.replace(/^data: /, '').trim()).filter((l) => l.startsWith('{'));
  return JSON.parse(lines.at(-1) ?? '{}');
}

async function post(body: unknown, session?: string): Promise<Response> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json', Accept: 'application/json, text/event-stream', 'X-K3C-Root': root,
  };
  if (session) headers['Mcp-Session-Id'] = session;
  return fetch(url, { method: 'POST', headers, body: JSON.stringify(body) });
}

async function main(): Promise<void> {
  const [tool, raw] = process.argv.slice(2);
  if (!tool) throw new Error('Aufruf: mcpcall <tool> [json | @datei.json]');
  const init = await post({ jsonrpc: '2.0', id: 0, method: 'initialize', params: {
    protocolVersion: '2025-03-26', capabilities: {}, clientInfo: { name: 'mcpcall', version: '1' } } });
  const session = init.headers.get('mcp-session-id') ?? undefined;
  await init.text();
  await (await post({ jsonrpc: '2.0', method: 'notifications/initialized' }, session)).text();
  const res = await post({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: tool, arguments: parseArgs(raw) } }, session);
  const j = lastJson(await res.text());
  if (j.error) throw new Error(`💥 ${JSON.stringify(j.error)}`);
  console.log((j.result?.content ?? []).map((c) => c.text).join('\n'));
  if (j.result?.isError) process.exitCode = 1;
}

if (/mcpcall\.ts$/.test(process.argv[1] ?? '')) {
  main().catch((e: unknown) => { console.error(`❌ ${String(e instanceof Error ? e.message : e)} (läuft die Workbench auf ${url}?)`); process.exitCode = 1; });
}
