// Wildeber (Britannien): ersetzt den Wolf, darum dessen Bewegungen, Bildzahlen und Merkpunkte. Der heilige Keiler der Stämme rennt an und schlitzt von unten.
import { hex, klemme, M, MASSSTAB, mix, mix3, zufall, type Ebenen, type Stueck } from '../../core';
import { tupfer, wolke } from '../foes/dust';
import type { Glut } from '../foes/glow';
import type { P2 } from '../foes/rig';
import { bewegung, tod, type Wesen } from '../foes/stage';
import { MAGENTA, WEISSGLUT } from '../foes/tones';
import { huelle } from '../foes/wolfBody';
import type { Gerippe, Pose } from '../foes/wolfPose';
import { male } from './boarBody';
import { AUGEN } from './boarHead';
import { lauf, scharrt, SCHNAUBT, steht, stirbt, stoesst, STOSS, WUERFE } from './boarMoves';
import { ebergerippe } from './boarPose';

/** Maßstab und Sprungweite des Wolfs: Die Läufe stehen auf denselben Spuren. */
const FAKTOR = (0.45 * M) / 774, WEG = 1280, WEG_U = (WEG * FAKTOR) / MASSSTAB;
/** Spitze des nahen Hauers in Kopfeinheiten. */
const SPITZE: P2 = [200, -60];

const wesen: Wesen<Gerippe> = {
  faktor: FAKTOR, fein: 4, feld: [-760, -1080, 800, 60], male,
  anker: (g) => [g.o.x, g.o.y],
  leuchte: (l, g, wach) => {
    for (const a of AUGEN) l.auge({ ort: g.kopf(a.u, a.v), win: g.kopfW + 0.3, l: a.l, b: 8, k: wach });
  },
  merk: (g) => ({ spitze: g.kopf(...SPITZE), hand: g.bein.vn[4], auge: g.kopf(AUGEN[0].u, AUGEN[0].v) }),
};
const zu = (h: (i: number) => Pose) => (i: number) => ebergerippe(h(i));
const koerper = (g: Gerippe): P2[] => [0.08, 0.25, 0.42, 0.6, 0.78, 0.95].map((u, i) => huelle(g.rumpf).haut(u, i % 2 ? -0.4 : 0.4)).concat([g.kopf(120, 0), g.bein.hn[1]]);

/** Zwei Dampfstöße aus dem Rüssel: dicht am Rüssel schmal, vorn breit und dünn. */
function dampf(e: Ebenen, p: number): void {
  const r = zufall(45);
  for (const stoss of [0, 0.1]) for (let i = 0; i < 20; i++) {
    const [q, v, k] = [r(), r() - 0.5, r()], t = (p - SCHNAUBT - stoss - 0.02 * q) / 0.16;
    if (t <= 0 || t >= 1) continue;
    const g = ebergerippe(scharrt(SCHNAUBT + stoss)), [x, y] = g.kopf(322, 0), d = 250 * t ** 0.55 * (0.15 + 0.85 * q), w = g.kopfW + 0.3 + v * 0.7;
    wolke(e, FAKTOR, { ort: [x + Math.cos(w) * d, y + Math.sin(w) * d - 50 * t * t], r: 24 + 0.26 * d + 26 * k * t, tief: hex('#a8b4bc'), hell: hex('#f2f6f8'), deck: 0.55 * (1 - t) ** 0.6, seed: i + 1, dreh: i });
  }
}
/** Erde und Gras, die der scharrende Huf nach hinten schleudert. */
function erde(e: Ebenen, p: number): void {
  const r = zufall(44);
  for (const wurf of WUERFE) for (let n = 0; n < 16; n++) {
    const [vx, vy, k, gr] = [-(500 + 900 * r()), -(500 + 900 * r()), r(), 9 + 13 * r()], t = (p - wurf) * 2.86, y = -16 + vy * t + 3400 * t * t;
    if (t > 0 && y < -4) tupfer(e, FAKTOR, [200 + 120 * (k - 0.5) + vx * t, y], n + t * 12, [gr, gr * 0.7], k < 0.3 ? hex('#5c7a3c') : mix3(hex('#2e2018'), hex('#8c6a48'), k), 1, n);
  }
}

/** Zwei Bögen des Hauers, von unten nach oben. */
function riss(l: Glut, i: number): void {
  const k = i === STOSS ? 1 : i === STOSS + 1 ? 0.4 : 0;
  if (!k) return;
  for (const [d, b] of [[0, 13], [46, 8]]) {
    const lagen = Array.from({ length: 10 }, (_v, n) => ebergerippe(stoesst(mix(i - 1, i, n / 9))).kopf(SPITZE[0] + 26 + d, SPITZE[1] - 20));
    l.zug(lagen.map(([x, y], n) => [x, y, b * Math.sin((Math.PI * (n + 0.5)) / 10.5) ** 0.7]), (t, rand) => [mix3(mix3(MAGENTA, hex('#ff9ae8'), t), WEISSGLUT, klemme(t * 1.5 - 0.5)), k * (0.2 + 0.8 * t) * (1 - 0.6 * rand)]);
  }
}

export const wildeber: Stueck = {
  id: 'gegner/wildeber', masstab: MASSSTAB,
  bewegungen: {
    idle: bewegung(wesen, { frames: 12, fps: 5.5, gerippe: zu((i) => steht(i / 12)) }),
    lauf: bewegung(wesen, { frames: 14, fps: (14 * 5) / WEG_U, weg: WEG_U, gerippe: zu((i) => lauf(i / 14, WEG)) }),
    angriff: bewegung(wesen, { frames: 16, fps: 16, gerippe: zu(stoesst), feld: [-820, -1220, 1000, 60], danach: (_e, l, _g, i) => riss(l, i) }),
    heulen: bewegung(wesen, { frames: 16, fps: 5.6, gerippe: zu((i) => scharrt(i / 16)), feld: [-780, -1100, 1060, 60], danach: (e, _l, _g, i) => {
      erde(e, i / 16);
      dampf(e, i / 16);
    } }),
    death: tod(wesen, { frames: 17, fps: 16, gerippe: zu(stirbt), feld: [-900, -1120, 860, 60] }, { treffer: [290, -500], von: 6, bis: 14.5, gross: 860, herz: (g) => huelle(g.rumpf).haut(0.6, 0.2), koerper, seed: 63 }),
  },
};
