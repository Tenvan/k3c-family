// Feuergeist: Haltung und Gerippe. Einheit 0,1 Bildpunkt bei üblichem Maßstab, Boden y = 0; Hornspitzen bei 1550.
// Er ist um rund 30 Grad nach rechts gewandt: Die Wurfhand (V) ist die ferne, die hängende (N) die nahe.
import { klemme, mix } from '../../core';
import { knick, kreuz, type Abb, type P2 } from '../foes/rig';

export interface Pose extends Record<string, number> {
  /** Versatz des ganzen Leibs, Neigung von Brust, Hüfte und Kopf in Grad (+ = nach vorn). */
  x: number; y: number; bw: number; pw: number; kw: number;
  /** Wurfhand und zweite Hand, ab Leibversatz; Drehung der Hände, Faust 0 offen .. 1 geschlossen. */
  vx: number; vy: number; vd: number; vf: number; nx: number; ny: number; nd: number; nf: number;
  /** Zurückgedrehte Wurfschulter 0..1: Über der Hälfte liegt der Arm hinter dem Kopf. */
  dreh: number;
  /** Feuerkugel: Größe, Abstand vom Handteller. */
  kugel: number; ab: number;
  /** Flammen: Zug nach hinten, Größe, Größe des Schopfs, Phase. */
  zug: number; feuer: number; schopf: number; ph: number;
  /** Zerfall der Rüstung in Sekunden seit dem Bersten. */
  bersten: number;
}
export const STAND: Pose = { x: 0, y: 0, bw: 3, pw: 0, kw: 0, vx: 620, vy: -1130, vd: 10, vf: 0, nx: -440, ny: -450, nd: 176, nf: 0.6, dreh: 0, kugel: 1, ab: 120, zug: 0.12, feuer: 1, schopf: 1, ph: 0, bersten: 0 };

export const ARM: P2 = [285, 285];
export interface Arm { schulter: P2; ellbogen: P2; hand: P2 }
export interface Gerippe { o: Pose; brust: Abb; huefte: Abb; kopf: Abb; armV: Arm; armN: Arm; handV: Abb; handN: Abb; kugel: P2 }

export function gerippe(o: Pose): Gerippe {
  const brust = kreuz([o.x, -740 + o.y], o.bw), huefte = kreuz(brust(20, 190), o.bw * 0.3 + o.pw), kopf = kreuz(brust(52, -372), o.bw * 0.4 + o.kw);
  const arm = (schulter: P2, ziel: P2): Arm => {
    const dx = ziel[0] - schulter[0], dy = ziel[1] - schulter[1], d = Math.hypot(dx, dy) || 1, k = Math.min(1, ((ARM[0] + ARM[1]) * 0.985) / d), hand: P2 = [schulter[0] + dx * k, schulter[1] + dy * k];
    return { schulter, hand, ellbogen: knick(schulter, hand, ARM, -1) };
  };
  const armV = arm(brust(mix(232, 150, o.dreh), mix(-165, -190, o.dreh)), [o.x + o.vx, o.y + o.vy]), armN = arm(brust(mix(-262, -210, o.dreh), -150), [o.x + o.nx, o.y + o.ny]), handV = kreuz(armV.hand, o.vd), handN = kreuz(armN.hand, o.nd);
  return { o, brust, huefte, kopf, armV, armN, handV, handN, kugel: handV(6, -60 - o.ab * klemme(0.45 + 0.55 * o.kugel, 0.4, 3)) };
}
