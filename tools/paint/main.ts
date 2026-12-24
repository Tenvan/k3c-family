// Malt die Grafik des Spiels: `bun tools/paint/main.ts [gruppe | gruppe/id] …` (Aufgabe gen:gemalt). Ohne Angabe alles Geänderte, mit `--alles` auch das Aktuelle.
import { spawn } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { lies, pruefeSchalter } from './args';
import { gemaltMit, raeume, schluessel } from './cache';
import type { Stueck } from './core/asset';
import { male } from './make';
import { gruppen, lade } from './registry';
import { stemple, stempleAlle } from './stamp';

interface Auftrag { gruppe: string; id: string }

/** Kerne, die das Malen belegt; der Rest bleibt für die Arbeit am PC. */
const PARALLEL = Number(process.env.K3C_PAINT_JOBS) || Math.max(1, availableParallelism() - 4);

const gemeint = (st: Stueck, gruppe: string, wahl: string[]) => !wahl.length || wahl.includes(gruppe) || wahl.includes(st.id);

async function offen(wahl: string[], alles: boolean): Promise<Auftrag[]> {
  const o: Auftrag[] = [];
  for (const gruppe of gruppen()) {
    const soll = schluessel(gruppe);
    for (const st of await lade(gruppe)) if (gemeint(st, gruppe, wahl) && (alles || gemaltMit(st.id) !== soll)) o.push({ gruppe, id: st.id });
  }
  return o;
}

/** Ein Stück in einem eigenen Prozess, damit alle Kerne malen können. */
function starte(a: Auftrag): Promise<boolean> {
  return new Promise((fertig) => {
    const p = spawn(process.execPath, [import.meta.filename, '--stueck', a.gruppe, a.id], { stdio: 'inherit' });
    p.on('close', (code) => fertig(code === 0));
    p.on('error', () => fertig(false));
  });
}

async function eines(gruppe: string, id: string): Promise<void> {
  const st = (await lade(gruppe)).find((s) => s.id === id);
  if (!st) throw new Error(`unbekanntes Stück ${id}`);
  const t0 = performance.now(), bilder = male(gruppe, st);
  stemple(gruppe, id);
  console.log(`✅ ${id}: ${bilder} Bilder in ${((performance.now() - t0) / 1000).toFixed(1)} s`);
}

async function alle(angaben: string[]): Promise<void> {
  pruefeSchalter(angaben);
  const bekannt = new Set((await Promise.all(gruppen().map(lade))).flat().map((st) => st.id));
  const { wahl, alles } = lies(angaben, gruppen(), bekannt);
  if (!wahl.length) {
    for (const id of raeume(bekannt)) console.log(`🧹 ${id} entfernt, wird nicht mehr gemalt`);
  }
  const liste = await offen(wahl, alles), fehler: string[] = [];
  if (!liste.length) {
    await stempleAlle(wahl);
    return console.log('✅ Gemalte Grafik ist aktuell');
  }
  console.log(`🚀 ${liste.length} offene Stücke malen, ${Math.min(PARALLEL, liste.length)} gleichzeitig`);
  const arbeiter = async () => {
    for (let a = liste.shift(); a; a = liste.shift()) if (!(await starte(a))) fehler.push(a.id);
  };
  await Promise.all(Array.from({ length: PARALLEL }, arbeiter));
  await stempleAlle(wahl); // auch aktuelle Blätter: Der Schlüssel kennt die Stempel nicht
  if (fehler.length) throw new Error(`nicht gemalt: ${fehler.join(', ')}`);
}

const [erstes, ...rest] = process.argv.slice(2);
try {
  if (erstes === '--stueck') await eines(rest[0], rest[1]);
  else await alle(process.argv.slice(2));
} catch (e) {
  console.error(`💥 ${e instanceof Error ? e.message : String(e)}`);
  process.exitCode = 1;
}
