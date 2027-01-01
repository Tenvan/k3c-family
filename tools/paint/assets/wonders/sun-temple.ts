// Sonnentempel (B-1418): Pylone dicht um einen offenen Hof, darüber der Obelisk mit Sonnenrad. Im Bau ist das Gold stumpf; die Glut des gespeicherten
// Lichts liegt als eigenes Blatt darüber, das Spiel blendet es mit der Ladung ein.
import { fbm, glied, klemme, kurve } from '../../core';
import { banner } from '../shared/build/cloth';
import { FENSTERLICHT, GOLD, stimme } from '../shared/build/materials';
import { kiste, seilrolle } from '../houses/goods';
import { Haus } from '../houses/sheet';
import { balken } from '../houses/timber';
import { koenigsbild, saeule, schrift } from '../houses-nil/columns';
import { block, stoff } from '../houses-nil/home';
import { boeschung, durchgang, hohlkehle, sandfuss } from '../houses-nil/parts';
import { OCKER, PALMHOLZ } from '../houses-nil/stuffs';
import { bild, geruest, schaden } from './common';

const D = 1.1, BREIT = 270, HOCH = 420, SPITZE = -372, st = stoff(5);

function pylone(h: Haus, oben: number): void {
  for (const q of [-1, 1] as const) {
    block(h, { x0: q > 0 ? 72 : -118, x1: q > 0 ? 118 : -72, oben, st, seed: 10 + q, dunkel: 0.05 });
    if (oben < -100) koenigsbild(h, q * 95, -12, 82, q > 0 ? -1 : 1, true, st.mauer.g);
  }
}

function hof(h: Haus): void {
  h.form([[-72, 3], [-72, -96], [72, -96], [72, 3]], { f: stimme(st.mauer, -0.85), rund: 4, lk: 0.55, ao: 0.4, aoR: 7 }).leuchte((x, y) => { const k = klemme(1 - Math.hypot(x / 74, (y + 40) / 80)) * 0.6; return [FENSTERLICHT[0] * k, FENSTERLICHT[1] * k * 0.8, FENSTERLICHT[2] * k * 0.6]; });
  for (const x of [-64, -40, 40, 64]) saeule(h, { x, y0: 2, y1: -96, d: 6.4, stoff: st, seed: 20 + x });
  boeschung(h, { x0: -74, x1: 74, oben: -106, unten: -95, stoff: st, seed: 24, stab: false });
  hohlkehle(h, { x0: -74, x1: 74, y: -106, h: 13, stoff: st });
}

const stufen = (h: Haus) => { for (const [w, y] of [[50, -122], [39, -138], [29, -154]] as const) boeschung(h, { x0: -w, x1: w, oben: y - 14, unten: y, stoff: st, seed: 30 + w, anlauf: 3 }); };
const nadel = (h: Haus, oben: number) => { const k = (-168 - oben) / 184; h.form([[-17, -168], [-17 + 6 * k, oben], [17 - 6 * k, oben], [17, -168]], { f: (x, y) => stimme(stoff(4).mauer, (fbm(x / 8, y / 20, 3, 4) - 0.5) * 1.3 + 0.15), rund: 4, ao: 0.6, aoR: 5 }); };

/** Goldspitze, Strahlen und Schrift; `glut` malt sie glühend für das Blatt der Ladung. */
function krone(h: Haus, glut: boolean): void {
  const f = glut ? GOLD.h : stimme(GOLD, -0.25);
  schrift(h, 0, -336, 11, 5.6, 5, glut ? [1, 0.86, 0.5] : OCKER.g);
  h.form([[-12, -352], [0, -388], [12, -352]], { f, rund: 2.4, glanz: 0.9, ao: glut ? 0 : 0.4, aoR: 3 });
  if (glut) h.leuchte([1, 0.78, 0.34], 1.2);
  for (let i = 0; i < 12; i++) {
    const w = i * 0.5236, a = 26, e = i % 2 ? 44 : 34;
    h.form(glied([[Math.cos(w) * a, SPITZE + Math.sin(w) * a, 1.6], [Math.cos(w) * e, SPITZE + Math.sin(w) * e, 0.3]]), { f, rund: 1.4, glanz: 0.8 });
    if (glut) h.leuchte([0.95, 0.62, 0.2], 1);
  }
}

function feuerschale(h: Haus, x: number, name?: string): void {
  balken(h, [x, 3, x, -40], 2.4, 60 + x, PALMHOLZ);
  h.form(kurve([[x - 10, -40, 1], [x + 10, -40, 1], [x + 5, -32], [x - 5, -32]], true, 4), { f: GOLD.g, rund: 3, glanz: 0.7 });
  h.form(kurve([[x - 7, -40, 1], [x - 4, -50], [x, -61, 1], [x + 5, -49], [x + 7, -40, 1]], true, 5), { f: [0.8, 0.36, 0.1], rund: 2 }).leuchte([1, 0.6, 0.2], 1);
  h.licht(x, -50, 70, 0.7, name);
}

function tempel(): Haus {
  const h = new Haus(BREIT, HOCH);
  pylone(h, -116);
  hof(h);
  durchgang(h, 0, 18, 82, 1);
  stufen(h);
  nadel(h, -352);
  krone(h, false);
  feuerschale(h, -26, 'licht');
  feuerschale(h, 26, 'licht2');
  for (const q of [-1, 1]) banner(h, { x: q * 111, y: -92, w: 8, h: 42, seed: 7 + q, stange: false });
  sandfuss(h, -112, 112, 62);
  h.merke('spitze', 0, SPITZE);
  return h;
}

/** Ladung: glühende Spitze, Strahlen und Schrift samt Schein, bei voller Deckkraft randvoll. */
function glut(): Haus {
  const h = new Haus(BREIT, HOCH);
  // Das Licht läuft von der Spitze am Obelisken hinab
  h.form([[-17, -168], [-11, -352], [11, -352], [17, -168]], { f: [1, 0.82, 0.5], rund: 3, ao: 0, a: 0.35 }).leuchte((_x, y) => { const k = klemme((-y - 168) / 184) ** 1.6; return [0.9 * k, 0.5 * k, 0.16 * k]; }, 1.6);
  krone(h, true);
  h.licht(0, -370, 60, 1.2, undefined, [1, 0.8, 0.4]);
  return h;
}

function baustelle(): Haus {
  const h = new Haus(BREIT, HOCH);
  pylone(h, -74);
  hof(h);
  stufen(h);
  nadel(h, -262);
  geruest(h, { x0: -44, x1: 44, hoch: 312, lagen: [178, 234, 288], seed: 10, leiterX: 14 });
  for (const q of [-1, 1]) geruest(h, { x0: q * 95 - 24, x1: q * 95 + 24, hoch: 128, lagen: [50, 104], seed: 140 + q * 30, leiterX: q * 95 - 8 });
  kiste(h, 30, 5, 30, 22, 60);
  seilrolle(h, -28, 2, 9, 61);
  sandfuss(h, -112, 112, 62);
  return h;
}

export const tempelbau = [
  bild('gebaeude-paper/sonnentempel', D, { stand: tempel }),
  bild('gebaeude-paper/geruest-sonnentempel', D, { stand: baustelle }),
  bild('objekte/sonnentempel-glut', D, { stand: glut }),
  ...schaden('sonnentempel', { breit: 262, hoch: 400, dichte: D, bruch: '#fbf3de', stellen: [
    { ab: 1, art: 'riss', x: -2, y: -300, b: 2.6, h: 62, w: 1.4 }, { ab: 1, art: 'loch', x: 98, y: -98, b: 12, h: 10 }, { ab: 1, art: 'riss', x: -96, y: -96, b: 2.6, h: 60, w: 1.7 },
    { ab: 2, art: 'loch', x: -104, y: -50, b: 14, h: 15 }, { ab: 2, art: 'riss', x: 30, y: -140, b: 2.8, h: 48, w: 1.1 }, { ab: 2, art: 'loch', x: 8, y: -214, b: 8, h: 11 }, { ab: 2, art: 'loch', x: -40, y: -110, b: 13, h: 8 },
    { ab: 3, art: 'loch', x: 86, y: -28, b: 17, h: 16 }, { ab: 3, art: 'russ', x: -100, y: -62, b: 14, h: 44 }, { ab: 3, art: 'russ', x: 90, y: -42, b: 13, h: 46 }, { ab: 3, art: 'loch', x: 30, y: -146, b: 13, h: 8 }, { ab: 3, art: 'riss', x: 4, y: -268, b: 3, h: 70, w: 1.8 },
  ] }),
];
