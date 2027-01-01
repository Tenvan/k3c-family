// Schildkrieger (B-1536): der Gruppenführer. Er trägt statt des Rundschilds einen mannshohen Setzschild mit goldener Krone, dazu Umhang und hellen Federbusch,
// damit ihn jeder im Trupp erkennt. Haltung, Gang und Hieb teilt er mit dem Krieger, als Elite mit dem Elite-Krieger.
import { type Blatt, glied, hex, kurve, mix3, type Pt } from '../../core';
import { type Schildart, STAHL, ZIER } from './armor';
import { type Paar, stoff } from './cloth';
import { ELITERUESTUNG } from './elite';
import { ELITE, MENSCH } from './figure';
import { F, G, type Abb, type P2 } from './pose';
import { KRIEGERBEIN, kriegerstueck, kriegszeichner } from './warrior';

/** Umriss des Setzschilds um seine Mitte: oben leicht gewölbt, unten eine stumpfe Spitze. */
const UMRISS: Pt[] = [[-104, -190, 1], [-52, -206], [0, -212], [52, -206], [104, -190, 1], [110, -40], [106, 110], [66, 194], [0, 236, 1], [-66, 194], [-106, 110], [-110, -40]];
const KRONE: Pt[] = [[-46, 26, 1], [-56, -34, 1], [-27, -8], [0, -52, 1], [27, -8], [56, -34, 1], [46, 26, 1]];
const enger = (p: Pt[], k: number, hoch = k): Pt[] => p.map(([x, y, e]) => [x * k, y * hoch, e]);

/** Setzschild am fernen Arm: Eisenrand, Feld mit hellem Pfahl, goldene Krone, Nieten. */
function setzschild(b: Blatt, [mx, my]: P2, dreh: number, o: Schildart): void {
  const w = dreh * 0.6, c = Math.cos(w), s = Math.sin(w), m: P2 = [mx + 6, my + 22], A: Abb = (x, y) => [m[0] + x * c - y * s, m[1] + x * s + y * c];
  const grund = stoff([o.feld[0], mix3(o.feld[0], [0, 0, 0], 0.45)], 34, 4, m), hell = stoff([o.feld[1], mix3(o.feld[1], [0.2, 0.12, 0.05], 0.5)], 30, 7, m);
  b.form(kurve(F(UMRISS, A)), { f: stoff(o.rand, 24, 6, m), rund: 14, ao: 0.6, glanz: 0.7 });
  b.form(kurve(F(enger(UMRISS, 0.87, 0.92), A)), { f: (x, y) => (Math.abs((x - m[0]) * c + (y - m[1]) * s) < 27 ? hell(x, y) : grund(x, y)), rund: 78, ao: 0.25, win: 1.57 });
  b.wulst(glied(G([[0, -186, 12], [0, 40, 15], [0, 206, 6]], A)), 0.6, 26, 0.12);
  for (const x of [-60, 60]) b.strich(G([[x, -178, 2.4], [x, 168, 2.4]], A), mix3(o.feld[0], [0, 0, 0], 0.6), { lk: 0.8 });
  b.form(kurve(F(KRONE.map(([x, y, e]) => [x, y - 62, e] as Pt), A)), { f: o.krone ?? ZIER, rund: 11, ao: 0.5, glanz: 0.9 });
  b.strich(G([[-44, -46, 6], [0, -40, 6], [44, -46, 6]], A), mix3(o.krone ?? ZIER, [1, 1, 0.8], 0.5), { glanz: 1 });
  for (const [x, y] of [[-88, -176], [88, -176], [-101, -30], [101, -30], [-94, 116], [94, 116], [0, 214]]) b.form(glied(G([[x, y, 6], [x + 2, y, 6]], A)), { f: o.buckel, rund: 5, ao: 0.3, glanz: 0.8 });
}

const BLAU: Paar = [hex('#34569c'), hex('#1b2d5c')];
const HELL = hex('#d6c69f');
const malt = kriegszeichner({
  rock: BLAU, saum: HELL, zier: hex('#b98f45'), bein: KRIEGERBEIN, schildform: setzschild,
  schild: { feld: [BLAU[0], HELL], rand: [hex('#9aa4ae'), hex('#4c545f')], buckel: hex('#c89a45'), krone: ZIER },
  helm: { stahl: STAHL, band: ZIER, busch: [hex('#e6dcc2'), hex('#a98f62')] },
  umhang: { stoff: [hex('#2c4784'), hex('#16254c')], saum: HELL, bis: 800, breit: 118, seed: 5 },
});
export const schildkrieger = kriegerstueck('truppen/schildkrieger', MENSCH, malt, [-98, -140, 84, 16], [-110, -172, 116, 16]);
export const eliteSchildkrieger = kriegerstueck('truppen/elite-schildkrieger', ELITE, kriegszeichner({ ...ELITERUESTUNG, schildform: setzschild }), [-104, -152, 92, 18], [-118, -186, 126, 18]);
