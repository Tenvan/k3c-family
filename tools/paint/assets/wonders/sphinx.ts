// Sphinx (B-1418): liegender Wächter mit Kopftuch, dichter gefasst als die Skizze. Die Augen sind ein eigenes Blatt: Sie glühen nur, wenn der Ruf bereit ist.
import { fbm, glied, klemme, kurve, type Gl, type Pt, type RGB } from '../../core';
import { banner } from '../shared/build/cloth';
import { GOLD, KUPFER, stimme } from '../shared/build/materials';
import { holzstoss, seilrolle } from '../houses/goods';
import { Haus } from '../houses/sheet';
import { schrift } from '../houses-nil/columns';
import { stoff } from '../houses-nil/home';
import { boeschung, hohlkehle, sandfuss } from '../houses-nil/parts';
import { LAPIS, OCKER, OCKERROT, TUERKIS } from '../houses-nil/stuffs';
import { bild, geruest, schaden } from './common';

const D = 1.1, S = 122;
/** Rumpf und Pranken sind gestaucht, der Kopf bleibt groß: Bei 5 Units Breite fehlt der Bau viel seltener als bei 6. */
const X = (x: number) => (x < 44 ? -2 - (44 - x) * 0.51 : x < 136 ? x - 46 : 90 + (x - 136) * 0.6);
const q = (p: Pt[]): Pt[] => p.map(([x, y, e]) => [X(x), y, e] as Pt), g = (p: Gl[]): Gl[] => p.map(([x, y, w]) => [X(x), y, w] as Gl);
const st = stoff(3), s = st.mauer;
const fell = (k: number) => (x: number, y: number): RGB => stimme(s, (fbm(x / 22, y / 14, 3, 7) - 0.5) * 1.5 + (Math.abs(((y / 17) % 1) + 0.5) < 0.05 ? -0.6 : 0) + k);
const f = (h: Haus, p: Pt[], k = 0, rund = 12) => h.form(kurve(q(p), true, 8), { f: fell(k), rund, ao: 0.6, aoR: 8, win: 0 });
const AUGE = kurve(q([[107, -194], [118, -201], [129, -194], [118, -190]]), true, 5);

function sockel(h: Haus): void {
  boeschung(h, { x0: -S + 6, x1: S - 6, oben: -34, stoff: st, seed: 5, anlauf: 5 });
  hohlkehle(h, { x0: -S + 6, x1: S - 6, y: -34, h: 11, stoff: st });
  for (let i = 0; i < 7; i++) schrift(h, -96 + i * 32, -17, 1, 7, i + 2);
}

function rumpf(h: Haus): void {
  h.form(glied(g([[-166, -62, 6], [-184, -84, 5], [-178, -112, 5], [-156, -118, 6]]), 8), { f: fell(-0.1), rund: 5, ao: 0.5, aoR: 5 });
  f(h, [[-172, -48, 1], [-174, -88], [-140, -128], [-60, -134], [30, -146], [80, -154], [96, -90], [94, -48, 1]], 0, 22);
  f(h, [[-172, -48, 1], [-168, -84], [-136, -112], [-92, -98], [-72, -66], [-64, -48, 1]], 0.12, 14);
  f(h, [[-112, -48, 1], [-108, -60], [-50, -63], [-26, -56], [-24, -48, 1]], 0.2, 7);
  f(h, [[44, -48, 1], [40, -92], [72, -112], [98, -84], [170, -74], [184, -62], [184, -48, 1]], 0.15, 10);
  for (const x of [168, 175, 181]) h.strich([[X(x), -62, 1], [X(x + 2), -50, 1]], stimme(s, -0.9));
}

function kopf(h: Haus, bemalt: boolean): void {
  const tuch: Pt[] = [[36, -132, 1], [30, -176], [44, -224], [82, -238], [114, -226], [122, -198, 1], [104, -190], [100, -160], [94, -122, 1], [64, -126]];
  h.form(kurve(q(tuch), true, 8), { f: (x, y) => stimme(!bemalt ? s : Math.floor((y + (x - 34) * 0.25) / 8) % 2 ? LAPIS : OCKER, (fbm(x / 9, y / 9, 2, 3) - 0.5) * 1.1 - 0.1), rund: 14, ao: 0.6, aoR: 7 });
  f(h, [[84, -218, 1], [120, -222], [130, -206], [130, -196], [139, -182], [131, -176], [132, -166], [122, -156], [98, -158], [88, -182]], 0.35, 9);
  if (!bemalt) return;
  h.form(glied(g([[118, -156, 5], [120, -138, 4], [124, -124, 2.6]])), { f: (_x, y) => stimme(OCKER, Math.sin(y * 1.1) * 0.6), rund: 3.6, ao: 0.5, aoR: 3 });
  h.form(glied(g([[86, -222, 3.4], [110, -228, 3.6], [130, -214, 3]])), { f: GOLD.g, rund: 2.6, glanz: 0.7, ao: 0.4, aoR: 2 });
  h.form(glied(g([[124, -222, 3], [134, -236, 3], [128, -248, 3.4], [136, -254, 1.6]]), 6), { f: GOLD.h, rund: 2.6, glanz: 0.8, ao: 0.5, aoR: 3 });
  h.form(AUGE, { f: [0.1, 0.14, 0.18], rund: 1.6, ao: 0.4, aoR: 2 });
  h.strich(g([[104, -202, 1.3], [116, -207, 1.6], [130, -201, 1.1]]), LAPIS.d).strich(g([[124, -169, 1], [133, -169, 0.8]]), stimme(s, -1));
  for (let i = 0; i < 4; i++) h.form(glied(g([[54 + i * 2, -124 + i * 7, 3], [78, -112 + i * 7, 3.2], [98 - i, -120 + i * 7, 3]])), { f: stimme([LAPIS, OCKERROT, TUERKIS, OCKER][i], 0.1), rund: 2.2, ao: 0.4, aoR: 2 });
}

function sphinx(): Haus {
  const h = new Haus(276, 262);
  sockel(h);
  rumpf(h);
  kopf(h, true);
  banner(h, { x: -50, y: -96, w: 14, h: 40, seed: 5, stange: false });
  // Feuerschalen auf dem Sockel halten den Bau nachts lesbar
  for (const x of [-100, 26]) {
    h.form(kurve([[x - 8, -58, 1], [x + 8, -58, 1], [x + 4, -50], [x - 4, -50]], true, 4), { f: KUPFER.d, rund: 3, glanz: 0.6, ao: 0.7, aoR: 4 });
    h.form(kurve([[x - 5, -58, 1], [x - 3, -66], [x, -75, 1], [x + 4, -65], [x + 5, -58, 1]], true, 5), { f: [0.8, 0.36, 0.1], rund: 2 }).leuchte([1, 0.6, 0.2], 1);
    h.licht(x, -66, 76, 0.55, x < 0 ? 'licht' : undefined);
  }
  sandfuss(h, -S + 4, S - 4, 9);
  h.merke('maul', X(134), -172);
  return h;
}

/** Glühende Augen mit Schein auf Gesicht und Kopftuch. */
function blick(): Haus {
  const h = new Haus(276, 262);
  h.form(AUGE, { f: [0.62, 0.95, 1], rund: 1.6, ao: 0, lk: 1 }).leuchte([0.5, 1, 1], 1.4);
  h.strich(g([[108, -196, 1.4], [92, -200, 0.9], [76, -207, 0.2]]), [0.5, 0.9, 1], { a: 0.8 }).leuchte([0.3, 0.8, 0.9], 0.8);
  return h;
}

function baustelle(): Haus {
  const h = new Haus(276, 262);
  sockel(h);
  rumpf(h);
  h.form(kurve([[X(58), -132, 1], [X(60), -192, 1], [X(78), -206, 1], [X(112), -200, 1], [X(116), -160, 1], [X(98), -128, 1]], true, 3), { f: fell(0.3), rund: 6, ao: 0.6, aoR: 7 });
  for (const x of [68, 86, 102]) h.strich([[X(x), -198, 0.8], [X(x) + 1, -134, 0.8]], OCKERROT.g, { a: klemme(0.7) });
  geruest(h, { x0: -10, x1: 92, hoch: 246, lagen: [82, 150, 214], seed: 10, leiterX: 60 });
  geruest(h, { x0: -112, x1: -46, hoch: 168, lagen: [94, 146], seed: 130, leiterX: -80 });
  holzstoss(h, 102, 5, 4, 2, 5, 200);
  seilrolle(h, -30, 2, 9, 210);
  sandfuss(h, -S + 4, S - 4, 9);
  return h;
}

export const sphinxbau = [
  bild('gebaeude-paper/sphinx', D, { stand: sphinx }),
  bild('gebaeude-paper/geruest-sphinx', D, { stand: baustelle }),
  bild('objekte/sphinx-blick', D, { stand: blick }),
  ...schaden('sphinx', { breit: 270, hoch: 250, dichte: D, bruch: '#ecd29c', stellen: [
    { ab: 1, art: 'riss', x: -61, y: -122, b: 3, h: 58, w: 1.3 }, { ab: 1, art: 'loch', x: 90, y: -24, b: 13, h: 9 }, { ab: 1, art: 'riss', x: 16, y: -214, b: 2.2, h: 44, w: 1.9 },
    { ab: 2, art: 'loch', x: -84, y: -92, b: 16, h: 15 }, { ab: 2, art: 'riss', x: 8, y: -88, b: 3, h: 60, w: 0.9 }, { ab: 2, art: 'loch', x: 0, y: -176, b: 10, h: 13 },
    { ab: 3, art: 'loch', x: -30, y: -106, b: 20, h: 18 }, { ab: 3, art: 'loch', x: -44, y: -20, b: 19, h: 12 }, { ab: 3, art: 'russ', x: -28, y: -116, b: 15, h: 36 }, { ab: 3, art: 'riss', x: 76, y: -222, b: 2.6, h: 56, w: 1.7 },
  ] }),
];
