// Schwarzer Hund (Britannien): ersetzt den Alphawolf, darum dessen Bewegungen, Bildzahlen und Merkpunkte. Ein Geisterhund der Moore mit einem Auge, seine Pfoten lösen sich in Nebel auf.
import { glatt, hex, klemme, M, MASSSTAB, mix3, zufall, type Ebenen, type Stueck } from '../../core';
import { wolke } from '../foes/dust';
import type { Glut } from '../foes/glow';
import { TAU, type P2 } from '../foes/rig';
import { bewegung, tod, type Wesen } from '../foes/stage';
import { MAGENTA, VIOLETT, WEISSGLUT } from '../foes/tones';
import { huelle } from '../foes/wolfBody';
import { beisst, BISS, heult, lauf, steht, stirbt } from '../foes/wolfMoves';
import { gerippe, type Gerippe, type Pose } from '../foes/wolfPose';
import { male } from './houndBody';
import { AUGE } from './houndHead';

const DICHTE = 36, FAKTOR = ((0.62 * M) / 774) * (DICHTE / MASSSTAB), WEG = 1280, WEG_U = (WEG * FAKTOR) / DICHTE;
const GLUT = hex('#ff5a2c'), NEBEL = hex('#7c8cab'), NEBEL_H = hex('#c6d4ea');

/** Haltung des Hunds: Kopf tiefer als beim Wolf, Rute hängt, Ketten schleppen nach. */
const hund = (o: Pose, zug: number, pendel: number, schlag = 1): Pose => ({ ...o, hals: o.hals + 0.2, kopf: o.kopf + 0.04, rute: o.rute * 0.75 + 0.42, zug, pendel, schlag });
const HALTUNG = {
  idle: (i: number) => hund(steht(i / 12), 0, 0.07),
  lauf: (i: number) => hund(lauf(i / 14, WEG), 0.85, 0.34),
  angriff: (i: number) => hund(beisst(i), 0.9 * glatt(2.4, 4, i) * glatt(8, 5.5, i), 0.16),
  heulen: (i: number) => hund(heult(i / 16), 0, 0.13, 2),
  death: (i: number) => hund(stirbt(i), 0.5 * glatt(0, 1.5, i) * glatt(7, 3, i), 0.1 * glatt(9, 5, i)),
};

/** Das eine Auge: Glutkern mit flackerndem Hof, im Lauf zieht es einen Schweif. */
function auge(l: Glut, g: Gerippe, wach: number): void {
  const ort = g.kopf(AUGE[0] * 1.1, AUGE[1] * 1.1), f = 1 + 0.12 * Math.sin(TAU * g.o.wph * 2);
  l.schein(ort, 130 * f, MAGENTA, 0.55 * wach).schein(ort, 62, GLUT, 1.1 * wach, 1.2).schein(ort, 34, [1, 0.86, 0.6], 1.5 * wach, 0.8);
  const zug = g.o.zug ?? 0;
  if (zug > 0.3) l.zug([[...ort, 17], [ort[0] - 110 * zug, ort[1] - 14, 10], [ort[0] - 240 * zug, ort[1] - 6, 1]], (t, rand) => [mix3(GLUT, MAGENTA, t), 0.55 * wach * (1 - t) * (1 - rand)]);
}
/** Kalter Saum, der vom Rücken abweht. */
function saum(l: Glut, g: Gerippe, k: number): void {
  const h = huelle(g.rumpf);
  for (let i = 0; i < 7; i++) {
    const [x, y] = h.haut(0.06 + i * 0.14, -1), s = Math.sin(TAU * (g.o.wph + i * 0.37)), L = 140 + 50 * s;
    l.zug([[x, y + 10, 8], [x - L * 0.4, y - 22 - 12 * s, 17], [x - L * 0.75, y - 36 + 14 * s, 13], [x - L, y - 62, 2]], (t, rand) => [mix3(hex('#7f9fe0'), VIOLETT, t), 0.24 * k * (1 - rand) * (1 - t) * (0.65 + 0.35 * s)]);
  }
}

const wesen: Wesen<Gerippe> = {
  faktor: FAKTOR, masstab: DICHTE, fein: 4, feld: [-960, -960, 800, 60], male,
  anker: (g) => [g.o.x, g.o.y],
  leuchte: (l, g, wach) => {
    auge(l, g, wach);
    saum(l, g, wach);
  },
  merk: (g) => ({ spitze: g.kopf(232, 28), hand: g.bein.vn[4], auge: g.kopf(AUGE[0] * 1.1, AUGE[1] * 1.1) }),
};

/** Die Läufe verblassen zum Boden hin, um jede Pfote wallt Nebel; p = Anteil des Umlaufs, die Schwaden schließen sich. */
function nebel(e: Ebenen, g: Gerippe, p: number, k = 1): void {
  const { w, h } = e.farbe, oben = e.fy - 150 * FAKTOR, r = zufall(17);
  for (let y = Math.max(0, Math.floor(oben)); y < h; y++) {
    const a = 1 - 0.62 * k * glatt(oben, e.fy, y);
    for (const b of [e.farbe, e.normal]) if (b) for (let i = y * w * 4; i < (y + 1) * w * 4; i++) b.d[i] *= a;
  }
  for (const b of ['hf', 'vf', 'hn', 'vn'] as const) for (let n = 0; n < 11; n++) {
    const [q, v, gr] = [r(), r(), r()], t = (p + q) % 1, [x, y] = g.bein[b][g.bein[b].length - 1], zug = 1 + 1.6 * (g.o.zug ?? 0);
    wolke(e, FAKTOR, { ort: [x + 30 - 120 * t * zug + 130 * (v - 0.5), Math.min(-16, y + 6 - 74 * t * (0.4 + v))], r: 34 + 44 * gr + 34 * t, tief: NEBEL, hell: NEBEL_H, deck: 0.33 * k * Math.sin(Math.PI * t), seed: n + 3, dreh: n });
  }
}

/** Zuschnappen: Die Spuren der Fänge schnellen zusammen. */
function biss(l: Glut, g: Gerippe, i: number): void {
  const k = i === BISS ? 1 : i === BISS + 1 ? 0.35 : 0;
  if (k) for (const [x, s, L] of [[246, -1, 1], [204, -1, 0.7], [232, 1, 0.8], [192, 1, 0.6]]) {
    const y = 18 + s * 8, p = (t: number): P2 => g.kopf(x + 16 * t * t, y + s * 106 * L * t);
    l.zug([[...p(1), 1], [...p(0.6), 6], [...p(0.2), 8], [...p(0), 3]], (t, rand) => [mix3(MAGENTA, WEISSGLUT, t), k * (0.3 + 0.7 * t) * (1 - 0.5 * rand)]);
  }
}
/** Grabeskalter Atem beim Heulen. */
function atem(e: Ebenen, p: number): void {
  for (let i = 0; i < 12; i++) {
    const geburt = 0.24 + i * 0.042, t = (p - geburt) / 0.22;
    if (t <= 0 || t >= 1) continue;
    const g = gerippe(HALTUNG.heulen(geburt * 16)), [x, y] = g.kopf(228, 30), w = g.kopfW + 0.15 + (i % 3) * 0.12;
    wolke(e, FAKTOR, { ort: [x + Math.cos(w) * 130 * t, y + Math.sin(w) * 130 * t], r: 24 + 52 * t, tief: NEBEL, hell: NEBEL_H, deck: 0.5 * (1 - t), seed: i + 1, dreh: i });
  }
}

const koerper = (g: Gerippe): P2[] => [0.08, 0.25, 0.42, 0.6, 0.78, 0.95].map((u, i) => huelle(g.rumpf).haut(u, i % 2 ? -0.4 : 0.4)).concat([g.kopf(120, 0), g.bein.hn[1]]);
const zu = (n: keyof typeof HALTUNG) => (i: number) => gerippe(HALTUNG[n](i));

export const schwarzerHund: Stueck = {
  id: 'gegner/schwarzer-hund', masstab: DICHTE,
  bewegungen: {
    idle: bewegung(wesen, { frames: 12, fps: 5.5, gerippe: zu('idle'), danach: (e, _l, g, i) => nebel(e, g, i / 12) }),
    lauf: bewegung(wesen, { frames: 14, fps: (14 * 5) / WEG_U, weg: WEG_U, gerippe: zu('lauf'), danach: (e, _l, g, i) => nebel(e, g, i / 14) }),
    angriff: bewegung(wesen, { frames: 16, fps: 16, gerippe: zu('angriff'), feld: [-1000, -1050, 1120, 60], danach: (e, l, g, i) => {
      nebel(e, g, i / 16);
      biss(l, g, i);
    } }),
    heulen: bewegung(wesen, { frames: 16, fps: 5.6, gerippe: zu('heulen'), feld: [-960, -1200, 800, 60], danach: (e, _l, g, i) => {
      nebel(e, g, i / 16);
      atem(e, i / 16);
    } }),
    death: tod(wesen, { frames: 17, fps: 16, gerippe: zu('death'), feld: [-1050, -1000, 960, 60], danach: (e, _l, g, i) => nebel(e, g, i / 16, klemme(1 - i / 9)) }, { treffer: [290, -560], von: 6, bis: 14.5, gross: 860, herz: (g) => huelle(g.rumpf).haut(0.6, 0.2), koerper, seed: 64 }),
  },
};
