// Zeichen der Ausrüstung (Gürtel, Bogen, Schwert, Rüstung) und der Zahlstellen (Banner, Schild).
import { Blatt, glied, hex, klemme, kurve, mix3, type Ebenen, type Gl, type Pt, type Stueck } from '../../core';
import { FEIN, fertig, GOLD, GOLD_D, GOLD_H, holz, kippe, lage, LEDER, LEDER_D, metall, oval, STAHL, STAHL_D, STAHL_H, stoff, still, stueck, type Farbe, type P2 } from './common';
import { fahnenstab, fahnentuch, schnur } from './flag';
import { zeichenglut } from './resourceIcons';
import { rundschild, WAPPEN } from './shield';

const blatt = () => new Blatt(62, 62, 9, -31, -54);
const LEDERFARBE: Farbe = stoff(hex('#8a5836'), LEDER_D, 9, 6), STIEL = holz(3, 1.57, hex('#9a6f48'), hex('#5a3b26'), hex('#c99c68')), KLINGE = metall(STAHL, STAHL_D, STAHL_H, 1.57, 5, 2);

/** Hammer, am Kopf aufgehängt: Kopf in (x, y), Stiel nach unten. */
export function hammer(b: Blatt, x: number, y: number, w: number, s: number): void {
  const l = lage(x, y, w, s);
  b.form(glied(l.gl([[0, -2, 1.5], [0, 12, 1.4], [0, 25, 1.8]])), { f: STIEL, rund: 1.4 * s, ao: 0.5, aoR: 1.6 * s, win: w + 1.57 });
  b.form(kurve(l.pt([[-8.5, -4.6, 1], [-3, -3.8, 1], [3, -3.8, 1], [8.6, -5, 1], [8.6, 3.4, 1], [3, 2.6, 1], [-3, 2.6, 1], [-8.5, 3.2, 1]])), { f: metall(STAHL, STAHL_D, STAHL_H, w, 7, 4), rund: 2.2 * s, ao: 0.6, aoR: 1.6 * s, glanz: 0.9, win: w });
}

/** Axt: Stiel nach unten, Schneide nach rechts. */
export function axt(b: Blatt, x: number, y: number, w: number, s: number): void {
  const l = lage(x, y, w, s);
  b.form(glied(l.gl([[0, -5.5, 1.3], [0.3, 10, 1.3], [-0.6, 26, 1.8]])), { f: STIEL, rund: 1.4 * s, ao: 0.5, aoR: 1.6 * s, win: w + 1.57 });
  b.form(kurve(l.pt([[-3, -3.6, 1], [3, -3.4], [7, -6.4], [11.4, -9, 1], [13.6, -1], [11, 7.4, 1], [7, 3.8], [3, 2.6], [-3, 2.8, 1]])), { f: metall(STAHL, mix3(STAHL, STAHL_D, 0.6), STAHL_H, w + 1.2, 15 * s, 2), rund: 2 * s, ao: 0.6, aoR: 1.6 * s, glanz: 0.9, win: w + 1.4 });
  b.strich(l.gl([[11.2, -8, 0.4], [13, -1, 0.75], [10.8, 6.4, 0.4]]), [1.05, 1.08, 1.1], { glanz: 1 });
}

/** Schlaufe am Gürtel, in der ein Stiel steckt. */
const schlaufe = (b: Blatt, x: number, y: number, w: number) => b.strich(lage(x, y, w).gl([[-3.2, -1, 1.3], [0, 0.2, 1.6], [3.2, -1, 1.3]]), hex('#5a3522'), { ao: 0.6, aoR: 1.4 });

/** Werkzeuggürtel: liegt als Ring, vorn die Schnalle; Hammer und Axt hängen mit dem Kopf nach unten heraus. */
function guertel(): Ebenen {
  const b = blatt(), vorn: Gl[] = [[-23, -34, 3.2], [-15, -27, 3.7], [0, -23.6, 3.9], [15, -27, 3.7], [23, -34, 3.2]];
  b.form(glied([[-23, -34, 2.8], [-12, -39.4, 2.6], [0, -40.6, 2.5], [12, -39.4, 2.6], [23, -34, 2.8]]), { f: hex('#4d2f20'), rund: 2, lk: 0.7, win: 0 });
  b.form(glied(vorn), { f: LEDERFARBE, rund: 3, ao: 0.5, aoR: 2, win: 0.1 });
  for (const d of [-2.7, 2.7]) for (let i = 0; i < 13; i++) {
    const t = i / 12, x = -21 + 42 * t, y = -23.7 - 9.2 * Math.abs(t * 2 - 1) ** 1.7 + d;
    b.strich([[x, y, 0.34], [x + 1.5, y, 0.34]], hex('#d8b07a'));
  }
  hammer(b, -17.4, -6.4, Math.PI + 0.24, 0.98);
  axt(b, 16.6, -9, Math.PI - 0.22, 0.98);
  schlaufe(b, -13.2, -25.4, 0.24);
  schlaufe(b, 13, -25.4, -0.22);
  b.form(kurve([[-6, -29.4, 1], [6, -29.4, 1], [6.2, -17.6, 1], [-6.2, -17.6, 1]]), { f: (x, y) => mix3(GOLD, x + y < -23 ? GOLD_H : GOLD_D, 0.5), rund: 1.6, ao: 0.6, aoR: 1.8, glanz: 1 });
  b.form([[-3.4, -26.8], [3.4, -26.8], [3.4, -20.2], [-3.4, -20.2]], { f: LEDER_D, rund: 1, flach: -1, ao: 0, lk: 0.6 });
  b.strich([[-4.8, -23.5, 1], [3.8, -23.5, 0.9]], GOLD_H, { glanz: 1, ao: 0.4, aoR: 0.8 });
  const e = fertig(b, FEIN);
  zeichenglut(e);
  return e;
}

/** Bogen mit gespannter Sehne und aufgelegtem Pfeil. */
function bogen(): Ebenen {
  const b = blatt(), l = lage(-2, -21, 0.32), arm: Gl[] = [[-6.5, -23, 0.8], [-3, -21.6, 1.3], [4, -14, 1.9], [7.8, -5, 2.2], [8.2, 0, 2.3], [7.8, 5, 2.2], [4, 14, 1.9], [-3, 21.6, 1.3], [-6.5, 23, 0.8]];
  b.strich(l.gl([[-4.4, -21.6, 0.42], [-10, 0, 0.42], [-4.4, 21.6, 0.42]]), hex('#efe4c8'));
  b.form(glied(l.gl(arm)), { f: holz(5, 1.9, hex('#a5642f'), hex('#5c3216'), hex('#dd9a58')), rund: 1.7, ao: 0.3, glanz: 0.4, win: 1.9 });
  b.form(glied(l.gl([[8.1, -4.6, 2.6], [8.3, 0, 2.7], [8.1, 4.6, 2.6]])), { f: LEDER, rund: 1.8, ao: 0.4, aoR: 1 });
  for (const v of [-3, 0, 3]) b.strich(l.gl([[5.8, v - 0.7, 0.4], [10.8, v + 0.7, 0.4]]), GOLD, { glanz: 1 });
  b.strich(l.gl([[-13, 0, 0.95], [22, 0, 0.9]]), hex('#d3b07a'), { ao: 0.4, aoR: 1 });
  b.form(l.li([[21, -2.7], [28.6, 0], [21, 2.7], [22.4, 0]]), { f: STAHL_H, rund: 1, glanz: 1, ao: 0.3 });
  for (const s of [-1, 1]) b.form(kurve(l.pt([[-13.6, 0, 1], [-15.4, s * 3, 1], [-9, s * 3, 1], [-6, 0, 1]])), { f: hex('#c4412f'), rund: 1, ao: 0.2, win: 0.6 });
  const e = fertig(b, FEIN);
  zeichenglut(e);
  return e;
}

/** Schwert: Klinge mit Hohlkehle, Parierstange und Knauf aus Gold. */
export function schwert(b: Blatt, x: number, y: number, w: number, s: number): void {
  const l = lage(x, y, w, s);
  b.form(l.li([[-2.9, 0], [-2.6, -27], [0, -33.4], [0, 0]]), { f: (u, v) => mix3(KLINGE(u, v), STAHL_D, 0.3), rund: 1.6 * s, ao: 0.4, aoR: 1.6 * s, glanz: 0.8, win: w + 1.57 });
  kippe(b, -0.5 * Math.cos(w), -0.4 * Math.sin(w) - 0.1);
  b.form(l.li([[0, 0], [0, -33.4], [2.6, -27], [2.9, 0]]), { f: (u, v) => mix3(KLINGE(u, v), STAHL_H, 0.45), rund: 1.6 * s, ao: 0, glanz: 1, win: w + 1.57 });
  kippe(b, 0.55 * Math.cos(w), 0.4 * Math.sin(w) - 0.1);
  b.strich(l.gl([[0, -2, 0.75], [0, -20, 0.6], [0, -25, 0.2]]), STAHL_D);
  b.form(glied(l.gl([[0, 1, 1.5], [0, 9.4, 1.4]])), { f: LEDER, rund: 1.4 * s, ao: 0.3 });
  for (const v of [2.8, 5, 7.2]) b.strich(l.gl([[-1.6, v - 0.5, 0.35], [1.6, v + 0.5, 0.35]]), GOLD_D);
  b.form(glied(l.gl([[-8.4, -0.4, 1.5], [-4, 0.6, 1.3], [4, 0.6, 1.3], [8.4, -0.4, 1.5]])), { f: (u) => mix3(GOLD, GOLD_H, klemme((u - x) / 12)), rund: 1.5 * s, ao: 0.5, aoR: 1.4 * s, glanz: 1, win: w });
  b.form(oval(...l.p(0, 11.4), 2.5 * s, 2.5 * s), { f: GOLD, rund: 1.6 * s, ao: 0.4, aoR: s, glanz: 1 });
  b.strich(l.gl([[0, 11.4, 1.2], [0.1, 11.4, 1.2]]), hex('#c01c2e'), { glanz: 1 });
}

function schwertzeichen(): Ebenen {
  const b = blatt();
  schwert(b, -5, -13.4, 0.42, 0.96);
  const e = fertig(b, FEIN);
  zeichenglut(e).stern(7.4, -39, 6.5, 0.6);
  return e;
}

/** Brustpanzer mit Halsausschnitt, Schulterstücken und Messingkante. */
function ruestung(): Ebenen {
  const b = blatt(), f = metall(hex('#97a0ac'), hex('#565e6e'), hex('#dfe6ea'), 1.57, 13, 1), kante = (p: Gl[]) => b.strich(p, GOLD, { glanz: 1, ao: 0.4, aoR: 1 });
  b.form(kurve([[-9, -36, 1], [-4.6, -30.6], [4.6, -30.6], [9, -36, 1], [5, -39.4], [-5, -39.4]]), { f: hex('#241a18'), rund: 2, lk: 0.4 });
  for (const s of [-1, 1]) for (const [y, w] of [[-3, 9.6], [-7.4, 9]] as P2[]) b.form(kurve([[0, y - 4, 1], [s * w, y - 4.4, 1], [s * (w + 2.4), y + 3, 1], [s * 5, y + 4.6], [0, y + 3.4, 1]]), { f, rund: 1.8, ao: 0.5, aoR: 1.4, glanz: 0.8, win: 0 });
  const brust: Pt[] = [[-9.4, -36.4, 1], [-4.6, -29.6], [0, -28.4], [4.6, -29.6], [9.4, -36.4, 1], [14, -34], [13, -27], [15.6, -20], [13.6, -12], [10.6, -8.6, 1], [0, -6.8], [-10.6, -8.6, 1], [-13.6, -12], [-15.6, -20], [-13, -27], [-14, -34]];
  b.form(kurve(brust), { f, rund: 9, ao: 0.6, aoR: 2, glanz: 0.9, win: 1.57 });
  b.wulst(glied([[0, -27, 0.8], [0, -9, 0.8]]), 1, 1.2, 0.35).wulst(oval(-6.4, -20.4, 5.6, 5), 0.7, 2.4, 0.1).wulst(oval(6.4, -20.4, 5.6, 5), 0.7, 2.4, 0.16).wulst(glied([[-11, -14.4, 0.6], [0, -11.6, 0.9], [11, -14.4, 0.6]]), -1, 1, -0.3);
  kante([[-9, -35, 1], [-4.6, -29.2, 1], [0, -28, 1], [4.6, -29.2, 1], [9, -35, 1]]);
  kante([[-10.4, -9.4, 1.2], [0, -7.6, 1.3], [10.4, -9.4, 1.2]]);
  for (const s of [-1, 1]) {
    b.form(kurve([[s * 8, -36.6], [s * 14, -39], [s * 20.4, -34], [s * 22, -26, 1], [s * 15.6, -24.6], [s * 10.6, -29]]), { f, rund: 4, ao: 0.6, aoR: 2, glanz: 0.9, win: 0.6 });
    b.wulst(glied([[s * 11, -31.6, 0.4], [s * 16, -30.6, 0.7], [s * 21, -30.6, 0.4]]), -1, 0.8, -0.4);
    kante([[s * 11.4, -28.4, 0.8], [s * 15.8, -25.2, 0.9], [s * 21.6, -26.4, 0.8]]);
    b.strich([[s * 9.8, -33.6, 1.1], [s * 9.9, -33.5, 1.1]], GOLD_H, { glanz: 1, ao: 0.4, aoR: 0.8 });
  }
  const e = fertig(b, FEIN);
  zeichenglut(e).stern(-6, -23, 6, 0.4, [0.9, 0.95, 1]);
  return e;
}

/** Zahlstelle fürs Banner: kleine Fahne am kurzen Stab. */
function bannerzeichen(): Ebenen {
  const b = blatt(), x = -15.4;
  fahnenstab(b, x, 0, -36.4, 1.4);
  fahnentuch(b, { x: x + 1, y: -34.6, l: 35, h: 23, t: 0.12 }, WAPPEN['@spieler1']);
  for (const y of [-33, -13.4]) schnur(b, x, y, 1.4);
  const e = fertig(b, FEIN);
  zeichenglut(e);
  return e;
}

/** Zahlstelle fürs Schild. */
function schildzeichen(): Ebenen {
  const b = blatt();
  rundschild(b, 0, -20.4, 20.4, WAPPEN['@spieler1']);
  const e = fertig(b, FEIN);
  zeichenglut(e).stern(-1.6, -22.4, 6.5, 0.5);
  return e;
}

const EINZELN: [string, () => Ebenen][] = [['icon-guertel', guertel], ['icon-bogen', bogen], ['icon-schwert', schwertzeichen], ['icon-ruestung', ruestung], ['zahlstelle-banner', bannerzeichen], ['zahlstelle-schild', schildzeichen]];
export const ausruestung: Stueck[] = EINZELN.map(([n, male]) => stueck(`icons/${n}`, { idle: still(male) }, FEIN));
