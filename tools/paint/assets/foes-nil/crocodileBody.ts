// Krokodilschütze: aufrechtes Krokodil mit schwerem Schwanz, goldenem Kragen, rotem Lendentuch, Köcher und Hornbogen.
import { glatt, glied, hex, klemme, kurve, mix, mix3, zufall, type Gl } from '../../core';
import type { Schuetzengerippe } from '../foes/archerBody';
import type { Fellblatt } from '../foes/fur';
import { F, G, kreuz, strecke, type Abb, type P2 } from '../foes/rig';
import type { Bein } from '../foes/skeleton';
import type { Farbe } from '../foes/tones';
import { bogen, pfeil } from '../foes-worlds/scoutBow';
import { kopf } from './crocodileHead';
import { BAUCH, GRUEN, GRUEN_D, schuppen, zacke } from './crocodileSkin';
import { arm, bein, hand, kragen, schurz, type Haut } from './gear';
import { fleck, GOLD, gold, KARNEOL, leinen, TUERKIS, ZAHN } from './tones';

const haut: Haut = (_seed, o, lk) => schuppen(o, lk, 21);
const NAGEL = hex('#efe6c8');

/** Breiter Fuß mit Krallen. */
function pranke(b: Fellblatt, l: Bein, f: Farbe, lk: number): void {
  const A = kreuz(l.knoechel, l.dreh);
  b.form(kurve(F([[-34, -24], [14, -34], [58, -4], [100, 18], [106, 38], [30, 45], [-40, 45], [-54, 18], [-44, -8]], A)), { f, rund: 19, lk, ao: 0.4, win: 0.4 });
  for (const [x, y] of [[62, 34], [84, 32], [104, 28]]) b.haar(G([[x, y - 6, 10], [x + 26, y + 12, 1]], A), NAGEL, hex('#a89868'), { lk, glanz: 0.4 });
  for (const x of [56, 78]) b.wulst(glied(G([[x, 2, 4], [x + 8, 32, 5]], A)), -0.9, 7, -0.3);
}

/** Schwanz: schwer am Becken, läuft in einer Welle aus; oben die Zackenreihe. Er bleibt über dem Boden. */
function schwanz(b: Fellblatt, g: Schuetzengerippe): void {
  const { h, becken: P } = g, N = 12, L = 540, p: P2[] = [P(-26, -14)], liegt = klemme((-40 - h.bw) / 50);
  let w = mix(40, 78, liegt) - h.schw * 0.15;
  for (let i = 0; i < N; i++) {
    const t = i / N, [x, y] = p[i], a = ((w + 62 * t ** 1.3 + (h.schw - 15) * 1.1 * t + h.weh * 0.9 * t) * Math.PI) / 180;
    p.push([x - (Math.sin(a) * L) / N, Math.min(-14 - 46 * (1 - t) ** 2, y + (Math.cos(a) * L) / N)]);
  }
  const breit = (t: number) => mix(74, 7, t ** 0.72), m = p.map((q, i) => [...q, breit(i / N)] as Gl);
  for (let i = 1; i < N; i++) {
    const [x, y] = p[i], d = strecke(p[i], p[i - 1]) - Math.PI / 2, r = breit(i / N);
    const nx = Math.cos(d), ny = Math.sin(d), s = ny > 0 ? -1 : 1;
    zacke(b, [x + nx * s * r * 0.7, y + ny * s * r * 0.7], [x + nx * s * (r + 30 - i * 0.9) - 12, y + ny * s * (r + 30 - i * 0.9)], 19 - i * 0.8, 0.85);
  }
  b.form(glied(m), { f: schuppen(P(0, 0), 1, 22), rund: 42, lk: 0.85, ao: 0.5, win: 2.4 });
  for (let i = 2; i < N; i += 2) {
    const d = strecke(p[i], p[i - 1]) - Math.PI / 2, r = breit(i / N);
    b.wulst(glied([[p[i][0] + Math.cos(d) * r * 0.8, p[i][1] + Math.sin(d) * r * 0.8, 4], [p[i][0] - Math.cos(d) * r * 0.8, p[i][1] - Math.sin(d) * r * 0.8, 4]]), -0.7, 9, -0.2);
  }
  b.form(glied([[...p[8], breit(8 / N) + 4], [...p[9], breit(9 / N) + 4]]), { f: gold(3, p[8]), rund: 14, lk: 0.85, ao: 0.5, aoR: 7, glanz: 0.6 });
}

/** Köcher aus bemaltem Leder mit Goldbändern; liegt der Schütze, liegt er flach. */
function koecher(b: Fellblatt, g: Schuetzengerippe): void {
  const { h, brust: B } = g, r = zufall(9), ko = B(-88, 6), Q = kreuz([ko[0], Math.min(ko[1], -46)], mix(h.bw - 32, -93, glatt(-40, -85, h.bw)));
  for (let i = 0; i < 5; i++) {
    const x = -24 + i * 12, l = 50 + r() * 26;
    b.strich(G([[x * 0.8, -110, 4], [x * 1.3, -130 - l, 4]], Q), hex('#8a5a34'));
    b.form(kurve(F([[x * 1.25 - 11, -118 - l * 0.6, 1], [x * 1.3 - 12, -148 - l], [x * 1.3, -160 - l, 1], [x * 1.3 + 11, -146 - l], [x * 1.25 + 10, -116 - l * 0.6, 1]], Q)), { f: i % 2 ? TUERKIS : KARNEOL, rund: 6, ao: 0.5, aoR: 7 });
  }
  b.form(kurve(F([[-40, -126, 1], [36, -126, 1], [32, 60], [18, 126], [-20, 126], [-34, 60]], Q)), { f: fleck(hex('#a04a2c'), hex('#4c1e18'), 28, 71, B(0, 0)), rund: 24, ao: 0.5, win: 1.4 });
  for (const y of [-114, -44, 50]) b.strich(G([[-40, y, 9], [0, y + 6, 11], [36, y, 9]], Q), GOLD, { ao: 0.4, aoR: 6, glanz: 0.6 });
}

/** Rumpf: Schuppenrücken, vorn die gelben Bauchschilde. */
function rumpf(b: Fellblatt, g: Schuetzengerippe): void {
  const { brust: B, becken: P } = g;
  for (let i = 0; i < 5; i++) zacke(b, B(-92 + i * 2, -90 + i * 52), B(-136 + i * 4, -104 + i * 54), 22, 0.95);
  b.form(kurve([...F([[34, -134], [90, -104], [122, -34], [126, 50], [112, 110]], B), ...F([[98, -60], [98, 24], [20, 50], [-64, 40], [-86, -10], [-88, -70]], P), ...F([[-100, 80], [-112, -10], [-96, -90], [-40, -134]], B)]), { f: schuppen(B(0, 0), 1, 24), rund: 66, ao: 0.55, win: 1.3 });
  b.form(kurve([...F([[56, -110], [96, -84], [118, -20], [122, 50], [108, 110]], B), ...F([[92, -50], [92, 14], [30, 34], [20, -40]], P), ...F([[44, 90], [36, 10]], B)]), { f: BAUCH(B(0, 0)), rund: 36, ao: 0.25, aoR: 8, win: 1.3, nur: true });
  for (let i = 0; i < 7; i++) b.wulst(glied(G([[34, -66 + i * 36, 4], [78, -56 + i * 36, 5], [120, -68 + i * 36, 4]], B)), -1, 9, -0.3);
}

/** Zähne an einer Schnur unter dem Kragen. */
function zahnkette(b: Fellblatt, B: Abb): void {
  for (let i = 0; i < 7; i++) {
    const t = i / 6 - 0.5, x = 16 + t * 190, y = 4 - 150 * t * t;
    b.haar(G([[x, y, 9], [x + t * 10, y + 34, 1]], B), ZAHN, hex('#b8a070'), { glanz: 0.4, nk: 0.8 });
  }
}

export function male(b: Fellblatt, g: Schuetzengerippe): void {
  const { h, kopf: K, brust: B } = g, an = h.bogen > 0.5, wF = strecke(g.armF.ellbogen, g.armF.hand), wN = strecke(g.armN.ellbogen, g.armN.hand), faust = (o: P2, w: number, lk: number, greift: boolean) => hand(b, o, w, haut(8, o, lk), lk, { greift, kralle: 20, nagel: NAGEL }), beinart = { schiene: false, fuss: pranke, k: 1.05 };
  schwanz(b, g);
  koecher(b, g);
  bein(b, g.beinF, haut, 0.6, 12, beinart);
  bogen(b, g.bogenkreuz, g.fest ? h.zug : 0, h.bo);
  arm(b, g.armF, haut, 0.7, 3, 0.95);
  faust(g.armF.hand, wF, an ? 0.8 : 0.75, true);
  bein(b, g.beinN, haut, 1, 16, beinart);
  rumpf(b, g);
  schurz(b, g.becken, { breit: 96, lang: 176, schw: h.schw * 0.7, stoff: leinen(24, g.becken(0, 0), hex('#c8503a'), hex('#6a1e1c')), saum: GOLD });
  b.form(glied([[...B(-20, -96), 66], [...B(20, -130), 58], [...K(-60, 20), 54]]), { f: mix3(GRUEN, GRUEN_D, 0.4), rund: 34, ao: 0.5, lk: 0.9, win: 0.8 });
  b.form(glied([[...B(-20, -96), 64], [...B(20, -130), 57], [...K(-60, 20), 54]]), { f: schuppen(B(0, 0), 1, 20), rund: 34, ao: 0.2, lk: 0.95, win: 0.8 });
  kopf(b, K, h.maul);
  zahnkette(b, B);
  kragen(b, B, [12, -128], 1.0, 1);
  if (h.pfeil > 0.5) pfeil(b, kreuz(g.armN.hand, h.nock > 0.5 ? h.bo : h.pw2));
  arm(b, g.armN, haut, 1, 4);
  faust(g.armN.hand, wN, 1, klemme(h.nock) > 0.2);
}
