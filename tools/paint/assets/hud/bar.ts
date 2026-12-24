// Balken (Boss, Reise) und Tasten-Plakette der Anzeige. Beide streckt das Spiel nur in der Mitte, die Enden bleiben, wie sie gemalt sind.
import { Blatt, fbm, glied, hex, klemme, kurve, mix3, type Ebenen, type Pt, type RGB, type Stueck } from '../../core';
import { DUNKEL, fertig, GOLD, GOLD_D, GOLD_H, goldlauf, oval, still, stueck, type P2 } from './common';

const DICHTE = 2;
/** Halbe Breite und Höhe der Rinne, in der die Füllung liegt. */
const B = 190, H = 6.4;

const spitz = (b: number, h: number, zug: number): P2[] => [[-b, 0], [-b + zug, -h], [b - zug, -h], [b, 0], [b - zug, h], [-b + zug, h]];

/** Goldener Rahmen mit dunkler Rinne, an beiden Enden eine Raute mit Edelstein. */
function rahmen(): Ebenen {
  const b = new Blatt(2 * B + 64, 46, 6, -B - 32, -23);
  b.form(spitz(B + 8, H + 4.2, 9), { f: goldlauf(-H - 4, H + 5), rund: 3, glanz: 1, win: 0 });
  b.form(spitz(B + 3.4, H + 0.6, 7), { f: (x, y) => mix3(DUNKEL, hex('#3b2a30'), klemme(fbm(x / 26, y / 4, 2, 4) * 1.5 - 0.5)), rund: 2.4, flach: -1, ao: 0.4, aoR: 1.4, lk: 0.7, win: 0 });
  for (const s of [-1, 1]) {
    const x = s * (B + 11);
    b.form([[x - 15, 0], [x, -14], [x + 15, 0], [x, 14]], { f: goldlauf(-14, 15), rund: 3.6, ao: 0.7, aoR: 2.6, glanz: 1 });
    b.form([[x - 9, 0], [x, -8.4], [x + 9, 0], [x, 8.4]], { f: GOLD_D, rund: 1.8, flach: -1, ao: 0.2, aoR: 1 });
    b.form([[x - 7, 0], [x, -6.6], [x + 7, 0], [x, 6.6]], { f: (u, v) => mix3(hex('#ff8a5c'), hex('#8e1626'), klemme((u - x + v + 7) / 13)), rund: 4, ao: 0.3, aoR: 1, glanz: 1 });
  }
  return fertig(b, DICHTE, [0, 0], 3.4);
}

/** Füllung mit rundem Glanz: oben hell, unten tief, mit Pinselstrichen längs. */
function fuellung(hell: RGB, mitte: RGB, tief: RGB): Ebenen {
  const b = new Blatt(2 * B, 2 * H, 6, -B, -H);
  b.form([[-B - 4, -H], [B + 4, -H], [B + 4, H], [-B - 4, H]], {
    f: (x, y) => { const t = klemme((y + H) / (2 * H) + (fbm(x / 22, y / 2.4, 3, 7) - 0.5) * 0.34); return t < 0.42 ? mix3(hell, mitte, t / 0.42) : mix3(mitte, tief, (t - 0.42) / 0.58); },
    rund: 5, glanz: 0.7, win: 0,
  });
  return fertig(b, DICHTE, [0, 0], 0);
}

const ECKE = 9;
function platte(b: Blatt, w: number, h: number, f: (x: number, y: number) => RGB, o: { rund: number; glanz?: number; flach?: number; ao?: number; lk?: number }): void {
  const p: Pt[] = [];
  for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const q: Pt[] = [[sx * w, sy * (h - ECKE)], [sx * (w - 2.6), sy * (h - 2.6)], [sx * (w - ECKE), sy * h]];
    p.push(...(sx * sy > 0 ? q : q.reverse()));
  }
  b.form(kurve(p, true, 8), { f, aoR: 2, win: 0, ...o });
}

/** Tastenkappe: Goldplatte mit dunklem Feld für die Beschriftung und vier Nieten. */
function kappe(): Ebenen {
  const b = new Blatt(96, 60, 9, -48, -30);
  platte(b, 40, 21, (_x, y) => mix3(GOLD_D, hex('#5a3010'), klemme((y + 10) / 40)), { rund: 3, glanz: 0.6 });
  platte(b, 39.4, 19.4, goldlauf(-20, 21), { rund: 3.4, glanz: 1, ao: 0 });
  platte(b, 33.4, 14, (x, y) => mix3(hex('#4a2f3c'), DUNKEL, klemme((y + 15) / 24 + (fbm(x / 12, y / 8, 3, 3) - 0.5) * 0.6)), { rund: 3, flach: -1, ao: 0.4, lk: 0.85 });
  return fertig(b, DICHTE + 1, [0, 0], 3.4);
}

/** Runde Plakette einer Taste am Controller: Goldkranz und Email von hell nach tief. */
function plakette(hell: RGB, mitte: RGB, tief: RGB): Blatt {
  const b = new Blatt(64, 64, 9, -32, -32);
  b.form(oval(0, 1.2, 23, 23), { f: hex('#5a3010'), rund: 2 });
  b.form(oval(0, 0, 22.6, 22.6), { f: goldlauf(-23, 24), rund: 3.4, ao: 0, glanz: 1 });
  for (let i = 0; i < 12; i++) { const w = (i / 12) * Math.PI * 2 + 0.26; b.form(oval(Math.cos(w) * 20.2, Math.sin(w) * 20.2, 1.2, 1.2, 0, 14), { f: GOLD_H, rund: 1, ao: 0.6, aoR: 0.9, glanz: 1 }); }
  b.form(oval(0, 0, 17.4, 17.4), { f: hex('#4a2a10'), rund: 1.6, flach: -1, ao: 0.4, aoR: 1.4 });
  b.form(oval(0, 0, 16.2, 16.2), { f: (_x, y) => { const t = klemme((y + 16) / 32); return t < 0.4 ? mix3(hell, mitte, t / 0.4) : mix3(mitte, tief, (t - 0.4) / 0.7); }, rund: 9, ao: 0.4, aoR: 1.6, glanz: 0.8 });
  return b;
}

const weiss: RGB = [1, 0.985, 0.93];

/** Taste A: grünes Email, erhabener Buchstabe. */
function tasteA(): Ebenen {
  const b = plakette(hex('#8fe07a'), hex('#2f9a45'), hex('#0f4a2c'));
  b.form(glied([[-7, 9, 1.9], [-0.4, -9, 2.1]]), { f: weiss, rund: 1.8, ao: 0.7, aoR: 1.8 }).form(glied([[7, 9, 1.9], [0.4, -9, 2.1]]), { f: weiss, rund: 1.8, ao: 0 }).form(glied([[-4, 3.4, 1.5], [4, 3.4, 1.5]]), { f: weiss, rund: 1.6, ao: 0 });
  return fertig(b, DICHTE + 1, [0, 0], 3.4);
}

/** Steuerkreuz auf dunklem Email, der Arm nach oben leuchtet. */
function steuerkreuz(): Ebenen {
  const b = plakette(hex('#5c6474'), hex('#2c323e'), hex('#10131a')), d = 4.4, r = 13;
  b.form([[-d, -d], [-r, -d], [-r, d], [-d, d], [-d, r], [d, r], [d, d], [r, d], [r, -d], [d, -d]], { f: hex('#8a92a0'), rund: 2, ao: 0.7, aoR: 1.8, glanz: 0.7 });
  b.form([[-d, -d + 0.6], [-d, -r], [d, -r], [d, -d + 0.6], [0, 0.6]], { f: weiss, rund: 2, ao: 0.5, aoR: 1.4, glanz: 1 });
  b.form([[-2.6, -6.4], [0, -10.4], [2.6, -6.4]], { f: hex('#2c323e'), rund: 0.8, flach: -1, ao: 0 });
  return fertig(b, DICHTE + 1, [0, 0], 3.4);
}

export const balkenstuecke: Stueck[] = [
  stueck('balken', DICHTE, {
    rahmen: still(rahmen),
    boss: still(() => fuellung(hex('#ff9468'), hex('#d2312e'), hex('#6d0f22'))),
    reise: still(() => fuellung(GOLD_H, GOLD, GOLD_D)),
    verlust: still(() => fuellung(hex('#fffbe8'), hex('#ffe9ae'), hex('#e9a24e'))),
  }),
  stueck('taste', DICHTE + 1, { a: still(tasteA), oben: still(steuerkreuz), kappe: still(kappe) }),
];
