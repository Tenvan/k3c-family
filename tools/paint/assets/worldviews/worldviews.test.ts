// Weltbilder: Aufbau der Stücke, Größe der Bühne, Trophäen und die Karte der Weltauswahl.
import { describe, expect, it } from 'vitest';
import { Bild } from '../../core';
import { karteBritannien, male as britannien } from './britain';
import { stuecke } from './index';
import { abschluss, alsEbene, alsKarte, KARTE } from './finish';
import { rundrausch } from './sky';
import { H, MX, MY, szene, W, type Stimmung } from './stage';
import { TROPHAEE_WELTEN, trophaee } from './trophies';

const WELTEN = ['standard', 'sengoku', 'nil', 'britannien'], TIEFEN = ['cave', 'mine', 'ironhold', 'crystal'];
const GRAU: Stimmung = {
  himmel: [[0, [0.5, 0.5, 0.5]], [1, [0.5, 0.5, 0.5]]], horizont: 700, sonne: { x: 0, y: 0, r: 1, farbe: [1, 1, 1], hof: [1, 1, 1], hofR: 1, kern: 0 },
  wolke: [[0, 0, 0], [1, 1, 1]], wolkeDeck: 1, dunst: [0.5, 0.5, 0.5], dunstSonne: [1, 1, 1], dunstR: 1, strahl: [1, 1, 1], glanz: [1, 1, 1], vorn: [[0, 0, 0]], bluete: 1, vign: 0.4, saett: 1, kontrast: 1, ruhe: 0.34, still: [2, 2, 2],
};

describe('Weltbilder', () => {
  it('je Welt und Tiefe drei Ebenen, je Welt Karte und Trophäe', () => {
    expect(stuecke.map((s) => s.id).sort()).toEqual([...WELTEN, ...TIEFEN, ...WELTEN.map((w) => `${w}-karte`), ...WELTEN.map((w) => `trophaee-${w}`)].map((n) => `weltbilder/${n}`).sort());
    for (const s of stuecke.filter((q) => [...WELTEN, ...TIEFEN].includes(q.id.split('/')[1]))) expect(Object.keys(s.bewegungen)).toEqual(['hinten', 'mitte', 'vorn']);
  });

  it('eine Ebene bleibt unter 10 MB und lässt ringsum Luft zum Verschieben', () => {
    expect((W + 8) * (H + 8) * 4).toBeLessThanOrEqual(10 * 1000 * 1000);
    expect([(W - 1920) / 2, (H - 1080) / 2]).toEqual([48, 27]);
    expect(alsEbene(new Bild(W, H))).toMatchObject({ fx: MX, fy: MY });
  });

  it('der Abschluss dunkelt die Zone für Balken und Text ab und lässt Leeres leer', () => {
    const z = szene();
    z.hinten.fuelle(() => [0.5, 0.5, 0.5, 1]);
    const { hinten, vorn } = abschluss(GRAU, z), an = (y: number) => hinten.d[(y * W + MX) * 4];
    expect(an(1060)).toBeLessThan(an(560) * 0.7);
    expect(vorn.d.some((v) => v !== 0)).toBe(false);
    const karte = alsKarte(z);
    expect([karte.farbe.w, karte.farbe.h]).toEqual(KARTE);
    expect(karte.farbe.d[3]).toBeCloseTo(1);
  }, 30_000);

  it('auf der Karte von Britannien hängt kein abgeschnittenes Laub im Himmel', () => {
    const oben = (b: Bild) => {
      let n = 0;
      for (let y = 40; y < 500; y++) for (let x = MX - 432; x < MX + 432; x++) if (b.d[(y * W + x) * 4 + 3] > 0.05) n++;
      return n;
    };
    expect(oben(britannien().vorn), 'das große Bild behält den Baum').toBeGreaterThan(500);
    expect(oben(karteBritannien().vorn)).toBe(0);
  }, 120_000);

  it('Selbst Weiß bleibt hinter Balken, Prozentzahl und Hinweis dunkel genug für goldene Schrift', () => {
    const z = szene();
    z.hinten.fuelle(() => [1, 1, 1, 1]);
    const { hinten } = abschluss({ ...GRAU, bluete: 0 }, z), an = (x: number, y: number) => hinten.d[(y * W + x) * 4];
    for (const y of [975, 1030, 1075]) for (const x of [MX - 400, MX, MX + 400]) expect(an(x, y), `${x}/${y}`).toBeLessThan(0.4);
    expect(an(MX, 600)).toBeGreaterThan(0.9);
  }, 30_000);

  it('Lichtbahnen laufen links der Quelle ohne Naht durch', () => {
    for (const fein of [7, 8, 9, 11]) for (const seed of [31, 33, 35]) expect(Math.abs(rundrausch(Math.PI, fein, seed) - rundrausch(-Math.PI, fein, seed))).toBeLessThan(1e-9);
    expect(rundrausch(1, 7, 35)).not.toBeCloseTo(rundrausch(-1, 7, 35), 3);
  });

  it('Trophäen stehen mittig auf der Fußlinie und bleiben in einer Unit Breite', () => {
    for (const w of TROPHAEE_WELTEN) {
      const { farbe, fx, fy } = trophaee(w);
      let [links, rechts, unten] = [farbe.w, 0, 0];
      for (let y = 0; y < farbe.h; y++) for (let x = 0; x < farbe.w; x++) if (farbe.d[(y * farbe.w + x) * 4 + 3] > 0.9) [links, rechts, unten] = [Math.min(links, x), Math.max(rechts, x), y];
      expect(Math.abs(unten - fy), w).toBeLessThanOrEqual(3);
      expect(rechts - links, w).toBeLessThanOrEqual(3 * 68);
      expect(links < fx && rechts > fx, w).toBe(true);
    }
  }, 30_000);
});
