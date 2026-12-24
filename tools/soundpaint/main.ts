// Baut Musik, Umgebung und Zauberklänge des Spiels: `bun tools/soundpaint/main.ts [name …]` (Aufgabe gen:soundpaint, B-1338). Ohne Namen alles.
// `--pruefen` misst nur die vorhandenen Dateien.
import { existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { mische } from './desk';
import { farbe } from './dsp/spectrum';
import { einschlag, lies, miss, schreibeOgg } from './encode';
import { feierabend, natur, signal, zauber } from './pool';
import { klaenge, type Klang } from './registry';
import { EREIGNISSE, ZAUBER } from './spells/recipes';

const ZIEL = path.resolve(import.meta.dirname, '../../public/audio');
const datei = (k: Klang): string => path.join(ZIEL, `selbst-erzeugt-${k.name}.ogg`);

/** Weiter darf ein Einschlag nicht neben der Zeittafel liegen (Sekunden, ein Bild bei 60 Hz ist 0,017). */
const TREFFER = 0.02;

/** Ein Signal klingt warm: Schwerpunkt höchstens hier (Hz), kaum Energie über 5 kHz. */
const WARM = 1800, HOEHEN = 0.01;

/** Lautheit, die für diesen Klang zählt: bei Zaubern und Signalen der lauteste Moment, sonst das Mittel. */
const laut = (k: Klang, m: ReturnType<typeof miss>): number => ('zauber' in k || 'signal' in k ? m.moment : m.lufs);

/** Grenzen je Klang: Lautheit auf 0,5 LU, Spitze unter -1 dBTP, Naht unauffälliger als das Stück selbst, Einschlag zur rechten Zeit. */
function maengel(k: Klang, m: ReturnType<typeof miss>): string[] {
  const f: string[] = [];
  if (Math.abs(laut(k, m) - k.lufs) > 0.5) f.push(`Lautheit ${laut(k, m).toFixed(1)} statt ${k.lufs} LUFS`);
  if (m.spitze > -1) f.push(`Spitze ${m.spitze} dBTP`);
  if (k.schleife && m.naht > 1) f.push(`Naht ${m.naht.toFixed(2)}`);
  if ('zauber' in k) { const soll = (ZAUBER[k.zauber] ?? EREIGNISSE[k.zauber]).zeit[1], ist = einschlag(lies(datei(k)), soll); if (Math.abs(ist - soll) > TREFFER) f.push(`Einschlag bei ${ist} statt ${soll} s`); }
  if ('signal' in k) { const w = farbe(lies(datei(k))); if (w.mitte > WARM || w.hoch > HOEHEN) f.push(`zu hell: Schwerpunkt ${w.mitte.toFixed(0)} Hz, ${(100 * w.hoch).toFixed(1)} % über 5 kHz`); }
  return f;
}

function berichte(k: Klang): boolean {
  if (!existsSync(datei(k))) { console.error(`❌ ${k.name}: Datei fehlt`); return false; }
  const m = miss(datei(k)), kb = Math.round(statSync(datei(k)).size / 1024), f = maengel(k, m);
  console.log(`${f.length > 0 ? '❌' : '✅'} ${k.name.padEnd(22)} ${m.dauer.toFixed(2).padStart(6)} s  ${laut(k, m).toFixed(1)} LUFS  ${m.spitze.toFixed(1)} dBTP  ${k.schleife ? `Naht ${m.naht.toFixed(2)}  ` : ''}${kb} kB${f.length > 0 ? `  ${f.join(', ')}` : ''}`);
  return f.length === 0;
}

const rechne = (k: Klang) => ('natur' in k ? natur(k.natur) : 'zauber' in k ? zauber(k.zauber) : 'signal' in k ? signal(k.signal) : mische(k.musik()));

async function main(argv: string[]): Promise<boolean> {
  const nurPruefen = argv.includes('--pruefen'), wahl = argv.filter((a) => !a.startsWith('--')), alle = klaenge();
  const unbekannt = wahl.filter((w) => !alle.some((k) => k.name === w));
  if (unbekannt.length > 0) throw new Error(`Unbekannt: ${unbekannt.join(', ')}. Es gibt: ${alle.map((k) => k.name).join(', ')}`);
  const liste = wahl.length > 0 ? alle.filter((k) => wahl.includes(k.name)) : alle;
  if (!nurPruefen) {
    console.log(`🚀 ${liste.length} Klänge rechnen`);
    await Promise.all(liste.map(async (k) => schreibeOgg(datei(k), await rechne(k), k.guete)));
    feierabend();
  }
  return liste.map(berichte).every(Boolean);
}

try {
  if (!(await main(process.argv.slice(2)))) process.exitCode = 1;
} catch (e) {
  feierabend();
  console.error(`💥 ${e instanceof Error ? e.message : String(e)}`);
  process.exitCode = 1;
}
