// Attrappe der Spiel-EXE für die Tests: rechnet nichts. Argumente wie `k3c-game sim …`; ATTRAPPE_MODUS wählt das Verhalten
// (fertig, fehler, haengt, stur). Sie schreibt ihre Argumente und die Eingabe nach ATTRAPPE_LOG.

import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const after = (name) => args[args.indexOf(name) + 1];
const has = (name) => args.includes(name);
const say = (event) => console.log(JSON.stringify(event));
const mode = process.env.ATTRAPPE_MODUS ?? 'fertig';
const log = { args, input: JSON.parse(readFileSync(after('--input'), 'utf8')), pid: process.pid };

/** Ein Bericht wie von `--targets`; halb ist er vor dem Ende des Laufs. */
function report(half) {
  const dir = after('--report-dir');
  if (!has('--report-dir')) return;
  mkdirSync(dir, { recursive: true });
  const target = { name: 'Burg hält', kind: 'share', role: 'goal', bot: 'saver', world: 'standard', value: 80, lower: 75, upper: 90, pass: true, status: 'ok' };
  const text = JSON.stringify({ version: 1, seeds: 1, pass: true, targets: [target] }, null, 2);
  writeFileSync(path.join(dir, 'balance-20260101-000000.json'), half ? text.slice(0, 20) : text);
}

if (mode === 'stur') {
  // hört nicht auf stdin und hat ein Kind
  const child = spawn(process.execPath, ['-e', 'setInterval(() => {}, 1000)'], { stdio: 'ignore' });
  log.child = child.pid;
}
writeFileSync(process.env.ATTRAPPE_LOG, JSON.stringify(log));

if (mode === 'fertig') {
  report(false);
  say({ event: 'progress', done: 1, total: 1 });
  if (has('--out')) writeFileSync(after('--out'), '{"results":[]}');
  if (has('--play')) say({ event: 'result', report: { ticks: 9, endHash: 'abc', castleFallTick: null, warnings: null } });
  else if (!has('--report-dir')) say({ event: 'result', text: 'Tag 1 · Gold 3' });
} else if (mode === 'fehler') {
  report(true);
  say({ event: 'error', message: 'Biom fehlt' });
  process.exitCode = 1;
} else {
  report(true);
  say({ event: 'progress', done: 1, total: 1 });
  setInterval(() => {}, 1000);
  if (mode === 'haengt') process.stdin.on('end', () => process.exit(130)).resume();
}
