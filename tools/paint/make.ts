// Malt ein Stück: alle Bewegungen, gepackt als Raster, mit Manifest. Glut liegt auf Schwarz, das Spiel addiert sie.
import type { Bewegung, Stueck } from './core/asset';
import { MASSSTAB } from './core/asset';
import { packe } from './core/pack';
import { png, rgba8 } from './core/png';
import { lege, schluessel } from './cache';

const ENDUNG: Record<string, string> = { farbe: '', normal: '.n', glut: '.g' };

/** Merkpunkte aller Bilder: Name → Liste [x, y] in Units. */
function merkpunkte(b: Bewegung, lies: NonNullable<Bewegung['punkte']>): Record<string, [number, number][]> {
  const aus: Record<string, [number, number][]> = {};
  for (let i = 0; i < b.frames; i++) for (const [name, [x, y]] of Object.entries(lies(i, b.frames))) (aus[name] ??= []).push([Math.round(x * 1000) / 1000, Math.round(y * 1000) / 1000]);
  return aus;
}

function bewegung(st: Stueck, name: string, b: Bewegung): { eintrag: Record<string, unknown>; dateien: [string, Buffer][] } {
  const alle = Array.from({ length: b.frames }, (_v, i) => b.male(i, b.frames)), r = packe(alle, st.masstab ?? MASSSTAB, st.ring);
  const dateien = Object.entries(r.bilder).map(([art, bild]): [string, Buffer] => [`${name}${ENDUNG[art]}.png`, png(rgba8(bild, art === 'glut'), bild.w, bild.h)]);
  const eintrag = {
    frames: b.frames, fps: b.fps, datei: `${name}.png`, rahmen: r.rahmen.map((v) => Math.round(v * 1000) / 1000), frameW: r.frameW, frameH: r.frameH, spalten: r.spalten,
    ...(b.weg ? { weg: b.weg } : {}), ...(b.punkte ? { punkte: merkpunkte(b, b.punkte) } : {}),
    ...(r.bilder.normal ? { normalen: `${name}.n.png` } : {}), ...(r.bilder.glut ? { glut: `${name}.g.png` } : {}),
  };
  return { eintrag, dateien };
}

/** Malt und schreibt ein Stück; liefert die Zahl der Bilder. */
export function male(gruppe: string, st: Stueck): number {
  const animationen: Record<string, unknown> = {}, dateien: [string, Buffer | string][] = [];
  let bilder = 0;
  for (const [name, b] of Object.entries(st.bewegungen)) {
    const fertig = bewegung(st, name, b);
    animationen[name] = fertig.eintrag;
    dateien.push(...fertig.dateien);
    bilder += b.frames;
  }
  const manifest = { id: st.id.split('/')[1], version: 1, schluessel: schluessel(gruppe), masstab: st.masstab ?? MASSSTAB, ...(st.ring ? { ring: true } : {}), ...(st.roh ? { roh: true } : {}), animationen };
  lege(st.id, [...dateien, ['manifest.json', `${JSON.stringify(manifest, null, 1)}\n`]]);
  return bilder;
}
