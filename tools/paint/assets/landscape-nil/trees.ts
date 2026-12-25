// Freistehende Bäume der Welt Nil: Palmengruppen, Sykomore und Schirmakazie (mit zweitem Bild für das Holz), einzelne Palmen statt Tannen.
import { zufall, type Ebenen, type Stueck } from '../../core';
import { baumholz, laubbaum, type Baum } from '../landscape/leafTrees';
import { Tonbild } from '../landscape/toneImage';
import { reihe, type Macher } from './kit/world';
import { alsLaub, alsStamm, bart, datteln, lage, palmstamm, schopf, type Holzwert, type Stamm } from './palms';

/** Palme einer Gruppe: Versatz am Fuß, Höhe, Dicke, Versatz der Spitze, Länge der Wedel. */
type Glied = [number, number, number, number, number];
interface Gruppe { h: number; seed: number; glieder: Glied[] }

function rahmen(q: Gruppe): { w: number; h: number; fx: number; fy: number } {
  const weit = Math.ceil(Math.max(...q.glieder.map(([x, , , n, l]) => Math.abs(x) + Math.abs(n) + l * 1.12))) + 20, oben = Math.max(...q.glieder.map(([, h, , , l]) => h + l * 0.85));
  return { w: weit * 2, h: Math.ceil(oben) + 34, fx: weit, fy: Math.ceil(oben) + 20 };
}

function staemme(b: Tonbild, q: Gruppe, f: Holzwert, laub: boolean): void {
  const { fx, fy } = rahmen(q);
  q.glieder.forEach(([x, h, dick, neigung, l], i) => {
    const s: Stamm = { h, dick, neigung, seed: q.seed + i * 5 }, [m] = lage(s, 1), kx = fx + x + m, ky = fy + 3 - h;
    palmstamm(b, fx + x, fy + 3, s, f);
    if (!laub) return;
    bart(b, kx, ky, l * 0.26, q.seed + i);
    schopf(b, kx, ky, l, Math.round(9 + l / 40), q.seed + i * 13, { dicht: Math.max(3.4, l / 34), fall: 0.085, hell: 0.03 });
    datteln(b, kx, ky, l * 0.13, q.seed + i);
  });
}

function gruppe(q: Gruppe): Ebenen {
  const { w, h, fx, fy } = rahmen(q), b = new Tonbild(w, h);
  staemme(b, q, alsLaub, true);
  return { farbe: b.ebene(), fx, fy };
}

/** Nur die Stämme, wo kein Laub davor liegt. */
function gruppenholz(q: Gruppe): Ebenen {
  const { w, h, fx, fy } = rahmen(q), z = new Tonbild(w, h), laub = new Tonbild(w, h);
  staemme(z, q, alsStamm, false);
  q.glieder.forEach(([x, hoch, dick, neigung, l], i) => {
    const [m] = lage({ h: hoch, dick, neigung, seed: q.seed + i * 5 }, 1);
    schopf(laub, fx + x + m, fy + 3 - hoch, l, Math.round(9 + l / 40), q.seed + i * 13, { dicht: Math.max(3.4, l / 34), fall: 0.085, hell: 0.03 });
  });
  const bild = z.ebene(), d = laub.ton.d;
  for (let i = 0; i < bild.d.length; i++) bild.d[i] *= 1 - d[i - (i % 4) + 3];
  return { farbe: bild, fx, fy };
}

const PALMEN: Record<string, Gruppe> = {
  drei: { h: 320, seed: 611, glieder: [[-26, 218, 15, -58, 112], [22, 176, 14, 52, 104], [0, 268, 17, 14, 122]] },
  hoch: { h: 480, seed: 613, glieder: [[-14, 330, 19, -44, 138], [16, 420, 22, 40, 148]] },
  jung1: { h: 150, seed: 631, glieder: [[-8, 70, 9, -16, 74], [8, 88, 10, 12, 80]] },
  jung2: { h: 112, seed: 632, glieder: [[0, 50, 9, 6, 70]] },
};
const SYKOMORE: Baum = { h: 390, stamm: 48, neigung: 8, gabel: 0.17, blatt: 5.6, seed: 642, wolken: [[-0.02, 0.8, 0.13], [-0.25, 0.74, 0.13], [0.22, 0.76, 0.13], [-0.47, 0.6, 0.12], [0.45, 0.62, 0.12], [-0.66, 0.45, 0.085], [0.64, 0.46, 0.09], [-0.2, 0.56, 0.12], [0.18, 0.56, 0.12], [0, 0.64, 0.13]] };
const AKAZIE: Baum = { h: 270, stamm: 17, neigung: -20, gabel: 0.42, blatt: 3.6, seed: 654, wolken: [[-0.04, 0.93, 0.085], [-0.24, 0.92, 0.085], [0.18, 0.91, 0.085], [-0.44, 0.87, 0.075], [0.4, 0.88, 0.08], [-0.62, 0.82, 0.06], [0.6, 0.82, 0.062], [-0.32, 0.72, 0.05], [0.34, 0.74, 0.052]] };

/** Einzelne Palme in einem Bild, Gegenstück der Tanne: Höhe über alles wie dort. */
const einzeln = (h: number, seed: number): Gruppe => {
  const r = zufall(seed), l = Math.min(150, 46 + h * 0.2);
  return { h, seed, glieder: [[0, h - l * 0.6, 8 + h * 0.026, (r() - 0.5) * h * 0.3, l]] };
};

export const baeume = (ruhend: Macher): Stueck[] => [
  ruhend('laubbaum-1', () => gruppe(PALMEN.drei)), ruhend('laubbaum-1-stamm', () => gruppenholz(PALMEN.drei)),
  ruhend('laubbaum-2', () => laubbaum(SYKOMORE)), ruhend('laubbaum-2-stamm', () => baumholz(SYKOMORE)),
  ruhend('laubbaum-3', () => gruppe(PALMEN.hoch)), ruhend('laubbaum-3-stamm', () => gruppenholz(PALMEN.hoch)),
  ruhend('laubbaum-4', () => laubbaum(AKAZIE)), ruhend('laubbaum-4-stamm', () => baumholz(AKAZIE)),
  ruhend('jungbaum-1', () => gruppe(PALMEN.jung1)), ruhend('jungbaum-1-stamm', () => gruppenholz(PALMEN.jung1)),
  ruhend('jungbaum-2', () => gruppe(PALMEN.jung2)), ruhend('jungbaum-2-stamm', () => gruppenholz(PALMEN.jung2)),
  ...reihe(ruhend, 'tanne', [[180, 811], [260, 822], [350, 833], [450, 844], [560, 855]] as const, ([h, s]) => gruppe(einzeln(h, s))),
];
