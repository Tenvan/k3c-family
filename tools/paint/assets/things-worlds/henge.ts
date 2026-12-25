// Der Steinkreis von Britannien: das Portal der Gegner als Tor aus zwei Menhiren mit Deckstein, dahinter die übrigen Steine des Rings.
// Maße, Fußpunkt und Öffnung sind die des Portals (things/portalStones.ts), damit Wirbel, Lampe und Treffer unverändert passen.
import { Blatt, fbm, glatt, glied, hex, klemme, mix3, zufall, type Gl, type RGB, type Stueck } from '../../core';
import { fertig, kippe, still, stueck, type Farbe, type P2 } from '../things/common';
import { brocken, riss } from '../things/rock';
import { spiralzug, zeichen } from './carving';

export const OEFFNUNG = { x: 0, y: -122, a: 60, h: 112 };
const G = hex('#7f8584'), D = hex('#454b52'), H = hex('#b3b7ad'), MOOS_D = hex('#3f5228'), MOOS_H = hex('#7d8a3e'), FLECHTE = hex('#b9a765'), WAID = hex('#4d86c4');

/** Verwitterter Blaustein: Flecken, senkrechte Wasserläufe, Flechten. */
const blaustein = (s: number, ton = 1): Farbe => (x, y) => {
  const n = fbm(x / 13 + s, y / 24, 4, 6 + s) - 0.5, korn = fbm(x / 3.2, y / 4, 2, s + 9) - 0.5, lauf = glatt(0.54, 0.74, fbm(x / 5, y / 90, 2, s + 4));
  const c = mix3(mix3(G, n > 0 ? H : D, klemme(Math.abs(n) * 2.7)), D, klemme(korn * 1.1 + lauf * 0.35)), f = glatt(0.66, 0.74, fbm(x / 9 + s * 3, y / 8, 3, s + 21));
  return mix3(c, FLECHTE, f * 0.38).map((q) => q * ton) as RGB;
};

/** Stein aus behauenen Flächen: Umriss, dann Seiten mit eigener Neigung. */
interface Menhir { seed: number; rand: P2[]; seiten: { p: P2[]; n: P2; ton: number }[]; moos: [number, number, number][] }
const TOR: Menhir[] = [
  { seed: 3, rand: [[-121, 7], [-124, -34], [-117, -78], [-119, -132], [-110, -188], [-112, -226], [-103, -252], [-70, -252], [-61, -226], [-66, -176], [-59, -128], [-64, -72], [-54, -26], [-56, 7]], seiten: [
    { p: [[-121, 7], [-124, -34], [-117, -78], [-119, -132], [-110, -188], [-112, -226], [-103, -252], [-95, -250], [-98, -190], [-104, -136], [-101, -82], [-107, -30], [-104, 7]], n: [-0.8, -0.12], ton: 0.9 },
    { p: [[-70, -252], [-61, -226], [-66, -176], [-59, -128], [-64, -72], [-54, -26], [-56, 7], [-71, 7], [-69, -30], [-77, -74], [-72, -130], [-79, -178], [-74, -228], [-78, -252]], n: [0.82, 0], ton: 0.62 },
    { p: [[-104, -136], [-88, -150], [-72, -130], [-77, -104], [-92, -92], [-102, -100]], n: [0.05, 0.62], ton: 0.7 },
    { p: [[-98, -190], [-84, -202], [-79, -178], [-88, -150], [-102, -160]], n: [-0.15, -0.6], ton: 1.22 },
    { p: [[-101, -40], [-84, -54], [-70, -34], [-80, -14], [-98, -18]], n: [0.1, -0.55], ton: 1.16 }], moos: [[-90, -246, 24], [-98, -6, 26], [-110, -140, 9]] },
  { seed: 8, rand: [[55, 7], [60, -38], [56, -92], [67, -140], [61, -196], [66, -252], [101, -252], [113, -222], [106, -170], [114, -120], [107, -66], [120, -28], [118, 7]], seiten: [
    { p: [[55, 7], [60, -38], [56, -92], [67, -140], [61, -196], [66, -252], [75, -252], [73, -198], [80, -142], [69, -94], [74, -36], [70, 7]], n: [-0.82, 0], ton: 0.66 },
    { p: [[101, -252], [113, -222], [106, -170], [114, -120], [107, -66], [120, -28], [118, 7], [104, 7], [105, -32], [95, -68], [100, -122], [93, -172], [99, -222], [92, -252]], n: [0.8, -0.12], ton: 0.98 },
    { p: [[69, -94], [82, -108], [97, -92], [95, -68], [80, -58], [71, -70]], n: [-0.08, -0.6], ton: 1.24 },
    { p: [[73, -198], [86, -214], [97, -196], [92, -172], [79, -164]], n: [0.05, 0.6], ton: 0.72 }], moos: [[86, -246, 22], [100, -4, 24], [64, -92, 9]] },
];
const DECKSTEIN: Menhir = { seed: 5, rand: [[-126, -243], [-132, -266], [-119, -290], [-84, -291], [-52, -300], [-8, -293], [38, -301], [82, -293], [118, -297], [131, -270], [124, -242], [88, -247], [40, -240], [-6, -246], [-52, -241], [-92, -247]], seiten: [
  { p: [[-119, -290], [-84, -291], [-52, -300], [-8, -293], [38, -301], [82, -293], [118, -297], [110, -282], [70, -286], [30, -281], [-14, -285], [-60, -280], [-110, -282]], n: [0, -0.85], ton: 1.24 },
  { p: [[-126, -243], [-92, -247], [-52, -241], [-6, -246], [40, -240], [88, -247], [124, -242], [116, -252], [70, -254], [24, -250], [-30, -255], [-80, -252], [-118, -253]], n: [0, 0.8], ton: 0.56 },
  { p: [[118, -297], [131, -270], [124, -242], [112, -252], [108, -280]], n: [0.75, 0], ton: 0.8 },
  { p: [[-119, -290], [-132, -266], [-126, -243], [-113, -253], [-110, -280]], n: [-0.75, 0], ton: 0.95 }], moos: [[-80, -289, 40], [34, -293, 36], [100, -290, 24], [-20, -244, 16]] };

/** Spiralen auf Pfeilern und Deckstein: x, y, Halbmesser, Drehsinn; sie glühen im Wirbelblatt mit. */
const SPIRALEN: [number, number, number, number][] = [[-86, -196, 9.5, 1], [-87, -52, 10, -1], [86, -200, 9.5, -1], [87, -122, 9, 1], [-22, -266, 8.5, 1], [22, -266, 8.5, -1], [0, -271, 5, 1]];
const STRICHE: P2[][] = [[[-88, -158], [-84, -148], [-88, -138]], [[-80, -158], [-76, -148], [-80, -138]], [[84, -168], [88, -158], [84, -148]], [[-60, -274], [-48, -266], [-60, -258]], [[60, -274], [48, -266], [60, -258]], [[-74, -274], [-62, -266], [-74, -258]], [[74, -274], [62, -266], [74, -258]]];
export const RITZUNG: Gl[][] = [...SPIRALEN.map(([x, y, r, dreh]) => spiralzug({ x, y, r, dreh, d: 1.25 })), ...STRICHE.map((z) => z.map(([x, y]): Gl => [x, y, 1.2]))];

/** Bricht gerade Kanten: jede wird mehrfach geteilt und springt um wenige Punkte, Ecken bleiben scharf. */
function bruchkante(p: P2[], seed: number, k: number): P2[] {
  const r = zufall(seed), o: P2[] = [];
  p.forEach(([x, y], i) => {
    const [u, v] = p[(i + 1) % p.length], l = Math.hypot(u - x, v - y), n = Math.max(1, Math.round(l / 11));
    o.push([x, y]);
    for (let j = 1; j < n; j++) { const t = (j + (r() - 0.5) * 0.6) / n, q = (r() - 0.5) * k; o.push([x + (u - x) * t - ((v - y) / l) * q, y + (v - y) * t + ((u - x) / l) * q]); }
  });
  return o;
}

function menhir(b: Blatt, m: Menhir): void {
  const f = blaustein(m.seed), r = zufall(m.seed), xs = m.rand.map((p) => p[0]), ys = m.rand.map((p) => p[1]), [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  b.form(bruchkante(m.rand, m.seed, 4.5), { f, rund: 7, ao: 0.6, aoR: 8, win: 1.5 });
  const ganz = b.letzte;
  for (const s of m.seiten) {
    b.letzte = ganz;
    b.form(bruchkante(s.p, m.seed + Math.round(s.p[0][0]), 4), { f: (x, y) => f(x, y).map((c) => c * s.ton) as RGB, rund: 3, ao: 0, nur: true, schnitt: true, win: 1.5 });
    kippe(b, ...s.n);
  }
  b.letzte = ganz;
  for (let i = 0; i < Math.round(((x1 - x0) * (y1 - y0)) / 520); i++) {
    const x = x0 + r() * (x1 - x0), y = y1 - r() * (y1 - y0), l = 8 + r() * 24, d = (r() - 0.5) * 11, dunkel = r() < 0.65;
    b.wulst(glied([[x, y, 0.4], [x + d, y - l * 0.5, 0.9 + r()], [x + d * 0.6, y - l, 0.3]]), dunkel ? -1.1 : 0.9, 1.5, dunkel ? -0.5 : 0.35);
  }
}

/** Moospolster mit Fransen; hängt an Kanten und Füßen. */
function moospolster(b: Blatt, x: number, y: number, breit: number, seed: number): void {
  const r = zufall(seed), n = Math.round(breit * 3.4);
  for (let i = 0; i < n; i++) {
    const u = (r() + r() - 1) * breit, v = y + (r() - 0.35) * 7 + Math.abs(u / breit) * 3, l = 2.5 + r() * (r() < 0.2 ? 9 : 4);
    b.strich([[x + u, v, 1.5], [x + u + (r() - 0.5) * 2, v + l * 0.6, 1.7], [x + u + (r() - 0.5) * 3, v + l, 0.4]], mix3(MOOS_D, MOOS_H, r()), { nur: true, rund: 1.4, ao: 0.2, aoR: 1.4 });
  }
}

/** Efeuranken über Deckstein und Pfeiler. */
function ranke(b: Blatt, p: P2[], seed: number): void {
  const r = zufall(seed);
  b.strich(p.map(([x, y], i): Gl => [x, y, 1.3 - i * 0.12]), hex('#3a2f22'), { ao: 0.4, aoR: 1.6 });
  for (let i = 0; i < p.length - 1; i++) for (let k = 0; k < 7; k++) {
    const t = r(), x = p[i][0] + (p[i + 1][0] - p[i][0]) * t + (r() - 0.5) * 9, y = p[i][1] + (p[i + 1][1] - p[i][1]) * t + (r() - 0.5) * 6, w = 1.2 + (r() - 0.5) * 2;
    b.strich([[x, y, 0.7], [x + Math.cos(w) * 2.6, y + Math.sin(w) * 2.6, 2.3], [x + Math.cos(w) * 6, y + Math.sin(w) * 6, 0.3]], mix3(hex('#2c4526'), hex('#76913f'), r()), { rund: 1.4, ao: 0.35, aoR: 1.8, win: w });
  }
}

const RISSE: P2[][] = [[[-110, -180], [-102, -170], [-106, -158], [-97, -146]], [[-60, -112], [-68, -102], [-64, -90], [-73, -78]], [[104, -186], [96, -176], [101, -164], [92, -152], [96, -142]], [[64, -30], [73, -20], [70, -8]], [[-46, -299], [-41, -286], [-46, -274], [-40, -262]], [[86, -292], [80, -280], [85, -268], [79, -256]]];

/** Das ganze Tor als Blatt; der Wirbel nimmt es als Deckung davor. */
export function steintor(S = 3): Blatt {
  const b = new Blatt(276, 342, S, -138, -309), r = zufall(6);
  for (const [x, h, w, seed] of [[-119, 128, 34, 4], [121, 104, 32, 9]]) brocken(b, { x, y: 5, b: w, h, n: 14, seed, f: blaustein(seed, 0.72), tief: 0.3 });
  for (const m of TOR) menhir(b, m);
  menhir(b, DECKSTEIN);
  zeichen(b, RITZUNG, mix3(WAID, D, 0.5));
  for (const [i, p] of RISSE.entries()) riss(b, p, i % 2 ? 1.1 : 1.6);
  for (const [i, [x, y, w]] of [...TOR, DECKSTEIN].flatMap((m) => m.moos).entries()) moospolster(b, x, y, w, 30 + i);
  ranke(b, [[-120, -286], [-116, -262], [-112, -232], [-116, -206], [-108, -180], [-112, -156]], 51);
  ranke(b, [[118, -288], [112, -262], [116, -240], [108, -214], [112, -196]], 52);
  ranke(b, [[52, -292], [48, -272], [54, -254], [50, -240], [53, -226]], 53);
  for (const [x, w, h, s] of [[-66, 30, 14, 2], [58, 34, 17, 3], [118, 20, 12, 7], [-96, 20, 11, 8], [90, 20, 12, 9]]) brocken(b, { x, y: 7, b: w, h, n: 12, seed: s, f: blaustein(s, 0.92), tief: 0.4 });
  for (let i = 0; i < 90; i++) {
    const s = r() < 0.5 ? -1 : 1, x = s * (52 + r() * 76), l = 6 + r() * 13, d = (r() - 0.5) * 8;
    b.strich([[x, 7, 1.2], [x + d * 0.4, 6 - l * 0.6, 0.9], [x + d, 5 - l, 0.2]], mix3(hex('#27402a'), hex('#7c8a3e'), r()), { rund: 1, ao: 0.25, aoR: 1.4 });
  }
  return b;
}

export const steinkreis: Stueck = stueck('objekte/steinkreis', { idle: still(() => fertig(steintor(3)), { licht: [OEFFNUNG.x, OEFFNUNG.y] }) });
