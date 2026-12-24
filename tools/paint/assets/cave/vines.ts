// Hängendes Grün, Art „blatt“: Ranken mit Blättern, nackte Luftwurzeln, dazu Vorhänge aus Wurzeln (Art „stamm“).
import { klemme, zufall, type Ebenen } from '../../core';
import { pm, Tonbild, type Werte } from '../landscape/toneImage';
import { familie } from './common';

type Knoten = [number, number, number];
interface Art { hell: number; /** Menge der Blätter, 0 = nackte Wurzel */ blatt?: number }

/** Krummer Verlauf von (x, y) nach unten, nach unten dünner. */
export function haengt(x: number, y: number, l: number, dick: number, r: () => number, unruhe = 0.5): Knoten[] {
  const n = Math.max(6, Math.round(l / 14)), p: Knoten[] = [];
  let X = x, a = (r() - 0.5) * unruhe;
  for (let i = 0; i <= n; i++) {
    p.push([X, y + (l * i) / n, dick * (1 - i / n) ** 0.6 + 0.35]);
    a += (r() - 0.5) * unruhe - a * 0.25;
    X += a * (l / n) * 0.55;
  }
  return p;
}

/** Eine Ranke: hängt von (x, y) `l` Punkte tief. Blätter zeigen wechselnd nach links und rechts unten. */
export function ranke(b: Tonbild, x: number, y: number, l: number, dick: number, seed: number, o: Art): void {
  const r = zufall(seed), p = haengt(x, y, l, dick, r), n = p.length - 1, holz: Werte = [o.hell * 0.45, 0.5, 0.5];
  b.zug(p, () => holz);
  if (dick > 1.3) b.zug(p.map(([a, c, d]): Knoten => [a + d * 0.4, c, d * 0.35]), () => [o.hell * 0.9, pm(0.4), 0.5], 0.8);
  for (let i = 0; i < 9; i++) b.halm(x + (r() - 0.5) * dick * 5, y + 3 + r() * 5, 5 + r() * 7, (r() - 0.5) * 9, 1.1 + r(), (t) => [o.hell * (0.5 + 0.6 * t), 0.5, pm(-0.5)], 0.95);
  for (let i = 0; i < l * 0.5 * (o.blatt ?? 1); i++) {
    const t = r(), q = p[Math.min(n, Math.round(t * n))], s = r() < 0.5 ? -1 : 1, lang = 1.7 + r() * 3.4, w = 1.57 - s * (0.5 + r() * 0.9), hell = o.hell * (0.62 + 0.75 * r()) + (s > 0 ? 0.05 : 0);
    b.strich(q[0] + Math.cos(w) * lang, y + t * l + Math.sin(w) * lang, w, lang, lang * 0.42, [klemme(hell), pm(s * 0.55), pm(-0.35 + 0.5 * r())], 0.95, i, { form: 1, var: 0.2 });
  }
}

interface Bueschel { b: number; h: number; zahl: number; seed: number }

/** Gruppe von Ranken, die von oberhalb des Bildrands hängt. */
function male(q: Bueschel): Ebenen {
  const b = new Tonbild(q.b, q.h + 10), r = zufall(q.seed);
  for (let i = 0; i < q.zahl; i++) {
    const u = (i + 0.2 + 0.6 * r()) / q.zahl, l = q.h * (0.35 + 0.62 * r()) * (1 - 0.5 * Math.abs(u * 2 - 1) ** 2);
    ranke(b, 14 + u * (q.b - 28), 0, l, 1.1 + r(), q.seed * 7 + i, { hell: 0.16 + 0.12 * r(), blatt: r() < 0.2 ? 0.12 : 1 });
  }
  return { farbe: b.ebene(), fx: q.b / 2, fy: 0 };
}

/** Vorhang aus Wurzeln: dicke zuerst, dazwischen viele Haarwurzeln, manche mit Moosbart. */
function vorhang(q: Bueschel): Ebenen {
  const b = new Tonbild(q.b, q.h + 10), r = zufall(q.seed);
  for (let i = 0; i < q.zahl; i++) {
    const fein = i / q.zahl, u = r(), dick = 0.6 + 3.6 * (1 - fein) ** 3, l = q.h * (0.3 + 0.68 * r()) * (1 - 0.55 * Math.abs(u * 2 - 1) ** 2.2), p = haengt(16 + u * (q.b - 32), 0, l, dick, r, 0.62), ton = 0.16 + 0.16 * r();
    b.zug(p, (t) => [ton * (1 + 0.5 * t), pm(-0.2), 0.1], 0.96);
    if (dick > 1.1) b.zug(p.map(([x, y, d]): Knoten => [x + d * 0.42, y, d * 0.34]), (t) => [ton * 1.9 * (1 - 0.3 * t), pm(0.7), 0.05], 0.8);
    if (r() < 0.45) for (let k = 0; k < l / 5; k++) {
      const t = r() ** 1.5 * 0.8, [x, y] = p[Math.floor(t * (p.length - 1))];
      b.strich(x + (r() - 0.5) * dick * 2, y + r() * 12, 1.57 + (r() - 0.5) * 0.5, 3 + r() * 5, 0.8 + r() * 0.7, [0.2 + 0.28 * r(), pm(r() - 0.5), 0.95], 0.85, k, { form: 2 });
    }
  }
  return { farbe: b.ebene(), fx: q.b / 2, fy: 0 };
}

const RANKEN: Bueschel[] = [{ b: 190, h: 300, zahl: 6, seed: 811 }, { b: 130, h: 210, zahl: 4, seed: 822 }, { b: 240, h: 360, zahl: 8, seed: 833 }, { b: 90, h: 260, zahl: 3, seed: 844 }];
const WURZELN: Bueschel[] = [{ b: 220, h: 330, zahl: 34, seed: 861 }, { b: 160, h: 240, zahl: 24, seed: 872 }, { b: 280, h: 280, zahl: 40, seed: 883 }, { b: 120, h: 380, zahl: 20, seed: 894 }];

export const gruen = [...familie('ranke', RANKEN, male), ...familie('wurzelvorhang', WURZELN, vorhang)];
