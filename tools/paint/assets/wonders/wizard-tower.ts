// Zauberturm (B-1418): krummer Turm mit Erker und Sternenhut. Das Fernrohr ist ein eigenes Blatt: ruhend nach oben, oder nach links oder rechts gerichtet
// zu der Seite, aus der die nächste Welle kommt; den Lichtstrahl dazu zeichnet das Spiel.
import { fbm, glied, kurve, type Gl, type RGB } from '../../core';
import { kristall } from '../shared/build/crystals';
import { efeu } from '../shared/build/greenery';
import { wand } from '../shared/build/masonry';
import { GOLD, stimme } from '../shared/build/materials';
import { tuer } from '../shared/build/openings';
import { decke, kegel } from '../shared/build/roofs';
import { kiste } from '../houses/goods';
import { Haus } from '../houses/sheet';
import { balken } from '../houses/timber';
import { abschluss, lampe } from '../houses-britannien/home';
import { kreuzfenster, masswerk } from '../houses-britannien/parts';
import { ART, EICHE, EICHE_ALT, WAID } from '../houses-britannien/stuffs';
import { spirale } from '../things-worlds/carving';
import { bild, geruest, schaden } from './common';

const D = 1.1, BREIT = 200, HOCH = 420, OBEN = -300, { stoff } = ART[4];
/** Drehpunkt des Fernrohrs auf dem Erker. */
const ROHR: [number, number] = [-74, -320];
const mitte = (v: number) => Math.sin(v * 3.3) * 13 - 2, halb = (v: number) => 46 - 20 * v + 12 * Math.max(0, v - 0.72) * 3;

function schaft(h: Haus, trommeln: number): void {
  for (let i = 0; i < trommeln; i++) { const v = i / 7, x = mitte(v), w = halb(v), o = -40 - i * 38; wand(h, { x0: x - w, x1: x + w, oben: o, unten: i ? o + 39 : 4, stoff: { ...stoff, moosig: 0.6 - v * 0.5 }, seed: 5 + i, rund: true, dicht: 0.95, anlauf: 2 }); if (i % 2) h.form(glied([[x - w - 2, o + 1, 2.6], [x, o + 6, 2.8], [x + w + 2, o + 1, 2.6]]), { f: stimme(stoff.mauer, 0.5), rund: 2, ao: 0.6, aoR: 4 }); }
}

function stube(h: Haus): void {
  h.form([[-42, -262], [-54, -280], [54, -280], [42, -262]], { f: stimme(EICHE, 0), rund: 8, ao: 0.7, aoR: 7 });
  h.form([[-54, -278], [-54, OBEN - 14], [54, OBEN - 14], [54, -278]], { f: (x, y) => stimme(ART[4].fach, (fbm(x / 12, y / 9, 3, 6) - 0.5) * 1.4 - 0.2), rund: 14, ao: 0.6, aoR: 6 });
  for (const x of [-53, -26, 0, 26, 53]) balken(h, [x, -279, x, OBEN - 14], 2.6, 20 + x, EICHE);
  for (const x of [-40, -13, 13, 40]) kreuzfenster(h, 4, x, -284, 8, 24, 1.1);
  for (const y of [-279, OBEN - 13]) balken(h, [-58, y, 58, y], 3, 30 - y, EICHE);
}

function erker(h: Haus): void {
  balken(h, [-52, -262, -88, -286], 3, 40, EICHE);
  balken(h, [-50, -288, -94, -288], 3.2, 41, EICHE);
  for (const x of [-92, -78, -64]) balken(h, [x, -288, x, -304], 1.6, 42 + x, EICHE_ALT);
  balken(h, [-95, -304, -56, -304], 1.8, 45, EICHE_ALT);
  for (const q of [-7, 7]) h.strich([[ROHR[0], ROHR[1], 1.3], [ROHR[0] + q, -290, 1.3]], stimme(EICHE, 0.3));
}

function hut(h: Haus): void {
  h.dunkle([[-54, OBEN - 14], [54, OBEN - 14], [54, OBEN - 2], [-54, OBEN - 2]], 0.5, 6);
  const dach = { ...stoff, dach: { g: [0.24, 0.24, 0.44] as RGB, d: [0.11, 0.1, 0.24] as RGB, h: [0.42, 0.44, 0.68] as RGB } };
  decke(h, kegel({ x: 0, y: OBEN - 8, r: 68, h: 92, schwung: 0.16 }), dach, 50);
  h.form(kurve([[-9, -382, 1], [2, -402], [20, -408], [31, -400, 1], [18, -398], [10, -380, 1]], true, 6), { f: stimme(dach.dach, 0.1), rund: 5, ao: 0.6, aoR: 4 });
  h.strich(Array.from({ length: 25 }, (_v, i): Gl => [Math.cos(i * 0.2618) * 74, -358 + Math.sin(i * 0.2618) * 16 - Math.cos(i * 0.2618) * 9, 1.2]), stimme(GOLD, 0.3), { glanz: 0.8, a: 0.95 });
  for (const [x, y, r] of [[70, -370, 7], [-54, -362, 5], [34, -343, 4]]) { h.form(Array.from({ length: 10 }, (_v, i): [number, number] => { const w = i * 0.6283 - 1.57, q = i % 2 ? r * 0.45 : r; return [x + Math.cos(w) * q, y + Math.sin(w) * q]; }), { f: [1, 0.9, 0.6], rund: 1.5, glanz: 1 }).leuchte([1, 0.82, 0.42]); h.licht(x, y, 34, 0.4, undefined, [1, 0.85, 0.5]); }
}

function turm(): Haus {
  const h = new Haus(BREIT, HOCH);
  schaft(h, 7);
  tuer(h, { x: -4, y: 2, w: 15, h: 52, art: 'spitz', stoff, seed: 9 });
  for (const [x, y, w] of [[13, -98, 7], [-4, -150, 6.4], [11, -200, 6]] as const) masswerk(h, 4, x, y, w, 26, 1.1);
  efeu(h, { x: -42, y: 2, hoch: 150, breit: 26, zug: 12, n: 190, seed: 11 });
  stube(h);
  erker(h);
  hut(h);
  kristall(h, { x: 58, y: 4, h: 44, b: 9, seed: 60, neig: 0.14, k: 0.9 });
  kristall(h, { x: 70, y: 4, h: 26, b: 6, seed: 62, neig: 0.3, k: 0.8 });
  spirale(h, { x: 28, y: -40, r: 9, f: WAID, d: 1.3 });
  lampe(h, 4, -52, -60, 'licht', 1.2, 76);
  balken(h, [-42, -78, -54, -78], 2, 65, EICHE);
  abschluss(h, 1, { gras: [-80, 80], seed: 75 });
  h.merke('rohr', ...ROHR);
  return h;
}

/** Messingrohr aus drei Auszügen; `w` = Winkel der Blickrichtung (0 = rechts, −π/2 = oben), `an` lässt die Linse glühen. */
function fernrohr(w: number, an: boolean): Haus {
  const h = new Haus(BREIT, HOCH), c = Math.cos(w), s = Math.sin(w), P = (u: number): [number, number] => [ROHR[0] + c * u, ROHR[1] + s * u];
  for (const [i, [a, b, d]] of ([[-24, -4, 2.8], [-6, 18, 4.2], [16, 42, 6]] as const).entries()) h.form(glied([[...P(a), d], [...P(b), d]]), { f: stimme(GOLD, i * 0.2 - 0.3), rund: d * 0.8, glanz: 0.8, ao: 0.5, aoR: 3 });
  for (const [u, d] of [[-4, 5], [17, 6.6], [42, 7.4]]) { const [x, y] = P(u); h.strich([[x - s * d, y + c * d, 1.6], [x + s * d, y - c * d, 1.6]], stimme(GOLD, 0.9), { glanz: 0.8 }); }
  const [x, y] = P(44);
  h.strich([[x - s * 5.4, y + c * 5.4, 2], [x + s * 5.4, y - c * 5.4, 2]], [0.6, 0.9, 1], { glanz: 1 });
  if (an) { h.leuchte([0.5, 0.85, 1], 1.4); h.licht(x, y, 40, 0.7, undefined, [0.6, 0.85, 1]); }
  h.merke('linse', x, y);
  return h;
}

function baustelle(): Haus {
  const h = new Haus(BREIT, HOCH);
  schaft(h, 5);
  for (const x of [-26, 26]) balken(h, [x, -226, x * 1.7, -306], 2.6, 20 + x, EICHE);
  balken(h, [-50, -282, 50, -282], 3, 31, EICHE);
  geruest(h, { x0: -66, x1: 66, hoch: 318, lagen: [70, 142, 212, 284], seed: 40, leiterX: -10 });
  kiste(h, 56, 5, 28, 21, 60);
  abschluss(h, 1, { gras: [-80, 80], seed: 75 });
  return h;
}

export const zauberbau = [
  bild('gebaeude-paper/zauberturm', D, { stand: turm }),
  bild('gebaeude-paper/geruest-zauberturm', D, { stand: baustelle }),
  bild('objekte/zauberturm-fernrohr', D, { stand: () => fernrohr(-1.95, false), links: () => fernrohr(-2.72, true), rechts: () => fernrohr(-0.42, true) }),
  ...schaden('zauberturm', { breit: 180, hoch: 380, dichte: D, bruch: '#d6d0ba', holz: true, stellen: [
    { ab: 1, art: 'riss', x: 26, y: -190, b: 2.8, h: 60, w: 1.4 }, { ab: 1, art: 'loch', x: -26, y: -332, b: 13, h: 11 }, { ab: 1, art: 'riss', x: 20, y: -70, b: 2.8, h: 54, w: 1.7 },
    { ab: 2, art: 'loch', x: -20, y: -186, b: 12, h: 13 }, { ab: 2, art: 'loch', x: 34, y: -330, b: 15, h: 12 }, { ab: 2, art: 'loch', x: 30, y: -84, b: 12, h: 12 },
    { ab: 3, art: 'loch', x: 0, y: -350, b: 17, h: 15 }, { ab: 3, art: 'russ', x: 2, y: -360, b: 14, h: 38 }, { ab: 3, art: 'loch', x: -26, y: -112, b: 15, h: 15 }, { ab: 3, art: 'russ', x: -20, y: -196, b: 12, h: 38 }, { ab: 3, art: 'riss', x: 0, y: -262, b: 3, h: 60, w: 1.5 },
  ] }),
];
