// Mischt aus der Pegelspur des Spiels (Test `a_day_in_the_game`, K3C_KLANG_SPUR) einen Mitschnitt für die Vorschau:
// `bun tools/soundpaint/dayTrack.ts <spur.json> <ziel.mp3>`. Zu hören ist, was das Spiel an Musik und Umgebung ausgäbe.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { SR, stereo, type Stereo } from './dsp/core';
import { lies, miss, schreibeMp3 } from './encode';

/** Schlüssel der Stimme, Datei unter public/, Lautstärke, spielt nur einmal. */
type Ton = [string, string, number, boolean];
export interface Spur { /** Takte je Sekunde */ takt: number; spur: Ton[][] }

interface Stimme { klang: Stereo; ort: number; laut: number; einmal: boolean }

/** Mischt einen Takt der Stimme ein; die Lautstärke gleitet vom vorigen Wert zum neuen. */
function spiele(aus: Stereo, ab: number, n: number, v: Stimme, ziel: number): void {
  const len = v.klang.l.length;
  for (let i = 0; i < n; i++) {
    if (v.ort >= len) { if (v.einmal) break; v.ort = 0; }
    const g = v.laut + ((ziel - v.laut) * i) / n;
    aus.l[ab + i] += g * v.klang.l[v.ort]; aus.r[ab + i] += g * v.klang.r[v.ort]; v.ort++;
  }
  v.laut = ziel;
}

/** Rechnet die Spur mit den Klängen aus `lade`; Stimmen beginnen mit dem ersten hörbaren Pegel, wie im Spiel. */
export function mischeSpur(s: Spur, lade: (datei: string) => Stereo): Stereo {
  const n = Math.round(SR / s.takt), aus = stereo(n * s.spur.length), laufend = new Map<string, Stimme>();
  s.spur.forEach((toene, t) => {
    for (const [name, v] of laufend) if (!toene.some((x) => x[0] === name)) { spiele(aus, t * n, n, v, 0); laufend.delete(name); }
    for (const [name, datei, laut, einmal] of toene) {
      let v = laufend.get(name);
      if (!v && laut > 0) laufend.set(name, v = { klang: lade(datei), ort: 0, laut: einmal ? laut : 0, einmal });
      if (v) spiele(aus, t * n, n, v, laut);
    }
  });
  return aus;
}

/** Blendet die letzten Sekunden aus, damit der Mitschnitt nicht abreißt. */
function ausklang(s: Stereo, sek: number): Stereo {
  const n = s.l.length, m = Math.round(sek * SR);
  for (let i = 0; i < m; i++) { const g = Math.cos((Math.PI / 2) * (i / m)); s.l[n - m + i] *= g; s.r[n - m + i] *= g; }
  return s;
}

function main([quelle, ziel]: string[]): void {
  if (!quelle || !ziel) throw new Error('Aufruf: bun tools/soundpaint/dayTrack.ts <spur.json> <ziel.mp3>');
  const geladen = new Map<string, Stereo>(), wurzel = path.resolve(import.meta.dirname, '../../public');
  const lade = (d: string): Stereo => {
    const k = geladen.get(d) ?? lies(path.join(wurzel, d));
    geladen.set(d, k);
    return k;
  };
  const aus = ausklang(mischeSpur(JSON.parse(readFileSync(quelle, 'utf8')) as Spur, lade), 3);
  schreibeMp3(ziel, aus);
  const m = miss(ziel);
  console.log(`✅ ${ziel}: ${m.dauer.toFixed(1)} s, ${m.lufs} LUFS, Spitze ${m.spitze} dBTP`);
}

if (import.meta.main) main(process.argv.slice(2));
