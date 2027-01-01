// Skarabäen (Nil): ersetzen die Ratte des Rattenschwarms, darum deren Bildzahlen, Weg und Treffer. Ein Bild ist ein Knäuel aus fünf Käfern, das Spiel zeichnet vier davon versetzt.
import { glatt, hex, klemme, M, MASSSTAB, mix, mix3, zufall, type Ebenen, type Gl, type Stueck } from '../../core';
import { wolke } from '../foes/dust';
import type { Glut } from '../foes/glow';
import type { P2 } from '../foes/rig';
import { bewegung, tod, type Wesen } from '../foes/stage';
import { MAGENTA, WEISSGLUT } from '../foes/tones';
import { AUGE, male } from './scarabBody';
import { AUFPRALL, beisst, BISS, BISSBILDER, lauf, steht, stirbt, type Kaefer, type Knaeuel } from './scarabPose';

/** Höhe der Ratte in Einheiten; daraus der Maßstab. */
const HOCH = 318;
const FAKTOR = (0.2 * M) / HOCH;
/** Umlauf 0,43 s bei 6 Units je Sekunde. */
const WEG = 2.6;
const WEITE = (WEG * MASSSTAB) / FAKTOR;
const FPS = 16;

const wesen: Wesen<Knaeuel> = {
  faktor: FAKTOR, fein: 7, feld: [-480, -400, 440, 40], male,
  anker: (g) => [g.vorn.x - 122, g.vorn.y],
  leuchte: (l, g, wach) => {
    for (const k of g.k) l.auge({ ort: k.K(...AUGE), win: (k.w * Math.PI) / 180, l: 12 * k.s, b: 7.5 * k.s, k: wach * (k.lk > 0.8 ? 0.85 : 0.5) });
  },
  merk: (g) => ({ spitze: g.vorn.K(246, 4), hand: g.vorn.fuesse[0], auge: g.vorn.K(...AUGE) }),
};
const koerper = (g: Knaeuel): P2[] => g.k.flatMap((k: Kaefer) => [k.K(-50, -20), k.K(60, -20)]);

/** Zuschnappen: zwei Bissbögen, die im Treffer offen um das Ziel stehen und im Bild danach zusammenschlagen. */
function schnapp(l: Glut, g: Knaeuel, i: number): void {
  const auf = i === BISS, k = auf ? 1 : i === BISS + 1 ? 0.4 : 0, spalt = auf ? 40 : 5, R = auf ? 72 : 56, hoch = auf ? 34 : 20, breit = auf ? 15 : 8;
  if (k > 0) for (const s of [-1, 1]) {
    const bogen = [-1, -0.6, -0.2, 0.2, 0.6, 1].map((t): Gl => {
      const [x, y] = g.vorn.K(240 + t * R, 4 + s * (spalt + hoch * (1 - t * t)));
      return [x, Math.min(y, -8), 1.5 + breit * (1 - t * t)];
    });
    l.zug(bogen, (_t, rand) => [mix3(WEISSGLUT, MAGENTA, 0.1 + 0.8 * rand), k * (1 - 0.6 * rand)]);
  }
}

const SAND = hex('#8c6c42');
const SAND_H = hex('#d9bd84');
/** Sand, den die Beine aufwirbeln; er bleibt am Boden zurück. */
function sand(e: Ebenen, i: number, frames: number): void {
  const r = zufall(67);
  for (let n = 0; n < 9; n++) {
    const [z1, z2, z3] = [r(), r(), r()], t = ((((i / frames - z1) % 1) + 1) % 1) / 0.36;
    if (t < 1) wolke(e, FAKTOR, { ort: [mix(-240, 60, z2) - t * 0.16 * WEITE, -12 - (14 + 34 * z3) * t], r: 20 + 18 * z3 + 30 * t, tief: mix3(SAND, SAND_H, 0.4), hell: SAND_H, deck: 0.5 * (1 - t) ** 1.2 * glatt(0, 0.1, t), seed: 5 + n * 3, dreh: t + n });
  }
}
/** Staub, wenn sie im Tod aufschlagen; `t` = Bilder seit dem Aufprall. */
function plumps(e: Ebenen, t: number): void {
  if (t < 0 || t > 5) return;
  for (let n = 0; n < 7; n++) {
    const w = n / 3 - 1, s = klemme((t + 0.6) / (3.6 + (n % 3)));
    wolke(e, FAKTOR, { ort: [-220 + w * mix(150, 280, s ** 0.5), -16 - 34 * s * (1.2 - Math.abs(w))], r: 30 + 44 * s, tief: mix3(SAND, SAND_H, 0.5), hell: SAND_H, deck: 0.55 * (1 - s) ** 1.1, seed: n * 3 + 1, dreh: n + s });
  }
}

export const skarabaeen: Stueck = {
  id: 'gegner/skarabaeen',
  bewegungen: {
    idle: bewegung(wesen, { frames: 12, fps: 7, gerippe: (i) => steht(i / 12) }),
    lauf: bewegung(wesen, { frames: 14, fps: (14 * 6) / WEG, weg: WEG, gerippe: (i) => lauf(i / 14, WEITE), danach: (e, _l, _g, i) => sand(e, i, 14), feld: [-620, -400, 440, 40] }),
    angriff: bewegung(wesen, { frames: BISSBILDER, fps: FPS, gerippe: beisst, feld: [-540, -560, 760, 40], danach: (_e, l, g, i) => schnapp(l, g, i) }),
    death: tod(wesen, { frames: 17, fps: FPS, gerippe: stirbt, feld: [-800, -560, 480, 40], danach: (e, _l, _g, i) => plumps(e, i - AUFPRALL) }, { treffer: [100, -160], von: 7, bis: 15, gross: 420, herz: () => [-180, -60], koerper, seed: 41 }),
  },
};
