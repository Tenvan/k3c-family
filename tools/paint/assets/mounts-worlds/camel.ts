// Kamel (Nil): Dromedar im Passgang, der König sitzt vor dem Höcker (wie die Tuareg). Reiter, Takt und Wege wie auf dem Standardpferd.
import { zufall } from '../../core';
import { um, type Abb, type P2 } from '../king/chain';
import type { Haltung } from '../king/pose';
import { hinterbein, kopf, rumpf, schweif, vorderbein } from './camelBody';
import { kamel } from './camelPose';
import { decke, halszeug, kopfputz } from './camelTack';
import type { Stall } from './mount';

/** Gebiss des Pferds in Ruhelage und Maul des Kamels: Dorthin laufen die Zügel. */
const GEBISS: P2 = [1006, 408];
const MAUL: P2 = [1146, 306];

type Kasten = [x0: number, y0: number, x1: number, y1: number];
/** Legt das Strichfeld eines Pferdeteils (Kasten aus king/strokes) auf den Kasten des Kamelteils. */
const feld = (m: Abb, [a, b, c, d]: Kasten, [e, f, g, h]: Kasten): Abb => (x, y) => m(e + ((x - a) / (c - a)) * (g - e), f + ((y - b) / (d - b)) * (h - f));

/** Der Umhang fällt steiler, damit der Höcker dahinter frei steht: Drehung um die Schulter, umso weiter, je höher der Wind ihn trägt. */
const SCHULTER: P2 = [552, 200];
const MITTE: P2 = [340, 400];
function mantel(h: Haltung): Haltung {
  const s = h.U(...SCHULTER), [x, y] = h.U(...MITTE), hoch = Math.atan2(MITTE[1] - SCHULTER[1], SCHULTER[0] - MITTE[0]) - Math.atan2(y - s[1], s[0] - x), w = -0.27 - 0.72 * Math.max(0, hoch);
  return { ...h, U: (u, v) => um(...h.U(u, v), s, s, w), rU: (u, v) => h.rU(...um(u, v, s, s, -w)) };
}

export const dromedar: Stall = (h) => {
  const k = kamel(h);
  return {
    // Lose Zügel hängen am vorderen Sattelknauf
    zuegel: { ...h, N: (x, y) => h.R(x - 32, y + 22), K: (x, y) => k.K(x - GEBISS[0] + MAUL[0], y - GEBISS[1] + MAUL[1]) },
    mantel: mantel(h),
    male: (b) => {
      hinterbein(b, k.hf, true);
      vorderbein(b, k.vf, true);
      schweif(b, k, zufall(33));
      rumpf(b, k, zufall(34));
      kopf(b, k);
      hinterbein(b, k.hn, false);
      vorderbein(b, k.vn, false);
      halszeug(b, k);
      kopfputz(b, k);
      decke(b, k);
    },
    abb: {
      schweif: k.W, rumpf: feld(k.N, [215, 195, 965, 725], [230, 240, 1080, 750]), pferdekopf: feld(k.K, [880, 130, 1085, 445], [990, 170, 1258, 370]), hinterbeinFern: k.hf.kette.stelle, vorderbeinFern: k.vf.kette.stelle,
      hinterbein: k.hn.kette.stelle, vorderbein: k.vn.kette.stelle, schabracke: h.D, sattel: feld(h.R, [450, 340, 725, 460], [450, 325, 740, 475]),
    },
  };
};
