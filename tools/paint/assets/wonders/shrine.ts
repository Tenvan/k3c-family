// Schrein der Priesterin in Ägypten (B-1574): kleiner Tempel mit Säulenfront, offenem Allerheiligsten und Opferschale. `gebaeude-nil/schrein` steht nur
// dort anstelle des gemeinsamen Schreins (`data/painted-packs.json` › dress), sein Gerüst lädt nur in Ägypten.
import { fbm, glied, klemme, kurve } from '../../core';
import { banner } from '../shared/build/cloth';
import { FENSTERLICHT, GOLD, stimme } from '../shared/build/materials';
import { kiste, seilrolle } from '../houses/goods';
import { Haus } from '../houses/sheet';
import { saeule, schrift } from '../houses-nil/columns';
import { block, korb, krug, stoff } from '../houses-nil/home';
import { boeschung, fluegelsonne, hohlkehle, sandfuss } from '../houses-nil/parts';
import { LAPIS, OCKER, OCKERROT, TUERKIS } from '../houses-nil/stuffs';
import { bild, geruest } from './common';

const D = 1.15, BREIT = 300, HOCH = 262, SOCKEL = -14, DACH = -118, st = stoff(4);
const SAEULEN = [-78, -36, 36, 78];

function sockel(h: Haus): void {
  boeschung(h, { x0: -112, x1: 112, oben: SOCKEL, unten: 4, stoff: st, seed: 10, stab: false, dunkel: 0.12 });
  for (const [w, y] of [[34, -9], [40, -3]] as const) boeschung(h, { x0: -w, x1: w, oben: y - 6, unten: y + 7, stoff: st, seed: 12 + w, stab: false, anlauf: 1 });
}

/** Rückwand der Vorhalle, dunkel; zur Mitte fällt Licht aus dem Allerheiligsten. */
function vorhalle(h: Haus): void {
  h.form([[-92, SOCKEL + 1], [-90, DACH + 2], [90, DACH + 2], [92, SOCKEL + 1]], { f: (x, y) => stimme(st.mauer, -0.78 + (fbm(x / 14, y / 8, 3, 5) - 0.5) * 0.8), rund: 4, lk: 0.6, ao: 0.6, aoR: 8 }).leuchte((x, y) => { const k = klemme(1 - Math.hypot(x / 78, (y + 58) / 74)) * 0.5; return [FENSTERLICHT[0] * k, FENSTERLICHT[1] * k * 0.8, FENSTERLICHT[2] * k * 0.6]; });
  for (const x of [-57, 57]) schrift(h, x, -92, 5, 4.6, 14 + x, OCKER.d);
}

/** Lebensschleife aus Gold, Zeichen der Priesterin. */
function schleife(h: Haus, x: number, y: number, r: number, hell: number): void {
  const teil = (p: [number, number, number][]) => h.form(glied(p.map(([u, v, d]) => [x + u * r, y + v * r, d * r]), 5), { f: GOLD.h, rund: 2, glanz: 0.8, ao: 0.5, aoR: 2 }).leuchte([1, 0.7, 0.28], hell);
  teil([[0, 0.05, 0.15], [-0.42, -0.42, 0.16], [-0.3, -0.9, 0.17], [0, -1.05, 0.17], [0.3, -0.9, 0.17], [0.42, -0.42, 0.16], [0, 0.05, 0.15]]);
  teil([[0, 0, 0.15], [0, 1, 0.19]]);
  teil([[-0.68, 0.12, 0.19], [0, 0.1, 0.14], [0.68, 0.12, 0.19]]);
}

/** Offenes Allerheiligstes: Rahmen, warmes Licht, darin die Schleife. */
function heiligtum(h: Haus): void {
  h.form([[-25, SOCKEL], [-23, -96], [23, -96], [25, SOCKEL]], { f: stimme(st.mauer, 0.3), rund: 3, ao: 0.6, aoR: 5 });
  h.form([[-17, SOCKEL], [-15.5, -88], [15.5, -88], [17, SOCKEL]], { f: [0.42, 0.24, 0.1], rund: 2, flach: -0.6, ao: 0.5, aoR: 5 }).leuchte((x, y) => { const k = 0.35 + 0.6 * klemme(1 - Math.hypot(x / 17, (y + 48) / 46)); return [k, k * 0.62, k * 0.24]; });
  schleife(h, 0, -48, 19, 0.8);
  h.licht(0, -50, 96, 0.8, 'fenster1');
}

function dach(h: Haus): void {
  boeschung(h, { x0: -100, x1: 100, oben: DACH - 13, unten: DACH + 3, stoff: st, seed: 40, stab: false });
  h.strich([[-97, DACH - 1, 1.6], [97, DACH - 1, 1.6]], TUERKIS.g);
  hohlkehle(h, { x0: -98, x1: 98, y: DACH - 13, h: 14, stoff: st });
  fluegelsonne(h, 0, DACH - 5, 46, st);
  block(h, { x0: -46, x1: 46, oben: DACH - 62, unten: DACH - 27, st, seed: 42 });
  h.form(kurve([[-15, DACH - 74, 1], [-13, DACH - 92], [0, DACH - 104], [13, DACH - 92], [15, DACH - 74, 1]], true, 6), { f: stimme(LAPIS, 0.1), rund: 4, glanz: 0.4, ao: 0.5, aoR: 3 });
  h.form(kurve([[-7, DACH - 88], [0, DACH - 95], [7, DACH - 88], [0, DACH - 81]], true, 6), { f: GOLD.h, rund: 2.4, glanz: 0.9 }).leuchte([1, 0.72, 0.3], 0.5);
}

/** Opferschale auf schlankem Fuß, darin ein ruhiges Feuer. */
function schale(h: Haus, x: number, name: string): void {
  h.form(glied([[x, 4, 7], [x, -4, 3], [x, -26, 2.6], [x, -32, 4]], 4), { f: stimme(st.mauer, 0.35), rund: 3, ao: 0.6, aoR: 4 });
  h.form(kurve([[x - 13, -42, 1], [x + 13, -42, 1], [x + 7, -31], [x - 7, -31]], true, 5), { f: GOLD.g, rund: 3, glanz: 0.7, ao: 0.5, aoR: 3 });
  h.form(kurve([[x - 8, -42, 1], [x - 5, -53], [x + 1, -66, 1], [x + 5, -52], [x + 8, -42, 1]], true, 5), { f: [0.8, 0.36, 0.1], rund: 2 }).leuchte([1, 0.6, 0.2], 1);
  h.licht(x, -52, 80, 0.7, name);
}

function schrein(): Haus {
  const h = new Haus(BREIT, HOCH);
  vorhalle(h);
  sockel(h);
  heiligtum(h);
  for (const x of SAEULEN) saeule(h, { x, y0: SOCKEL + 1, y1: DACH + 4, d: 8.4, stoff: st, seed: 20 + x, kopf: 'dolde' });
  dach(h);
  for (const q of [-1, 1]) banner(h, { x: q * 57, y: -108, w: 12, h: 50, seed: 7 + q, stange: false });
  schale(h, -106, 'laterne1');
  schale(h, 106, 'laterne2');
  krug(h, -80, 4, 7, 21, 50);
  krug(h, -66, 5, 6, 16, 51, OCKERROT);
  korb(h, 72, 5, 11, 12, 52, OCKER);
  sandfuss(h, -108, 108, 62);
  return h;
}

function baustelle(): Haus {
  const h = new Haus(BREIT, HOCH);
  h.form([[-92, SOCKEL + 1], [-91, -58], [-30, -64], [24, -46], [91, -54], [92, SOCKEL + 1]], { f: (x, y) => stimme(st.mauer, -0.6 + (fbm(x / 14, y / 8, 3, 5) - 0.5) * 0.8), rund: 4, lk: 0.6, ao: 0.6, aoR: 8 });
  sockel(h);
  for (const [i, x] of SAEULEN.entries()) saeule(h, { x, y0: SOCKEL + 1, y1: [-96, DACH + 4, -74, -52][i], d: 8.4, stoff: st, seed: 20 + x, kopf: i === 1 ? 'dolde' : undefined });
  geruest(h, { x0: -98, x1: 98, hoch: 158, lagen: [62, 118], seed: 10, leiterX: 8, d: 2.4 });
  kiste(h, 66, 5, 28, 20, 60);
  seilrolle(h, -62, 3, 9, 61);
  sandfuss(h, -108, 108, 62);
  return h;
}

export const schreinbau = [bild('gebaeude-nil/schrein', D, { stand: schrein }), bild('gebaeude-paper/geruest-schrein', D, { stand: baustelle })];
