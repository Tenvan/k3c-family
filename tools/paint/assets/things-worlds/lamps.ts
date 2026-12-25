// Neun Lichter eigener Welten: Gestelle aus lampBodies.ts, Feuer und Glut wie bei den Lichtern der Burg (stronghold/lights.ts), zwölf Bilder.
import { Bild, lege, MASSSTAB, skaliere, type Ebenen, type Stueck } from '../../core';
import { flamme, funken, kohlenglut, kreis, russ, type Feuer } from '../shared/build/flames';
import { GESTELLE } from './lampBodies';

const FEIN = 2, BILDER = 12;
type Art = keyof typeof GESTELLE;
type Brand = (g: Bild, x: number, y: number, t: number, seed: number) => void;

const brand = (h: number, b: number, zungen: number, zahl: number): Brand => (g, x, y, t, seed) => {
  const f: Feuer = { x, y, h: h * FEIN, b: b * FEIN, seed: 5 + h + seed, zungen };
  flamme(g, f, t);
  funken(g, { x, y: y - f.h * 0.6, h: h * 2 * FEIN, b: 13 * FEIN, n: zahl, seed: h + seed, dick: FEIN * 0.9 }, t);
};

/** Ort der Flamme, was brennt, Schein auf dem Gestell und Ruß je Art. */
const ART: Record<Art, { ort: [number, number]; brenne: Brand; schein: number; russ: number }> = {
  fackel: { ort: [0, -68], brenne: brand(27, 5.8, 5, 5), schein: 0.42, russ: 0.6 },
  laterne: { ort: [0, -11], brenne: brand(12, 2.6, 4, 0), schein: 0.5, russ: 0 },
  schale: {
    ort: [0, -37], schein: 0.55, russ: 0.6,
    brenne: (g, x, y, t, seed) => {
      kohlenglut(g, { x, y: y + 0.4 * FEIN, b: 15 * FEIN, h: 5 * FEIN, n: 34, seed: 3 + seed }, t);
      brand(27, 10.5, 8, 6)(g, x, y, t, seed);
    },
  },
};

/** Normalen in der Deckung des Farbbilds; wo nur Ruß liegt, sind sie flach. */
function deckung(n: Bild, farbe: Bild): Bild {
  const z = new Bild(n.w, n.h);
  for (let i = 0; i < z.d.length; i += 4) {
    const a = farbe.d[i + 3], r = Math.max(0, a - n.d[i + 3]);
    [z.d[i], z.d[i + 1], z.d[i + 2], z.d[i + 3]] = [n.d[i] + r * 0.5, n.d[i + 1] + r * 0.5, n.d[i + 2] + r * 0.3, a];
  }
  return z;
}

/** Laternenscheiben decken die Flamme halb: Papier und Horn streuen das Licht. */
const SCHLEIER: Record<string, number> = { 'laterne-sengoku': 0.5, 'laterne-britannien': 0.75 };

function maler(art: Art, welt: string, gestell: () => ReturnType<(typeof GESTELLE)[Art]['nil']>, seed: number): (t: number) => Ebenen {
  const l = ART[art], [x, y] = l.ort, k = SCHLEIER[`${art}-${welt}`] ?? 1;
  let grund: Ebenen | null = null;
  return (t) => {
    const e = (grund ??= gestell().licht(x, y - 8, 46, l.schein).fertig()), flackern = 1 + 0.12 * kreis(t, 3, 0.1) + 0.08 * kreis(t, 5, 0.6), g = new Bild(e.farbe.w * FEIN, e.farbe.h * FEIN);
    l.brenne(g, (e.fx + x) * FEIN, (e.fy + y) * FEIN, t, seed);
    const f = skaliere(g, e.farbe.w, e.farbe.h), farbe = russ(f, 2, l.russ), glut = e.glut!.kopie();
    lege(farbe, e.farbe, 0, 0);
    for (let i = 0; i < glut.d.length; i += 4) {
      const deckt = Math.max(f.d[i + 3], 0) * k;
      for (let c = 0; c < 3; c++) glut.d[i + c] = glut.d[i + c] * flackern * (1 - deckt) + f.d[i + c] * k;
    }
    return { ...e, farbe, glut, normal: deckung(e.normal!, farbe) };
  };
}

export const lichter: Stueck[] = (Object.keys(GESTELLE) as Art[]).flatMap((art) => Object.entries(GESTELLE[art]).map(([welt, gestell], i): Stueck => {
  const male = maler(art, welt, gestell, i + 1), [x, y] = ART[art].ort;
  return { id: `objekte/licht-${art}-${welt}`, bewegungen: { idle: { frames: BILDER, fps: 12, punkte: () => ({ flamme: [x / MASSSTAB, (y - 10) / MASSSTAB] }), male: (b, n) => male(b / n) } } };
}));
