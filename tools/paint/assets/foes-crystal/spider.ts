// Kristallspinne: 0,6 M. Acht Klingenbeine tragen einen Leib aus Rauchkristall; im Angriff bäumt sie sich auf und stößt mit den vorderen zu.
import { hex, klemme, M, type Ebenen, type Stueck } from '../../core';
import { zwischen, type P2 } from '../foes/rig';
import type { Glut } from '../foes/glow';
import { bewegung, tod, type Wesen } from '../foes/stage';
import { blitzstern, splitterflug } from './burst';
import { herzglut, rissglut, schimmer, schlitz, widerschein } from './shine';
import { AUGEN, herz, male, risse } from './spiderBody';
import { laeuft, PLATZT, steht, stirbt, stoesst, STOSS, STOSSBILDER } from './spiderMoves';
import { bauch, gerippe, herzort, type Bein, type Gerippe, type Pose } from './spiderPose';
import { sichel } from './swipe';

/** Eine Spur gröber als üblich: Die erhobenen Klingen brauchen ein hohes Blatt. */
const MASSSTAB = 43.5;
const FAKTOR = (((0.6 * M) / 1000) * MASSSTAB) / 45.3;
/** Units je Umlauf bei 5 Units je Sekunde. */
const WEG = 2.3;
const FPS = 16;
const wesen: Wesen<Gerippe> = {
  faktor: FAKTOR, masstab: MASSSTAB, fein: 5, feld: [-1100, -1150, 1150, 45], male,
  anker: (g) => g.K(0, 0).map((v, i) => v + (i ? 385 : -70)) as P2,
  leuchte: (l, g, wach) => {
    const k = g.o.glut * wach;
    if (g.o.bruch < 0.02) {
      for (const p of risse(g)) rissglut(l, p, 0.8 * k);
      herzglut(l, herz(g), k, g.o.ph);
      widerschein(l, [{ ort: herzort(g), r: 330, k: 0.75 * k }, { ort: g.kopf(60, -20), r: 150, k: 0.16 * k }]);
      schimmer(l, bauch(g), 300, 0.16 * k, g.o.ph, [0.4, 0.62, 1]);
    }
    for (const a of AUGEN) schlitz(l, { ort: g.kopf(a.u, a.v), win: ((g.o.neig + g.o.kopf) * Math.PI) / 180 + 0.3, l: a.l, b: a.b, k: wach * klemme(1 - g.o.bruch * 9) });
  },
  merk: (g) => ({ spitze: g.bein.n1.fuss, hand: g.kopf(90, 40), auge: g.kopf(82, 12) }),
};
const zu = (h: (i: number) => Pose) => (i: number) => gerippe(h(i));
/** Der Haufen aus Splittern, aus dem im Tod Rauch steigt. */
const koerper = (): P2[] => [[-520, -70], [-330, -90], [-150, -80], [40, -70], [230, -60], [430, -50]];

/** Beide Klingenbeine ziehen eine Spur von ihrer erhobenen Spitze bis zum Einschlag, dort spritzen Splitter. */
function einschlag(e: Ebenen, l: Glut, i: number): void {
  // Die Spitze schwingt im Bogen nach vorn herunter, nicht auf der Sehne zwischen den beiden Bildern
  const von = gerippe(stoesst(STOSS - 1)), bis = gerippe(stoesst(STOSS));
  const bahn = (b: Bein) => (q: number): [P2, P2] => {
    const a = von.bein[b], z = bis.bein[b], t = klemme(q), weit = Math.max(a.fuss[0], z.fuss[0]) + 260;
    const bogen = (n: 0 | 1, mitte: number) => z.fuss[n] * (1 - t) ** 2 + 2 * mitte * t * (1 - t) + a.fuss[n] * t * t, spitze: P2 = [bogen(0, weit), bogen(1, a.fuss[1] * 0.8)], knie = zwischen(z.knie, a.knie, t);
    return [zwischen(knie, spitze, 0.5), spitze];
  };
  const ansatz = (b: Bein) => (q: number): [P2, P2] => {
    const g = gerippe(stoesst(i - q)).bein[b];
    return [zwischen(g.knie, g.fuss, 0.55), g.fuss];
  };
  for (const [b, k] of [['f1', 0.8], ['n1', 1.6]] as [Bein, number][]) {
    if (i === STOSS - 1) sichel(e, l, { bahn: ansatz(b), lang: 0.7, k: 0.5 * k, glut: 0.4 });
    if (i === STOSS) sichel(e, l, { bahn: bahn(b), lang: 1, k, glut: 0.5, alt: 0.7 });
  }
  const s = (i - STOSS + 0.7) / FPS;
  if (s > 0 && s < 0.12) blitzstern(l, [bis.bein.n1.fuss[0], -10], 300, i === STOSS ? 1 : 0.4, [0.5, 0.8, 1], 6);
  for (const [b, zahl] of [['f1', 8], ['n1', 16]] as [Bein, number][]) splitterflug(e, l, { ort: [bis.bein[b].fuss[0], -12], s, gross: 280, zahl, w: 0, streu: 2, seed: 70 + zahl, staub: 6 });
}

/** Tod: Der Herzstein platzt mit einem Lichtstoß, zwei Schritte später schlägt der Leib auf und zerspringt. */
function zerbricht(e: Ebenen, l: Glut, i: number): void {
  const t = (i * 16) / 13, ort = herzort(gerippe(stirbt(PLATZT))), boden: P2 = [-160, -20], s = (t - PLATZT) / FPS;
  if (s > 0 && s < 0.06) blitzstern(l, ort, 330, 1 - s * 8, [1, 0.55, 0.95], 9);
  splitterflug(e, l, { ort, s, gross: 260, zahl: 16, streu: 5, seed: 91, farbe: hex('#8a4a9a') });
  splitterflug(e, l, { ort: boden, s: (t - 7.1) / FPS, gross: 520, zahl: 10, streu: 2.6, seed: 92, staub: 9, farbe: hex('#3a3570') });
}

export const kristallspinne: Stueck = {
  id: 'gegner/kristallspinne', masstab: MASSSTAB,
  bewegungen: {
    idle: bewegung(wesen, { frames: 12, fps: 7, gerippe: zu((i) => steht(i / 12)) }),
    lauf: bewegung(wesen, { frames: 16, fps: (16 * 5) / WEG, weg: WEG, gerippe: zu((i) => laeuft(i / 16, (WEG * MASSSTAB) / FAKTOR)) }),
    angriff: bewegung(wesen, { frames: STOSSBILDER, fps: FPS, gerippe: zu(stoesst), feld: [-1150, -1900, 1420, 45], danach: (e, l, _g, i) => einschlag(e, l, i) }),
    death: tod(wesen, { frames: 17, fps: FPS, gerippe: zu(stirbt), feld: [-1250, -1250, 1250, 45], danach: (e, l, _g, i) => zerbricht(e, l, i) },
      { treffer: [210, -400], von: 10.2, bis: 15.4, gross: 820, herz: () => [-90, -120], koerper, seed: 43 }),
  },
};
