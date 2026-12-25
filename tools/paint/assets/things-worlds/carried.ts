// Was getragen wird: der Beutesack über dem Kopf eines Gegners, der Gold geraubt hat, und das Bündel auf dem Rücken eines Trägers.
// Beide hängen am Mittelpunkt, den actors/marks.rs rechnet (`loot_center`, `load_box`): Fußpunkt ist die Mitte des Stücks.
import { Blatt, fbm, glied, hex, kurve, mix3, type Ebenen, type Gl, type RGB, type Stueck } from '../../core';
import { fertig, GOLD, GOLD_H, holz, lage, LEDER, oval, SEIL, stoff, still, stueck } from '../things/common';
import { Glut, GLUT_GOLD, puls } from '../things/glow';

/** Dreifache Dichte des Malblatts, doppelte im Spiel: Die Stücke sind nur etwa 30 Punkte groß. */
const FEIN = 2, BILDER = 16;

function sackleib(b: Blatt): void {
  const f = stoff(hex('#7c5636'), hex('#38241a'), 6, 7);
  b.form(kurve([[-4.6, -8], [-10.4, -3], [-14.2, 5], [-12.4, 13], [-5, 16.4], [5, 16.2], [12.6, 12.4], [13.8, 4], [9.8, -3.4], [4.6, -8]]), { f, rund: 9, ao: 0.4, aoR: 3 });
  for (const [x, k] of [[-7, -1], [-2.4, 0.9], [2.2, -1], [7.4, 0.8]] as const) b.wulst(glied([[x * 0.42, -7, 0.4], [x, 0, 1.3], [x * 1.3, 8, 0.5]]), k, 1.3, k > 0 ? 0.16 : -0.32);
  // Flicken mit groben Stichen
  b.form(kurve([[-9.6, 4, 1], [-3.4, 3, 1], [-2.6, 9.4, 1], [-8.8, 10.4, 1]], true, 2), { f: stoff(hex('#a08250'), hex('#5c4526'), 4, 3), rund: 1.4, ao: 0.4, aoR: 1.4 });
  for (const [x, y, w] of [[-9.4, 6, 0], [-9, 8.4, 0], [-3, 5, 0], [-2.7, 7.6, 0], [-7.4, 3.6, 1.5], [-5, 3.2, 1.5]]) b.strich([[x - Math.cos(w) * 1.3, y - Math.sin(w) * 1.3, 0.3], [x + Math.cos(w) * 1.3, y + Math.sin(w) * 1.3, 0.3]], hex('#e2cd9a'));
}

function beutesack(): Blatt {
  const b = new Blatt(46, 50, 12, -23, -26);
  const muenze = (x: number, y: number, r: number, w: number, hell: number): void => {
    b.form(oval(x + 0.2, y + 0.6, r, r * 0.62, w, 24), { f: hex('#8a5a1e'), rund: 0.8, ao: 0.6, aoR: 1, glanz: 0.6 });
    b.form(oval(x, y, r, r * 0.62, w, 24), { f: mix3(hex('#d8962a'), hex('#ffd96a'), hell), rund: 1.1, ao: 0, glanz: 1 });
  };
  b.form(kurve([[-9.6, -15, 1], [-5, -17.6], [5, -17.6], [9.6, -15.4, 1], [4.6, -9], [-4.6, -9]]), { f: hex('#2a1912'), rund: 2, lk: 0.6 });
  for (const [x, y, w, h] of [[-4.6, -16.4, -0.4, 0.4], [4.8, -16.6, 0.35, 0.6], [0.2, -18.4, 0, 0.9], [-1.4, -14.6, 0.1, 0.7]]) muenze(x, y, 4.2, w, h);
  sackleib(b);
  b.form(kurve([[-4.8, -8, 1], [-7.6, -11.6], [-11, -15.4, 1], [-5.6, -13.4], [0, -12], [5.4, -13.6], [11, -15.6, 1], [7.4, -11.4], [4.8, -8, 1]]), { f: stoff(hex('#94683f'), hex('#4e3322'), 5, 9), rund: 2, ao: 0.6, aoR: 1.8 });
  for (const d of [0, 1.5]) b.strich([[-5.4, -8.4 + d, 0.8], [0, -7.4 + d, 0.95], [5.4, -8.4 + d, 0.8]], mix3(SEIL, LEDER, d * 0.2), { ao: 0.5, aoR: 1 });
  b.strich([[4.2, -7, 0.8], [8, -3.6, 0.7], [7.2, 0.4, 0.4]], SEIL, { ao: 0.5, aoR: 1 });
  muenze(14.2, 15.4, 3.4, 0.2, 0.8);
  return b;
}

/** Ein Bild: Der Sack ruht, nur das Gold blitzt zweimal je Umlauf (2 Sekunden). */
function beute(i: number, n: number): Ebenen {
  const e = fertig(beutesack(), FEIN), g = new Glut(e, FEIN), t = i / n;
  g.eigenGold(0, -16, 13, 0.32).schein(0, -16, 15, GLUT_GOLD, 0.3 + 0.08 * Math.sin(t * Math.PI * 2), 1.6, 0.8);
  g.stern(3.4, -19, 6.4, 0.95 * puls(t, 0.25, 0.1)).stern(14.4, 14.6, 4.6, 0.85 * puls(t, 0.72, 0.1));
  return e;
}

/** Bündel: Decke über Holzscheiten, mit Riemen gebunden, obenauf eine gerollte Matte. */
function last(): Ebenen {
  const b = new Blatt(42, 52, 12, -21, -26), scheit = holz(4, 1.5);
  for (const [x, w] of [[-5.4, -0.16], [0.4, 0.05], [5.6, 0.2]]) {
    const l = lage(x, -8, w);
    b.form(glied(l.gl([[0, 8, 2.7], [0, -11, 2.5]])), { f: scheit, rund: 2, ao: 0.5, aoR: 2, win: 1.5 });
    b.form(oval(...l.p(0, -12), 2.5, 1.5, w), { f: hex('#d8b27c'), rund: 1, ao: 0.3, aoR: 1 }).form(oval(...l.p(0, -12), 1.2, 0.7, w), { f: hex('#a87c4a'), rund: 0.6, ao: 0 });
  }
  const tuch = (x: number, y: number): RGB => { const s = Math.sin((y + x * 0.12) * 1.15); return mix3(mix3(hex('#7d3a2f'), hex('#d0b684'), s > 0.72 ? 0.85 : 0), hex('#33201c'), Math.max(0, Math.min(0.75, fbm(x / 6, y / 9, 3, 5) * 1.5 - 0.5))); };
  b.form(kurve([[-10, -9], [-12.4, 2], [-11.6, 13], [-6, 18], [4, 18.6], [11, 14], [12.2, 3], [9.8, -8.6], [0, -11.4]]), { f: tuch, rund: 9, ao: 0.6, aoR: 3 });
  for (const [x, k] of [[-6.6, -0.9], [-1.4, 0.8], [4.2, -0.9], [8, 0.7]] as const) b.wulst(glied([[x * 0.7, -8, 0.5], [x, 3, 1.4], [x * 0.8, 15, 0.6]]), k, 1.6, k > 0 ? 0.14 : -0.3);
  const riemen: Gl[][] = [[[-11.6, -2.6, 1.05], [0, -0.6, 1.2], [11.6, -3, 1.05]], [[-11.8, 9, 1.05], [0, 11.2, 1.2], [11.6, 8.8, 1.05]]];
  for (const r of riemen) b.strich(r, LEDER, { ao: 0.5, aoR: 1.4 }).strich(r.map(([x, y, d]): Gl => [x, y - 0.6, d * 0.3]), hex('#a8764c'), { a: 0.8 });
  for (const [x, y] of [[1, -0.6], [1, 11.2]]) b.form(kurve([[x - 1.8, y - 1.7, 1], [x + 1.8, y - 1.7, 1], [x + 1.8, y + 1.7, 1], [x - 1.8, y + 1.7, 1]], true, 2), { f: mix3(GOLD, GOLD_H, 0.2), rund: 0.8, glanz: 0.9, ao: 0.5, aoR: 1 });
  // Gerollte Matte quer obenauf: Damit liest sich das Ganze als Traglast
  b.form(glied([[-13.4, -9.4, 4.4], [0, -8.2, 4.7], [13.4, -9.6, 4.4]]), { f: stoff(hex('#a8925e'), hex('#5e4c2e'), 3, 12), rund: 4, ao: 0.6, aoR: 2.6 });
  b.form(oval(13.6, -9.6, 2.6, 4.3, 0, 24), { f: hex('#c9b27c'), rund: 1.4, ao: 0.3, aoR: 1 });
  b.strich([[13.8, -9.6, 0.5], [14.9, -8.6, 0.5], [13.4, -7.2, 0.5], [12.2, -9.8, 0.5], [13.8, -12.4, 0.5]], hex('#5e4c2e'), { a: 0.9 });
  for (const x of [-7.4, 6.6]) b.strich([[x - 0.6, -13.4, 0.9], [x + 0.6, -8.6, 1], [x, -4, 0.9]], LEDER, { ao: 0.5, aoR: 1.2 });
  return fertig(b, FEIN);
}

export const getragenes: Stueck[] = [stueck('objekte/beutesack', { idle: { frames: BILDER, fps: 8, male: beute } }, FEIN), stueck('objekte/truppe-last', { idle: still(last) }, FEIN)];
