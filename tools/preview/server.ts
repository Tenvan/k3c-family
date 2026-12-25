// Server der Vorschau (B-1331, B-1332): nur dieser Rechner. Er liest Medien aus .preview/, gemalte Bilder und
// Daten des Spiels und die Seite aus web/. Er ändert nichts am Spiel, die einzige Eingabe ist ein Wunsch.
// Schreiben darf nur die eigene Seite (Origin und Inhaltstyp geprüft).

import { createReadStream, readdirSync, readFileSync, statSync } from 'node:fs';
import { createServer, type IncomingMessage, type Server, type ServerResponse } from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { settlement } from './buildings';
import { DEFAULT_SEED, gameEngine, shared, level, SEED, type Engine } from './level';
import { listing } from './listing';
import { stable } from './mounts';
import { pictureDir } from './pictures';
import { keyOf } from './places';
import type { Paths } from './store';
import { receive } from './wishes';
import { worlds } from './worlds';

export const HOST = '127.0.0.1';
const PAGE = fileURLToPath(new URL('./web/', import.meta.url));
/** Mehr braucht ein Wunsch nie; der Rest wird nicht gelesen. */
const MAX_BODY = 8000;
const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.gif': 'image/gif',
  '.mp4': 'video/mp4',
  '.mp3': 'audio/mpeg',
  '.ttf': 'font/ttf',
};
const MEDIA = /\.(png|jpg|gif|mp4|mp3|ttf)$/i;
const CSP = "default-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'self'";
const COMMON = { 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': CSP };

type Send = (status: number, body: string, type?: string) => void;

const sender = (res: ServerResponse): Send => (status, body, type = 'text/plain; charset=utf-8') => {
  res.writeHead(status, { ...COMMON, 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(body);
};

/** Meldet einen Fehler im Log und antwortet, statt den Server mitzureißen. */
function fail(req: IncomingMessage, res: ServerResponse, e: unknown): void {
  console.error(`💥 ${req.method} ${req.url}: ${e instanceof Error ? e.message : String(e)}`);
  if (res.headersSent) res.destroy();
  else sender(res)(500, '💥 Fehler in der Vorschau');
}

/** Bereich einer Range-Anfrage; null = ganze Datei, false = nicht erfüllbar. */
export function rangeOf(header: string | undefined, size: number): { start: number; end: number } | null | false {
  const m = header ? /^bytes=(\d*)-(\d*)$/.exec(header) : null;
  if (!m || (!m[1] && !m[2])) return null;
  const start = m[1] ? Number(m[1]) : Math.max(0, size - Number(m[2]));
  const end = m[1] && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
  return start > end ? false : { start, end };
}

/** Datei unter `base` oder undefined, wenn der Pfad hinausführt oder kein Medium ist. */
export function insideMedia(base: string, rest: string): string | undefined {
  let decoded: string;
  try {
    decoded = decodeURIComponent(rest);
  } catch {
    return undefined;
  }
  if (/[\\:\0]/.test(decoded)) return undefined; // Windows-Pfade auch unter Linux ablehnen (die CI prüft dort)
  const file = path.resolve(base, decoded);
  return file.startsWith(path.resolve(base) + path.sep) && MEDIA.test(file) ? file : undefined;
}

function sendMedia(req: IncomingMessage, res: ServerResponse, base: string, rest: string): void {
  const file = insideMedia(base, rest);
  if (!file) return sender(res)(403, '🚫 nicht erlaubt');
  const info = statSync(file, { throwIfNoEntry: false });
  if (!info?.isFile() || info.size === 0) return sender(res)(404, 'nicht gefunden');
  const range = rangeOf(req.headers.range, info.size);
  if (range === false) {
    res.writeHead(416, { 'Content-Range': `bytes */${info.size}` });
    res.end();
    return;
  }
  const { start, end } = range ?? { start: 0, end: info.size - 1 };
  res.writeHead(range ? 206 : 200, {
    ...COMMON,
    'Content-Type': TYPES[path.extname(file).toLowerCase()] ?? 'application/octet-stream',
    'Content-Length': end - start + 1,
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'max-age=31536000, immutable',
    ...(range ? { 'Content-Range': `bytes ${start}-${end}/${info.size}` } : {}),
  });
  if (req.method === 'HEAD') res.end();
  else createReadStream(file, { start, end }).on('error', () => res.destroy()).pipe(res);
}

/** Dateien der Seite mit ihrem Pfad im Browser. */
const pageFiles = (): string[] => readdirSync(PAGE).filter((name) => path.extname(name) in TYPES);

/** Ändert sich, sobald eine Datei der Seite sich ändert: Offene Seiten laden sich dann neu. */
const pageStamp = (): string => String(Math.round(pageFiles().reduce((sum, name) => sum + statSync(PAGE + name).mtimeMs, 0)));

function sendPage(send: Send, name: string): void {
  if (!pageFiles().includes(name)) return send(404, 'nicht gefunden');
  send(200, readFileSync(PAGE + name, 'utf8'), TYPES[path.extname(name)]);
}

function takeWish(paths: Paths, req: IncomingMessage, res: ServerResponse, own: string[]): void {
  const send = sender(res);
  const json = req.headers['content-type']?.startsWith('application/json');
  if (!own.includes(req.headers.origin ?? '') || !json) return send(403, '🚫 nur von der eigenen Seite');
  let body = '';
  req.setEncoding('utf8');
  req.on('data', (chunk: string) => {
    if (body.length <= MAX_BODY) body += chunk;
  });
  req.on('end', () => {
    if (body.length > MAX_BODY) return send(413, '🚫 zu lang');
    try {
      const reply = receive(paths, body);
      if (typeof reply.body === 'string') return send(reply.status, `🚫 ${reply.body}`);
      console.log(`📨 Wunsch ${reply.body.nr}`);
      send(reply.status, JSON.stringify(reply.body), 'application/json');
    } catch (e) {
      fail(req, res, e);
    }
  });
}

/** Aufbau einer Ebene zu ihrem Code; was das Spiel meldet, geht als Satz an die Seite. */
async function sendLevel(paths: Paths, engine: Engine, send: Send, query: URLSearchParams): Promise<void> {
  const seed = query.get('seed') ?? DEFAULT_SEED;
  try {
    const [world, island, depth] = (keyOf(paths, query.get('code') ?? '') ?? '').split('/');
    if (!world || !island || !/^\d$/.test(depth ?? '') || !SEED.test(seed)) return send(404, 'Diese Ebene gibt es nicht');
    send(200, JSON.stringify(await level(paths, engine, { world, island, depth: Number(depth), seed })), 'application/json');
  } catch (e) {
    send(502, e instanceof Error ? e.message : String(e));
  }
}

interface Site {
  paths: Paths;
  engine: Engine;
  own: string[];
}

type Answer = (site: Site, send: Send, query: URLSearchParams) => void;

const JSON_TYPE = 'application/json';
/** Daten der Seite; jede Adresse liest nur. */
const ANSWERS: Record<string, Answer> = {
  '/list': ({ paths }, send) => send(200, JSON.stringify({ ...listing(paths), stamp: pageStamp() }), JSON_TYPE),
  '/welten': ({ paths }, send) => send(200, JSON.stringify(worlds(paths)), JSON_TYPE),
  '/gebaeude': ({ paths }, send, query) => send(200, JSON.stringify(settlement(paths, query.get('welt') ?? undefined)), JSON_TYPE),
  '/reittiere': ({ paths }, send, query) => send(200, JSON.stringify(stable(paths, query.get('welt') ?? undefined)), JSON_TYPE),
  '/ebene': ({ paths, engine }, send, query) => void sendLevel(paths, engine, send, query),
};

/** Ordner, aus denen Dateien kommen. */
const FOLDERS: [string, (paths: Paths) => string][] = [
  ['/media/', (paths) => paths.media],
  ['/sketch/', (paths) => paths.sketches],
  ['/bild/', pictureDir],
  ['/schrift/', (paths) => path.join(paths.root, 'public', 'schrift')],
];

function route(site: Site, req: IncomingMessage, res: ServerResponse): void {
  const send = sender(res);
  // Pfad roh, nicht über URL: URL würde `..` still auflösen statt es abzulehnen.
  const [url = '/', query = ''] = (req.url ?? '/').split('?');
  if (!site.own.includes(`http://${req.headers.host}`)) return send(403, '🚫 falscher Host');
  if (req.method === 'POST' && url === '/wish') return takeWish(site.paths, req, res, site.own);
  if (req.method !== 'GET' && req.method !== 'HEAD') return send(405, '🚫 nur lesen');
  // Verweise von außen öffnen die Seite; Daten und Spielstarts holt nur sie selbst
  if (url in ANSWERS && req.headers['sec-fetch-site'] === 'cross-site') return send(403, '🚫 nur von der eigenen Seite');
  const answer = ANSWERS[url];
  if (answer) return answer(site, send, new URLSearchParams(query));
  const folder = FOLDERS.find(([prefix]) => url.startsWith(prefix));
  if (folder) return sendMedia(req, res, folder[1](site.paths), url.slice(folder[0].length));
  sendPage(send, url === '/' ? 'index.html' : url.slice(1));
}

/** Server ohne `listen`; `port` legt fest, welche Adressen als eigene Seite gelten, `engine` baut die Ebenen. */
export function createPreview(paths: Paths, port: () => number, engine: Engine = shared(gameEngine(paths))): Server {
  return createServer((req, res) => {
    const own = [`http://${HOST}:${port()}`, `http://localhost:${port()}`];
    try {
      route({ paths, engine, own }, req, res);
    } catch (e) {
      fail(req, res, e);
    }
  });
}
