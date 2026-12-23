// Der hölzerne Hof vor der ersten Steinburg: Palisaden, Torhaus aus Stämmen, dahinter die große Halle mit Strohdach und ein Ausguck.
// Tor und Durchfahrt stehen an derselben Stelle wie später im Stein.
import { glied, hex, kurve, zufall, type Ebenen } from '../../core';
import { banner, wimpel } from '../shared/build/cloth';
import { fussgras } from '../shared/build/greenery';
import { wand } from '../shared/build/masonry';
import { DUNKEL, HOLZ, HOLZ_FRISCH, stimme, STUFEN } from '../shared/build/materials';
import { fenster, tuer } from '../shared/build/openings';
import { dachspitze, decke, first, flaeche, kegel } from '../shared/build/roofs';
import { Bau } from '../shared/build/sheet';
import { balken, bohlenwand, pfahl, seilbund } from '../shared/build/timber';

const S = STUFEN[1];
/** Geöltes Eichenholz der Torflügel, wärmer als die Stämme ringsum. */
const TORHOLZ = { g: hex('#8a5a38'), d: hex('#4c2e1e'), h: hex('#b9824e') };

/** Große Halle: Bohlenwand über Feldsteinen, hohes Strohdach mit gekreuzten Giebelbalken. */
function halle(b: Bau): void {
  wand(b, { x0: 34, x1: 58, oben: -384, unten: -280, stoff: STUFEN[2], seed: 23, reihe: 9 });
  bohlenwand(b, { x0: -118, x1: 102, oben: -278, unten: -110, seed: 31, breite: 10 });
  for (const x of [-116, -44, 28, 100]) balken(b, [x, -110], [x, -276], 4.5, x);
  b.dunkle([[-122, -280], [106, -280], [106, -260], [-122, -260]], 0.55, 7);
  for (const x of [-80, -8, 64]) fenster(b, { x, y: -238, w: 9, h: 21, art: 'eckig', stoff: S, rahmen: HOLZ_FRISCH });
  const d = flaeche([-88, -368], [72, -366], [120, -264], [-136, -264], { hang: 7 });
  decke(b, d, S, 35);
  first(b, d, S, 3.4);
  for (const [x, y] of [[-87, -368], [71, -366]]) for (const q of [-1, 1]) balken(b, [x - q * 9, y + 14], [x + q * 10, y - 20], 2.6, 37 + q + Math.round(x));
}

/** Ausguck auf vier Beinen mit Strohhut, rechts hinter der Palisade. */
function ausguck(b: Bau, x: number): void {
  for (const q of [-1, 1]) balken(b, [x + q * 30, -60], [x + q * 23, -330], 3.6, 50 + q);
  for (const [i, y] of [-190, -236].entries()) balken(b, [x - 27, y + (i ? 0 : 40)], [x + 27, y - (i ? 40 : 0)], 2.4, 54 + i);
  bohlenwand(b, { x0: x - 31, x1: x + 31, oben: -306, unten: -278, seed: 57, breite: 8, ungleich: 5, schief: 2 });
  balken(b, [x - 35, -277], [x + 35, -278], 3.6, 58, { ao: 0.6 });
  balken(b, [x - 33, -296], [x + 33, -295], 2, 59);
  decke(b, kegel({ x, y: -324, r: 43, h: 56, schwung: 0 }), S, 60);
  dachspitze(b, x, -381, S, 0.8);
}

/** Palisade von x0 bis x1 mit Balken und Seilbünden. */
function palisade(b: Bau, x0: number, x1: number, hoch: number, seed: number): void {
  const r = zufall(seed), l: [number, number, number][] = [];
  b.form([[x0 + 2, 4], [x0 + 2, -hoch * 0.7], [x1 - 2, -hoch * 0.7], [x1 - 2, 4]], { f: DUNKEL, rund: 4, lk: 0.1 });
  for (let x = x0; x < x1 - 4;) {
    const w = 6.4 + r() * 4;
    l.push([x + w, w, hoch * (0.84 + r() * 0.16)]);
    x += w * 1.88;
  }
  l.forEach(([x, w, h], i) => pfahl(b, { x, w, h, neig: (r() - 0.5) * 7, seed: seed * 9 + i, bruch: i === 6 && seed % 2 === 1 }));
  for (const [v, s] of [[-0.66, 1], [-0.25, 2]] as const) {
    balken(b, [x0 - 4, hoch * v], [x1 + 4, hoch * (v + 0.02)], 3.8, seed + s, { ao: 0.6 });
    for (let x = x0 + 14 + s * 8; x < x1 - 8; x += 30 + r() * 14) seilbund(b, x, hoch * (v + 0.01), 6.4, seed * 7 + Math.round(x));
  }
}

/** Torhaus: zwei Blocktürme, Steg mit Brüstung und Dach, darunter das zweiflügelige Tor. */
function torhaus(b: Bau): void {
  for (const q of [-1, 1]) {
    b.form([[q * 74 - 23, 5], [q * 74 - 23, -200], [q * 74 + 23, -200], [q * 74 + 23, 5]], { f: DUNKEL, rund: 3, lk: 0.3 });
    for (let y = 0; y > -196; y -= 13) balken(b, [q * 74 - 25, y - 5], [q * 74 + 25, y - 5.5], 6.6, 200 + Math.round(y) + q, { ao: 0.45 });
    for (const x of [-22, 22]) balken(b, [q * 74 + x, 5], [q * 74 + x, -204], 4.6, 230 + x + q);
  }
  b.form([[-50, 4], [-50, -150], [50, -150], [50, 4]], { f: DUNKEL, rund: 5, lk: 0.3 });
  for (const q of [-1, 1]) tuer(b, { x: q * 25, y: 3, w: 23.5, h: 138, art: 'eckig', stoff: { ...S, zier: STUFEN[2].zier, zierGlanz: 0.3 }, seed: 240 + q, rahmen: HOLZ, holz: TORHOLZ });
  balken(b, [-108, -152], [108, -153], 7, 250, { ao: 0.7 });
  balken(b, [-106, -204], [106, -205], 5, 251, { ao: 0.6 });
  bohlenwand(b, { x0: -104, x1: 104, oben: -232, unten: -206, seed: 252, breite: 9, ungleich: 9, schief: 2 });
  balken(b, [-106, -220], [106, -219], 2.8, 253);
  b.form(glied([[-12, -178, 7], [12, -178, 7]]), { f: stimme(HOLZ, -0.3), rund: 6, ao: 0.6, aoR: 5, win: 0 });
}

export function holzhof(): Ebenen {
  const b = new Bau(620, 404, 10);
  ausguck(b, 206);
  halle(b);
  palisade(b, -298, -96, 158, 31);
  palisade(b, 96, 300, 152, 38);
  torhaus(b);
  for (const q of [-1, 1]) banner(b, { x: q * 74, y: -196, w: 14, h: 74, seed: 5 + q });
  wimpel(b, { x: -8, y: -360, h: 40, l: 34, seed: 3 });
  b.form(kurve([[-13, -194, 1], [13, -194, 1], [11, -176], [0, -166, 1], [-11, -176]], true, 5), { f: stimme(STUFEN[2].zier, 0.3), rund: 4, glanz: 0.4, ao: 0.5, aoR: 3 });
  fussgras(b, -300, -54, 90, 11, 11);
  fussgras(b, 54, 300, 90, 12, 11);
  return b.fertig();
}
