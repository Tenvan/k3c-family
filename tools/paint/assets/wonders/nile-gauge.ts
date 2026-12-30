// Nilpegel (B-1418): schmaler Treppenschacht im Schnitt mit Messsäule unter einem Baldachin. Wasserstand und Zeiger sind eigene Blätter: n0 = Flut steht bevor
// (Wasser oben), n6 = noch sechs Nächte oder mehr, `leer` ohne angekündigte Flut. Dazu die Garben der reichen Ernte.
import { fbm, glied, kurve, zufall, type Pt } from '../../core';
import { GOLD, stimme, STROH, type Ton } from '../shared/build/materials';
import { kiste, seilrolle } from '../houses/goods';
import { Haus } from '../houses/sheet';
import { saeule } from '../houses-nil/columns';
import { korb, krug, stoff } from '../houses-nil/home';
import { boeschung, fluegelsonne, hohlkehle, sandfuss } from '../houses-nil/parts';
import { LAPIS, OCKER, OCKERROT } from '../houses-nil/stuffs';
import { bild, geruest, schaden } from './common';

const D = 1.05, B = 58, OBEN = -118, SAEULE = 26, st = stoff(3);
const NASS: Ton = { g: [0.14, 0.42, 0.47], d: [0.05, 0.16, 0.21], h: [0.5, 0.82, 0.82] };
/** Höhe des Wassers bei n Nächten bis zur Flut. */
const pegel = (n: number) => -84 + n * 11.6;

/** Offener Schacht mit Stufen; links hinab zum Grund. */
function schacht(h: Haus): void {
  h.form([[-B - 6, 4], [-B - 6, OBEN], [B + 6, OBEN], [B + 6, 4]], { f: (x, y) => stimme(st.mauer, -0.82 + (fbm(x / 12, y / 6, 3, 5) - 0.5) * 0.9 - (Math.abs(((y / 13) % 1) + 0.5) < 0.06 ? 0.3 : 0)), rund: 4, lk: 0.6, ao: 0.6, aoR: 8 });
  for (let i = 0; i < 7; i++) boeschung(h, { x0: -B - 6, x1: 0 - i * 8.4, oben: -16 - i * 12, unten: -3 - i * 12, stoff: st, seed: 20 + i, stab: false, dunkel: 0.25 - i * 0.02 });
}

function messsaeule(h: Haus): void {
  saeule(h, { x: SAEULE, y0: 3, y1: OBEN + 4, d: 11, stoff: st, seed: 30, kopf: 'dolde' });
  for (let i = 0; i < 9; i++) h.strich([[SAEULE - 9, pegel(i - 1), 1.1], [SAEULE + (i % 2 ? 1 : 9), pegel(i - 1) + 0.6, 1.1]], i % 2 ? LAPIS.d : OCKERROT.g);
}

function baldachin(h: Haus): void {
  for (const x of [-B - 3, B + 3]) saeule(h, { x, y0: 2, y1: OBEN + 2, d: 5.6, stoff: st, seed: 40 + x });
  boeschung(h, { x0: -B - 11, x1: B + 11, oben: OBEN - 10, unten: OBEN + 3, stoff: st, seed: 44, stab: false });
  hohlkehle(h, { x0: -B - 9, x1: B + 9, y: OBEN - 10, h: 12, stoff: st });
  h.form([[-46, OBEN - 24], [0, OBEN - 86], [46, OBEN - 24]], { f: (x, y) => stimme(st.mauer, (fbm(x / 12, y / 8, 2, 5) - 0.4) - (Math.abs(((y / 9) % 1) + 0.5) < 0.09 ? 0.6 : 0)), rund: 4, ao: 0.5, aoR: 5 });
  h.form([[-14, OBEN - 70], [0, OBEN - 89], [14, OBEN - 70]], { f: GOLD.g, rund: 2, glanz: 0.7 });
  fluegelsonne(h, 0, OBEN - 3, 34, st);
}

function nilpegel(): Haus {
  const h = new Haus(170, 222);
  schacht(h);
  messsaeule(h);
  baldachin(h);
  // Öllampe am Eingang der Treppe
  h.form(kurve([[-41, -92, 1], [-27, -92, 1], [-31, -86], [-37, -86]], true, 4), { f: GOLD.g, rund: 2, glanz: 0.6, ao: 0.5, aoR: 2 });
  h.form(kurve([[-37, -92, 1], [-35, -99], [-33, -106, 1], [-31, -98], [-31, -92, 1]], true, 4), { f: [0.8, 0.36, 0.1], rund: 2 }).leuchte([1, 0.6, 0.2]);
  h.licht(-34, -98, 86, 0.6, 'licht');
  krug(h, -58, 5, 8, 26, 50);
  krug(h, 62, 5, 7, 20, 51, OCKER);
  sandfuss(h, -46, 46, 52);
  h.merke('wasser', 0, -30);
  return h;
}

/** Wasser im Schacht bis zum Pegel, darauf Lichtreflexe; der goldene Zeiger an der Säule steht auf seiner Höhe. */
function wasser(n: number, zeiger: boolean): Haus {
  const h = new Haus(170, 222), y0 = pegel(n), r = zufall(n + 3), welle = (x: number) => y0 + Math.sin(x / 7 + n) * 1.1;
  const rand: Pt[] = Array.from({ length: 13 }, (_v, i) => { const x = -B + (i / 12) * 2 * B; return [x, welle(x), 1]; });
  h.form(kurve([...rand, [B, 5, 1], [-B, 5, 1]], true, 2), { f: (x, y) => stimme(NASS, (fbm(x / 9, y / 2.4, 2, 4) - 0.45) * 1.7 - Math.min(1, (y - y0) / 90)), rund: 2, glanz: 0.8, ao: 0, a: 0.74, win: 0 }).leuchte((x, y) => { const k = (0.34 + 0.3 * fbm(x / 9, y / 3, 2, 4)) * Math.max(0.25, 1 - (y - y0) / 60); return [0.1 * k, 0.6 * k, 0.64 * k]; });
  h.strich(rand.map(([x, y]) => [x, y, 1.3]), [0.78, 0.96, 0.95], { a: 0.9, glanz: 0.8 });
  for (let i = 0; i < 9; i++) { const x = (r() - 0.5) * B * 1.7, y = y0 + 4 + r() * Math.max(3, 0 - y0), l = 4 + r() * 9; if (y < 3) h.strich([[x - l, y, 0.3], [x, y + 0.5, 0.9], [x + l, y, 0.3]], [0.6, 0.9, 0.9], { a: 0.5 }); }
  if (!zeiger) return h;
  h.strich([[SAEULE - 12, y0, 1.8], [SAEULE + 12, y0, 1.8]], GOLD.h, { glanz: 0.8 });
  h.form(kurve([[SAEULE + 12, y0, 1], [SAEULE + 24, y0 - 8, 1], [SAEULE + 21, y0, 1], [SAEULE + 24, y0 + 8, 1]], true, 3), { f: GOLD.h, rund: 2, glanz: 0.8, ao: 0.4, aoR: 2 }).leuchte([1, 0.7, 0.24], 0.9);
  h.licht(SAEULE + 17, y0, 40, 0.4, undefined, [1, 0.75, 0.35]);
  return h;
}

/** Korngarbe mit Band. */
function garbe(h: Haus, x: number, hoch: number, neig: number, seed: number): void {
  const r = zufall(seed), P = (u: number, v: number): [number, number] => [x + u * (6 + Math.abs(v - 0.42) * 15) + neig * v * hoch, 5 - v * hoch];
  h.form(glied([[...P(0, 0), 7], [...P(0, 0.42), 4.6], [...P(0, 0.9), 9]], 5), { f: stimme(STROH, -0.35), rund: 6, ao: 0.6, aoR: 4 });
  for (let i = 0; i < 46; i++) { const u = (r() - 0.5) * 2; h.strich([[...P(u, 0.02), 0.6], [...P(u * 0.9, 0.42), 0.6], [...P(u, 0.78 + r() * 0.12), 0.6]], stimme(STROH, (r() - 0.4) * 1.6), { ao: 0.2, aoR: 1 }); }
  for (let i = 0; i < 24; i++) { const u = (r() - 0.5) * 2.2, v = 0.82 + r() * 0.16, [a, b] = P(u, v); h.form(glied([[a, b + 3, 0.8], [a + u, b - 1, 2], [a + u * 2.2, b - 6, 0.4]], 3), { f: stimme(OCKER, (r() - 0.3) * 1.4), rund: 1.6, ao: 0.4, aoR: 1.4 }); }
  h.strich([[...P(-1, 0.42), 1.6], [...P(1, 0.44), 1.6]], OCKERROT.g, { ao: 0.5, aoR: 2 });
}

/** Zeichen der reichen Ernte: Garben und volle Körbe zu beiden Seiten. */
function ernte(): Haus {
  const h = new Haus(170, 222);
  garbe(h, -52, 52, -0.1, 3);
  garbe(h, -34, 44, 0.12, 5);
  garbe(h, 56, 50, 0.1, 7);
  korb(h, -44, 6, 12, 13, 9, OCKER);
  korb(h, 42, 6, 12, 13, 11, STROH);
  return h;
}

function baustelle(): Haus {
  const h = new Haus(170, 222);
  schacht(h);
  saeule(h, { x: SAEULE, y0: 3, y1: -70, d: 11, stoff: st, seed: 30, kopf: 'knospe' });
  geruest(h, { x0: -B - 4, x1: B + 4, hoch: 158, lagen: [58, 116], seed: 10, leiterX: -20, d: 2.4 });
  kiste(h, 50, 5, 24, 18, 60);
  seilrolle(h, -46, 2, 8, 61);
  sandfuss(h, -46, 46, 52);
  return h;
}

const STAENDE = [0, 1, 2, 3, 4, 5, 6];

export const pegelbau = [
  bild('gebaeude-paper/nilpegel', D, { stand: nilpegel }),
  bild('gebaeude-paper/geruest-nilpegel', D, { stand: baustelle }),
  bild('objekte/nilpegel-wasser', D, { ...Object.fromEntries(STAENDE.map((n) => [`n${n}`, () => wasser(n, true)])), leer: () => wasser(6, false) }),
  bild('objekte/nilpegel-ernte', D, { stand: ernte }),
  ...schaden('nilpegel', { breit: 160, hoch: 214, dichte: D, bruch: '#ecd29c', stellen: [
    { ab: 1, art: 'riss', x: 20, y: -166, b: 2.4, h: 36, w: 1.3 }, { ab: 1, art: 'loch', x: -46, y: -126, b: 10, h: 7 },
    { ab: 2, art: 'loch', x: 50, y: -130, b: 12, h: 9 }, { ab: 2, art: 'riss', x: 62, y: -96, b: 2.4, h: 54 }, { ab: 2, art: 'riss', x: SAEULE, y: -70, b: 2.6, h: 44, w: 1.7 },
    { ab: 3, art: 'loch', x: -10, y: -162, b: 14, h: 15 }, { ab: 3, art: 'russ', x: -8, y: -170, b: 11, h: 28 }, { ab: 3, art: 'loch', x: -42, y: -30, b: 13, h: 11 }, { ab: 3, art: 'riss', x: -61, y: -100, b: 2.4, h: 60, w: 1.5 },
  ] }),
];
