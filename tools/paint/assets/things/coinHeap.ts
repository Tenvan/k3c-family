// Haufen aus Goldmünzen in drei Größen, für viele Münzen an einer Stelle: ein flacher Hügel, dessen Münzen kreuz und quer liegen,
// einzelne sind an den Fuß gerollt.
import { Blatt, hash2, hex, klemme, kurve, mix3, type Ebenen, type Pt, type Stueck } from '../../core';
import { FEIN, fertig, kippe, lage, oval, still, stueck } from './common';
import { KRONE, RAND } from './coins';
import { Glut, GLUT_GOLD } from './glow';

const FELD = hex('#a8661a'), PRAEGE = hex('#ffd96a'), KANTE = hex('#8a5a1e'), TIEF = hex('#4a2a0c'), HELL = hex('#ffe08a');
/** Halbmesser und Dicke einer liegenden Münze, etwas kleiner als die springende. */
const R = 9.6, DICK = 2.6;

/** Liegende Münze: `platt` = Höhe zu Breite, `w` = Neigung im Bild, `ton` macht sie heller oder tiefer. */
function liegt(b: Blatt, x: number, y: number, platt: number, w: number, ton: number): void {
  const ry = R * platt, d = DICK * (1 - platt * 0.55), l = lage(x, y - d, w), o = lage(0, 0, w).p(0, d);
  const f = (c: typeof RAND) => mix3(c, ton > 0 ? HELL : TIEF, Math.abs(ton));
  const oben = oval(x, y - d, R, ry, w), unten = oval(x + o[0], y - d + o[1], R, ry, w), n = oben.length, h = n / 2;
  b.form([...unten.slice(0, h + 1), ...oben.slice(h), oben[0]], { f: f(KANTE), rund: 1.4, ao: 0.6, aoR: 3, glanz: 0.8, win: 0 });
  for (let i = 2; i < h - 1; i += 2) b.strich([[...unten[i], 0.3], [...oben[i], 0.3]], f(RAND), { glanz: 1 });
  b.form(oben, { f: f(RAND), rund: 1.6, ao: 0.15, aoR: 1, glanz: 1, win: w });
  kippe(b, Math.sin(w) * 0.5, -0.55 + platt * 0.4);
  b.form(oval(x, y - d, R * 0.74, ry * 0.7, w), { f: f(FELD), rund: 1.2, flach: -1, ao: 0.2, aoR: 0.8, glanz: 0.6, win: w });
  if (platt > 0.3) b.form(kurve(l.pt(KRONE.map(([u, v, e]): Pt => [u * 0.74, v * 0.74 * platt + 0.3, e])), true, 3), { f: f(PRAEGE), rund: 1, ao: 0.4, aoR: 0.8, glanz: 1, win: 1.5 });
}

interface Haufen { halb: number; hoch: number; dicht: number; los: number; seed: number }

/** Hügel der halben Breite `halb` und Höhe `hoch` aus Münzen im Abstand `dicht`, `los` weitere liegen am Fuß. */
function haufen({ halb, hoch, dicht, los, seed }: Haufen): Ebenen {
  const b = new Blatt(halb * 2 + 64, hoch + 44, 10, -halb - 32, -hoch - 32), z = (i: number, k: number) => hash2(i, seed + k);
  const profil = (u: number) => hoch * (1 - Math.abs(u) ** 2.2) * (0.9 + 0.1 * Math.sin(u * 7 + seed));
  const umriss: Pt[] = Array.from({ length: 13 }, (_v, i) => { const u = i / 6 - 1; return [u * (halb - 4), 1 - profil(u) * 0.86, 1]; });
  b.form(kurve([...umriss, [halb * 0.6, 5, 1], [-halb * 0.6, 5, 1]], true, 4), { f: mix3(KANTE, TIEF, 0.45), rund: 6, ao: 0.3, aoR: 4, glanz: 0.5 });
  // Reihen von oben nach unten: Die Münzen am Hang vorn liegen über denen dahinter, die unterste Reihe schließt den Fuß
  const reihen = Math.max(3, Math.round(hoch / 5.5)), lagen: { i: number; u: number; y: number }[] = [];
  for (let k = 0; k < reihen; k++) {
    const s = 1 - k / (reihen - 1), weit = Math.min(0.97, (1 - s) ** 0.45 * 0.8 + 0.24), m = Math.max(2, Math.round((weit * halb * 2) / dicht));
    for (let j = 0; j < m; j++) { const i = k * 40 + j, u = (((j + 0.5 + (z(i, 1) - 0.5) * 0.7) / m) * 2 - 1) * weit; lagen.push({ i, u, y: 4.5 - profil(u) * klemme(s + (z(i, 2) - 0.5) * (k === reihen - 1 ? 0 : 0.16)) }); }
  }
  for (const { i, u, y } of lagen.sort((p, q) => p.y - q.y)) liegt(b, u * halb, y, 0.24 + 0.4 * z(i, 3), u * 0.42 + (z(i, 4) - 0.5) * 0.7, (z(i, 5) - 0.42) * 0.42);
  for (let i = 0; i < los; i++) { const q = i % 2 ? 1 : -1; liegt(b, q * (halb + 4 + 16 * z(i, 6)), 5 - 3 * z(i, 7), 0.26 + 0.1 * z(i, 8), (z(i, 9) - 0.5) * 0.2, -0.05); }
  const e = fertig(b, FEIN), g = new Glut(e, FEIN);
  g.eigen(0.16).schein(0, -hoch * 0.45, halb * 0.9, GLUT_GOLD, 0.12, 1.6, 0.7);
  for (let i = 0; i < 2 + halb / 14; i++) { const u = (z(i, 11) * 2 - 1) * 0.7; g.stern(u * halb, 2 - profil(u) * (0.5 + 0.45 * z(i, 12)), 6 + 4 * z(i, 13), 0.8); }
  return e;
}

/** Stufen nach Zahl der Münzen: ab 6, ab 14, ab 32 (`coin_heap.rs`). */
export const muenzhaufen: Stueck = stueck('objekte/muenzhaufen', {
  klein: still(() => haufen({ halb: 25, hoch: 13, dicht: 11, los: 2, seed: 3 })),
  mittel: still(() => haufen({ halb: 43, hoch: 22, dicht: 11, los: 3, seed: 8 })),
  gross: still(() => haufen({ halb: 68, hoch: 33, dicht: 11.5, los: 4, seed: 14 })),
}, FEIN);
