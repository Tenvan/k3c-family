// Reittiere eigener Welten: dieselben Bewegungen, Zusätze, Bildzahlen, Wege und Merkpunkte wie der König auf dem Standardpferd; Hufe und Ballen rutschen nicht.
import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { mix, type Bild, type Stueck } from '../../core';
import { stuecke as king } from '../king';
import { schildheben } from '../king/block';
import { zauber } from '../king/cast';
import type { P2 } from '../king/chain';
import { wegPunkte } from '../king/legs';
import { FAKTOR } from '../king/measures';
import { haltung } from '../king/pose';
import { hieb } from '../king/swing';
import { dromedar } from './camel';
import { kamel } from './camelPose';
import { stuecke } from './index';

const [pferd] = king, hole = (id: string): Stueck => stuecke.find((s) => s.id === id)!;
const REITER = ['figuren/monarch-rappe', 'figuren/monarch-kamel'];
const manifest = (id: string) => new URL(`../../../../public/grafik/gemalt/${id}/manifest.json`, import.meta.url);
const punkte = (s: Stueck, n: string, i: number) => s.bewegungen[n].punkte?.(i, s.bewegungen[n].frames);

interface Blatt { frames: number; frameW: number; frameH: number; normalen?: string; glut?: string }
/** Grafikspeicher eines Stücks in MiB. */
function speicher(id: string): number {
  const m = JSON.parse(readFileSync(manifest(id), 'utf8')).animationen as Record<string, Blatt>;
  return Object.values(m).reduce((q, a) => {
    const spalten = Math.min(a.frames, Math.floor(4096 / a.frameW)), lagen = 1 + (a.normalen ? 1 : 0) + (a.glut ? 1 : 0);
    return q + (a.frameW * spalten * a.frameH * Math.ceil(a.frames / spalten) * 4 * lagen * 4) / 3 / 2 ** 20;
  }, 0);
}
function amRand(b: Bild): number {
  let m = 0;
  for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x += y === 0 || y === b.h - 1 ? 1 : b.w - 1) m = Math.max(m, b.d[(y * b.w + x) * 4 + 3]);
  return m;
}

describe('Reittiere eigener Welten', () => {
  it.each(REITER)('%s hat alles, was der König auf dem Standardpferd hat', (id) => {
    const wie = (s: Stueck) => Object.fromEntries(Object.entries(s.bewegungen).map(([n, b]) => [n, [b.frames, b.fps, b.weg]])), s = hole(id);
    expect(wie(s)).toEqual(wie(pferd));
    for (const n of ['zauber', 'hieb', 'schild']) expect(punkte(s, n, 12)).toEqual(punkte(pferd, n, 12));
  });

  it('das weiteste Bild im Galopp reißt am Rand nicht ab', { timeout: 60_000 }, () => {
    for (const id of REITER) expect(amRand(hole(id).bewegungen.galopp.male(10, 16).farbe), id).toBeLessThan(0.03);
  });

  // Die Blätter sind nicht eingecheckt; geprüft wird, was gerade gemalt ist
  it.skipIf(![...REITER, pferd.id, 'reittiere/rappe', 'reittiere/kamel'].every((id) => existsSync(manifest(id))))('kein Reittier braucht samt Tier im Gatter mehr als das Standardpferd und 6 MiB', () => {
    for (const n of ['rappe', 'kamel']) expect(speicher(`figuren/monarch-${n}`) + speicher(`reittiere/${n}`), n).toBeLessThan(speicher(pferd.id) + 6);
  });

  it('die Ballen des Kamels laufen am Boden genau mit, im Passgang beide Beine einer Seite fast zugleich', () => {
    for (const g of ['schritt', 'trab', 'galopp'] as const) {
      const weg = wegPunkte(g) / FAKTOR, a = kamel(haltung(g, 0.05)), z = kamel(haltung(g, 0.09));
      const fest = (['vn', 'vf', 'hn', 'hf'] as const).filter((b) => a[b].heb === 0 && z[b].heb === 0);
      expect(fest.length, g).toBeGreaterThan(0);
      for (const b of fest) expect(a[b].fuss[0] - z[b].fuss[0], `${g} ${b}`).toBeCloseTo(0.04 * weg, 0);
    }
    const t = kamel(haltung('trab', 0.65));
    expect([t.hn.heb > 0.5, t.vn.heb > 0.5, t.hf.heb, t.vf.heb < 0.1]).toEqual([true, true, 0, true]);
  });

  it('der Höcker des Kamels bleibt in jeder Bewegung über dem Umhang zu sehen', () => {
    const h = [...(['stand', 'schritt', 'trab', 'galopp'] as const).flatMap((g) => Array.from({ length: 12 }, (_v, i) => haltung(g, i / 12))), ...[zauber, hieb, schildheben].flatMap((g) => Array.from({ length: 12 }, (_v, i) => g.szene(i / 12).h))];
    for (const q of h) {
      // Rücken des Umhangs dort, wo er am Höcker vorbeiläuft
      const t = dromedar(q), kuppe = q.R(422, 280), rand = ([[476, 262], [440, 330], [378, 384], [290, 420]] as P2[]).map((p) => t.mantel!.U(...p)), i = rand.findIndex(([x]) => x < kuppe[0]);
      const y = i < 1 ? rand[rand.length - 1][1] : mix(rand[i - 1][1], rand[i][1], (rand[i - 1][0] - kuppe[0]) / (rand[i - 1][0] - rand[i][0]));
      expect(y - kuppe[1], `${q.gang} ${q.phase.toFixed(2)}`).toBeGreaterThan(60);
    }
  });
});
