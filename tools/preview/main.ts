// Einstieg der Vorschau: `bun tools/preview/main.ts <befehl>` (task vorschau, vorschau:zeig, vorschau:ablegen,
// vorschau:wunsch, vorschau:wache; B-1331, B-1332).

import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { build } from './build/build';
import { lookup } from './lookup';
import { PARTS, WISH_STATUS } from './parts';
import { createPreview, HOST } from './server';
import { shelve, show } from './show';
import { collect, type Seen } from './sketches';
import { pathsIn, type Paths } from './store';
import { answer, describeIn, isStatus, wishes } from './wishes';

const PORT = 5198;
const POLL_MS = 3000;
const SKETCH_MS = 5000;
/** Spielläufe nebeneinander: Vorgabe und Grenze (Grafikspeicher rund 750 MB je Lauf). */
const GAMES = 4;
const MOST_GAMES = 8;
const REPO = fileURLToPath(new URL('../../', import.meta.url));

const USAGE = `Aufruf: bun tools/preview/main.ts <befehl>
  server                                        Seite auf http://${HOST}:${PORT}
  zeig --teil <teil> --name <name> [--titel "…"] [--gruppe "…"] [--notiz "…"] [--welt nil|alle] <datei>
                                                Stück einstellen; gleicher Name = neue Fassung
  bauen [--alles] [--spiele 4] [<code|teil|gruppe> …]
                                                Stücke aus den Rezepten neu bauen; ohne Angabe alle
  ablegen [zurueck] [--grund "…"] <code> …      nicht gewählte Stücke nach „Abgelegt“ (Code bleibt)
  wunsch [alle]                                 offene Wünsche auflisten
  wunsch <nr> <${WISH_STATUS.join('|')}> ["Antwort"]
  code <code>                                   sagen, was ein Code meint und in welcher Datei es steht
  wache                                         neue Wünsche melden, je Wunsch eine Zeile
Teile: ${PARTS.map((p) => p.id).join(', ')}`;

/** Falscher Aufruf: Meldung und Hilfe, Exit 2. */
class UsageError extends Error {}

function serve(paths: Paths): void {
  const server = createPreview(paths, () => PORT);
  server.on('error', (e: NodeJS.ErrnoException) => {
    const busy = e.code === 'EADDRINUSE';
    console.error(busy ? `❌ Port ${PORT} ist belegt: Die Vorschau läuft schon, http://${HOST}:${PORT}` : `💥 ${e.message}`);
    process.exit(1);
  });
  server.listen(PORT, HOST, () => console.log(`🚀 Vorschau: http://${HOST}:${PORT}`));
  const seen: Seen = new Map();
  const next = async (): Promise<void> => {
    try {
      await collect(paths, seen);
    } catch (e) {
      console.error(`💥 Skizzen: ${e instanceof Error ? e.message : String(e)}`);
    }
    setTimeout(next, SKETCH_MS);
  };
  void next();
}

async function showCommand(paths: Paths, argv: string[]): Promise<void> {
  const text = { type: 'string' } as const;
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: { teil: text, name: text, titel: text, gruppe: text, notiz: text, welt: text },
  });
  const [file, ...rest] = positionals;
  if (!values.teil || !values.name || !file || rest.length > 0) throw new UsageError('--teil, --name und genau eine Datei nötig');
  const shown = await show(paths, {
    part: values.teil, name: values.name, file: path.resolve(file), title: values.titel, group: values.gruppe, note: values.notiz, world: values.welt,
  });
  console.log(`${shown.fresh ? '✅' : '⏳ unverändert:'} ${shown.code}, Fassung ${shown.version}  →  http://${HOST}:${PORT}/#${shown.code}`);
}

/** Baut Stücke aus ihren Rezepten neu; ein gescheitertes Stück hält die übrigen nicht auf, am Ende steht Exit 1. */
async function buildCommand(paths: Paths, argv: string[]): Promise<void> {
  const { values, positionals } = parseArgs({
    args: argv, allowPositionals: true, options: { alles: { type: 'boolean' }, spiele: { type: 'string' } },
  });
  const games = Number(values.spiele ?? GAMES);
  if (!Number.isInteger(games) || games < 1 || games > MOST_GAMES) throw new UsageError(`--spiele 1 bis ${MOST_GAMES}`);
  if (!existsSync(paths.codes)) {
    mkdirSync(path.dirname(paths.codes), { recursive: true });
    copyFileSync(pathsIn(REPO).codes, paths.codes);
  }
  const game = process.env.K3C_PREVIEW_GAME ?? path.join(REPO, 'rust', 'target', 'release', 'k3c-game.exe');
  const data = process.env.K3C_PREVIEW_DATA ?? path.join(REPO, 'data');
  const began = Date.now();
  const report = await build(paths, { repo: REPO, data: path.resolve(data), wanted: positionals, all: values.alles ?? false, games, game: path.resolve(game), say: console.log });
  const minutes = ((Date.now() - began) / 60_000).toFixed(1);
  console.log(`✅ ${report.built.length} gebaut, ${report.skipped.length} unverändert, ${report.failed.length} gescheitert in ${minutes} min`);
  if (report.failed.length > 0) throw new Error(`Gescheitert:\n${report.failed.map((f) => `  ${f.code}: ${f.reason}`).join('\n')}`);
}

function shelveCommand(paths: Paths, argv: string[]): void {
  const { values, positionals } = parseArgs({ args: argv, allowPositionals: true, options: { grund: { type: 'string' } } });
  const back = positionals[0] === 'zurueck';
  const codes = back ? positionals.slice(1) : positionals;
  if (codes.length === 0) throw new UsageError('mindestens ein Code nötig');
  const unknown = shelve(paths, codes, !back, values.grund);
  const done = codes.filter((c) => !unknown.includes(c));
  if (done.length > 0) console.log(`✅ ${done.join(', ')} ${back ? 'wieder in der Übersicht' : 'abgelegt'}`);
  if (unknown.length > 0) throw new Error(`Diese Codes gibt es nicht: ${unknown.join(', ')}`);
}

function wishCommand(paths: Paths, [first, status = '', text]: string[]): void {
  if (first === undefined || first === 'alle') {
    const list = wishes(paths, first === 'alle');
    console.log(list.length > 0 ? list.map((w) => describeIn(paths, w)).join('\n') : '✅ Keine offenen Wünsche');
    return;
  }
  if (!/^\d+$/.test(first) || !isStatus(status)) throw new UsageError(`Nummer und Stand nötig (${WISH_STATUS.join(', ')})`);
  if (!answer(paths, Number(first), status, text)) throw new Error(`Wunsch ${first} gibt es nicht`);
  console.log(`✅ Wunsch ${first}: ${status}`);
}

function codeCommand(paths: Paths, [code]: string[]): void {
  if (!code) throw new UsageError('ein Code nötig');
  const found = lookup(paths, code.toUpperCase());
  if (!found) throw new Error(`${code} gibt es nicht`);
  console.log(`📄 ${found.code}: ${found.title}  →  ${found.file}`);
}

/** Meldet Wünsche, die seit dem Start neu sind oder noch offen waren; angefangene kennt der Leser schon. */
function watch(paths: Paths): void {
  const known = new Set(wishes(paths).filter((w) => w.status !== 'offen').map((w) => w.nr));
  const look = (): void => {
    for (const wish of wishes(paths)) {
      if (known.has(wish.nr)) continue;
      known.add(wish.nr);
      console.log(`📨 ${describeIn(paths, wish)}`);
    }
  };
  look();
  setInterval(look, POLL_MS);
}

async function main([command = 'server', ...argv]: string[]): Promise<void> {
  const paths = pathsIn(process.env.K3C_PREVIEW_ROOT ?? REPO);
  if (command === 'server') return serve(paths);
  if (command === 'zeig') return showCommand(paths, argv);
  if (command === 'bauen') return buildCommand(paths, argv);
  if (command === 'ablegen') return shelveCommand(paths, argv);
  if (command === 'wunsch') return wishCommand(paths, argv);
  if (command === 'code') return codeCommand(paths, argv);
  if (command === 'wache') return watch(paths);
  throw new UsageError(`Unbekannter Befehl: ${command}`);
}

main(process.argv.slice(2)).catch((e: unknown) => {
  const usage = e instanceof UsageError || (e as { code?: string }).code?.startsWith('ERR_PARSE_ARGS');
  console.error(`🚫 ${e instanceof Error ? e.message : String(e)}${usage ? `\n${USAGE}` : ''}`);
  process.exitCode = usage ? 2 : 1;
});
