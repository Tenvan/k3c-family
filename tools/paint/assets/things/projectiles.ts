// Geschosse, Spitze nach rechts, Fußpunkt in der Mitte des Schafts: Pfeil, Brandpfeil mit Flamme, Pfeil der Goblins.
import { Blatt, glied, hash2, hex, kurve, mix3, type Ebenen, type Gl, type Pt, type RGB, type Stueck } from '../../core';
import { FEIN, fertig, holz, inUnits, SEIL, STAHL, STAHL_H, still, stueck, type P2 } from './common';
import { FEUER, Glut } from './glow';

const blatt = () => new Blatt(76, 44, 12, -40, -23), TAU = Math.PI * 2;

function feder(b: Blatt, s: number, f: RGB, zottig = 0): void {
  const p: Pt[] = zottig ? [[-13, s * 0.5, 1], [-14.4, s * 3.4, 1], [-16, s * 2, 1], [-17.6, s * 4.4, 1], [-19, s * 2.6, 1], [-22, s * 4, 1], [-20.6, s * 0.5, 1]] : [[-11.6, s * 0.6, 1], [-14.4, s * 3.1], [-20.4, s * 3.7, 1], [-22, s * 3.2, 1], [-20.4, s * 0.6, 1]];
  b.form(kurve(p, true, 4), { f, rund: 1.2, ao: 0.3, aoR: 0.8, win: s > 0 ? 2.5 : 0.6 });
  for (let i = 0; i < 4; i++) b.strich([[-13.6 - i * 1.8, s * 0.8, 0.16], [-15 - i * 1.8, s * 2.8, 0.2]], mix3(f, hex('#1a1014'), 0.5));
}

/** Schaft mit Nocke; `krumm` verbiegt ihn. */
function schaft(b: Blatt, f: ReturnType<typeof holz>, krumm = 0, dick = 1.05): void {
  const p: Gl[] = [[-21.4, 0, dick], [-8, krumm, dick * 0.95], [4, -krumm * 0.7, dick * 0.95], [15, 0, dick]];
  b.form(glied(p), { f, rund: 1, win: 0 });
}

function pfeil(b: Blatt, mitSpitze = true): void {
  feder(b, -1, hex('#c4412f'));
  schaft(b, holz(5, 0, hex('#d3ac74'), hex('#8a6238'), hex('#f0d2a0')));
  feder(b, 1, hex('#e9dcc0'));
  b.strich([[-11.4, -1, 0.45], [-11, 1, 0.45]], SEIL).strich([[-20.6, -1, 0.5], [-20.4, 1, 0.5]], SEIL);
  if (!mitSpitze) return;
  b.form([[13.4, -1.4], [15, -3.4], [22, 0], [15, 3.4], [13.4, 1.4]], { f: STAHL, rund: 1.4, glanz: 1, ao: 0.5, aoR: 1 });
  b.form([[13.6, 0], [15, -3.3], [22, 0]], { f: STAHL_H, rund: 1.2, glanz: 1, ao: 0 });
}

function einfach(): Ebenen {
  const b = blatt();
  pfeil(b);
  const e = fertig(b, FEIN);
  new Glut(e, FEIN).eigen(0.22);
  return e;
}

/** Brandpfeil: Werg um die Spitze, die Flamme zieht nach hinten weg. */
function brand(i: number, n: number): Ebenen {
  const b = blatt(), t = i / n;
  pfeil(b);
  b.form(glied([[11, 0, 2.6], [14.6, 0, 3], [17.4, 0, 2.2]]), { f: hex('#2c1a12'), rund: 2, ao: 0.5, aoR: 1 });
  for (const x of [11.6, 13.6, 15.6]) b.strich([[x, -2.6, 0.45], [x + 0.9, 2.6, 0.45]], hex('#7a4a26'));
  const e = fertig(b, FEIN), g = new Glut(e, FEIN);
  g.eigen(0.2, [1, 0.7, 0.4]).schein(12, -1, 18, [1, 0.5, 0.16], 0.6, 1.7);
  for (const [lauf, f] of FEUER.entries()) for (let k = 0; k < 9; k++) {
    const j = lauf * 11 + k, ph = hash2(j, 1), s = (hash2(j, 2) - 0.5) * 2, p = 0.5 + 0.5 * Math.sin(TAU * (t * (1 + (k % 2)) + ph)), l = (24 - lauf * 5) * (0.55 + 0.45 * p) * (1 - Math.abs(s) * 0.4), w = 3.4 - lauf * 0.6;
    const y = s * w * 0.8, weht = (u: number) => Math.sin(TAU * (t - u * 0.7 + ph)) * 2.2 * u - 3.4 * u * u, x = 18.6 - lauf * 0.4;
    g.zug([[x, y * 0.4, w * 0.3], [x - l * 0.35, y + weht(0.35), w * 0.36], [x - l * 0.7, y * 0.7 + weht(0.7), w * 0.2], [x - l, y * 0.5 + weht(1), 0.12]], (u, rand) => [f, (0.24 + 0.09 * lauf) * (1 - 0.55 * u) * (1 - 0.3 * rand)]);
  }
  for (let k = 0; k < 7; k++) { const p = (t + hash2(k, 5)) % 1; g.strich(10 - 34 * p, -1 - 7 * p * hash2(k, 6) + 3 * (hash2(k, 7) - 0.5), Math.PI, 1.3 * (1 - p) + 0.4, 0.6, mix3(FEUER[3], FEUER[1], p), 1 - p, k, { form: 2, var: 0 }); }
  return e;
}

/** Goblinpfeil: krummer, verkohlter Ast, schartige Knochenspitze mit Gift, zerrupfte Federn. */
function goblin(): Ebenen {
  const b = blatt(), knochen = hex('#cdbf9f');
  feder(b, -1, hex('#4a3a5c'), 1);
  schaft(b, holz(9, 0, hex('#54402f'), hex('#241a16'), hex('#80634a')), 0.9, 1.2);
  feder(b, 1, hex('#352a44'), 1);
  b.strich([[-3, -0.6, 0.4], [-1.4, -3, 0.2]], hex('#54402f')).strich([[5, 0.4, 0.45], [6.8, 2.8, 0.2]], hex('#54402f'));
  b.form([[12.4, -1.4], [12, -4.4], [15, -2.7], [15.8, -4], [18, -1.9], [22.4, 0.4], [18, 2], [17, 3.6], [15, 2.4], [12.6, 4.2], [12.6, 1.4]], { f: (x, y) => mix3(knochen, hex('#7b6c58'), y > 0 ? 0.7 : 0.1 * hash2(Math.floor(x), 1)), rund: 1.4, ao: 0.5, aoR: 1, glanz: 0.4 });
  b.strich([[13, 0, 0.4], [19, 0.3, 0.2]], hex('#4a3a34'));
  for (const x of [10.4, 11.6, 12.8]) b.strich([[x, -1.7, 0.5], [x + 0.5, 1.7, 0.5]], hex('#8a2f3a'), { ao: 0.4, aoR: 0.6 });
  const e = fertig(b, FEIN), g = new Glut(e, FEIN);
  g.eigen(0.24, [1, 0.9, 1]).schein(18.4, 0.2, 7, hex('#d43fcf'), 0.6, 1.7).zug([[15, 0, 0.5], [21.6, 0.3, 0.3]], () => [hex('#ff8ae6'), 0.5]);
  return e;
}

const SPITZE: Record<string, P2> = { spitze: [22, 0], ende: [-22, 0] };
export const geschosse: Stueck[] = [
  stueck('effekte/pfeil', { idle: still(einfach, SPITZE) }, FEIN),
  stueck('effekte/brandpfeil', { idle: { frames: 8, fps: 12, male: brand, punkte: () => inUnits({ ...SPITZE, licht: [13, -1] }) } }, FEIN),
  stueck('effekte/goblinpfeil', { idle: still(goblin, SPITZE) }, FEIN),
];
