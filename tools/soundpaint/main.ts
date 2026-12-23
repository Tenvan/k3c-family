// Baut Musik und Umgebung des Spiels: `bun tools/soundpaint/main.ts [name …]` (Aufgabe gen:soundpaint, B-1338). Ohne Namen alles.
// `--pruefen` misst nur die vorhandenen Dateien.
import { existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { mische } from './desk';
import { miss, schreibeOgg } from './encode';
import { feierabend, natur } from './pool';
import { klaenge, type Klang } from './registry';

const ZIEL = path.resolve(import.meta.dirname, '../../public/audio');
const datei = (k: Klang): string => path.join(ZIEL, `selbst-erzeugt-${k.name}.ogg`);

/** Grenzen je Klang: Lautheit auf 0,5 LU, Spitze unter -1 dBTP, Naht unauffälliger als das Stück selbst. */
function maengel(k: Klang, m: ReturnType<typeof miss>): string[] {
  const f: string[] = [];
  if (Math.abs(m.lufs - k.lufs) > 0.5) f.push(`Lautheit ${m.lufs} statt ${k.lufs} LUFS`);
  if (m.spitze > -1) f.push(`Spitze ${m.spitze} dBTP`);
  if (k.schleife && m.naht > 1) f.push(`Naht ${m.naht.toFixed(2)}`);
  return f;
}

function berichte(k: Klang): boolean {
  if (!existsSync(datei(k))) { console.error(`❌ ${k.name}: Datei fehlt`); return false; }
  const m = miss(datei(k)), kb = Math.round(statSync(datei(k)).size / 1024), f = maengel(k, m);
  console.log(`${f.length > 0 ? '❌' : '✅'} ${k.name.padEnd(18)} ${m.dauer.toFixed(2).padStart(6)} s  ${m.lufs.toFixed(1)} LUFS  ${m.spitze.toFixed(1)} dBTP  Naht ${m.naht.toFixed(2)}  ${kb} kB${f.length > 0 ? `  ${f.join(', ')}` : ''}`);
  return f.length === 0;
}

async function main(argv: string[]): Promise<boolean> {
  const nurPruefen = argv.includes('--pruefen'), wahl = argv.filter((a) => !a.startsWith('--')), alle = klaenge();
  const unbekannt = wahl.filter((w) => !alle.some((k) => k.name === w));
  if (unbekannt.length > 0) throw new Error(`Unbekannt: ${unbekannt.join(', ')}. Es gibt: ${alle.map((k) => k.name).join(', ')}`);
  const liste = wahl.length > 0 ? alle.filter((k) => wahl.includes(k.name)) : alle;
  if (!nurPruefen) {
    console.log(`🚀 ${liste.length} Klänge rechnen`);
    await Promise.all(liste.map(async (k) => schreibeOgg(datei(k), 'natur' in k ? await natur(k.natur) : await mische(k.musik()), k.guete)));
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
