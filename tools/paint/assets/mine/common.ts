// Gemeinsames der Mine: Maße, Farben und der Weg vom farbigen Formenblatt zu den Tonwerten der Arten „fern“ und „stamm“.
import { Bild, helligkeit, hex, klemme, skaliere, type Ebenen, type RGB, type Stueck } from '../../core';
import { pm } from '../landscape/toneImage';

/** Gehlinie im Bild 1920 × 1080; Fußpunkt aller stehenden Stücke. In Formenblättern ist sie y = 0. */
export const GEH = 626;
/** Breite der Panoramen in Punkten. */
export const BREITE = 3840;
/** Halber Maßstab: für Fernes, das im Dunst liegt, und für weichen Schein. */
export const HALB = 22.65;
/** Viertel Maßstab für ganz weiche Blätter: große Lichtscheine und die hinterste Wand im Dunst. */
export const VIERTEL = HALB / 2;
/** Achtel nur für den größten Schein, den der Bühne. */
export const ACHTEL = VIERTEL / 2;

const reihe5 = (s: string): RGB[] => s.split(' ').map(hex);
/** Farbreihen dunkel nach hell. */
export const HOLZ = reihe5('#22160f #432e1f #6c4d32 #9a7349 #cda571');
export const EISEN = reihe5('#17130f #2f2925 #514a42 #857868 #cbb898');
export const FELS = reihe5('#1d1a1a #38322e #5b524a #877a6c #b8a892');
export const KUPFER = reihe5('#26120b #57291a #92502d #c9834c #f6cd92');
export const PATINA = reihe5('#1c3230 #375a50 #5f8d78 #9cc4a6 #c8e0c8');
/** Farbe des Laternenlichts und sein Kern. */
export const BERN = hex('#ffa648'), GOLD = hex('#ffcf7c'), KERN = hex('#fff0c4');

type Rest = Pick<Stueck, 'masstab' | 'ring'>;

/** Ein Stück aus einem einzigen ruhenden Bild. */
export function ruhend(id: string, male: () => Ebenen, rest: Rest = {}): Stueck {
  return { id: `mine/${id}`, ...rest, bewegungen: { ruhe: { frames: 1, fps: 1, male } } };
}

/** Familie gleichartiger Stücke `<name>-1`, `<name>-2` …: Das Spiel wählt daraus nach dem Ort. */
export const familie = <T>(name: string, liste: readonly T[], male: (q: T) => Ebenen, rest: Rest = {}): Stueck[] =>
  liste.map((q, i) => ruhend(`${name}-${i + 1}`, () => male(q), rest));

/** Rechnet ein gebackenes Formenblatt um: je Punkt Farbe, Normale und Lichtanteil zu drei Kanalwerten. */
function umrechnen(e: Ebenen, f: (q: { hell: number; nx: number; ny: number; lk: number; y: number }) => RGB): Ebenen {
  const { farbe: F, normal: N } = e, z = new Bild(F.w, F.h);
  for (let i = 0; i < F.d.length; i += 4) {
    const a = F.d[i + 3];
    if (a <= 0 || !N) continue;
    const c = f({ hell: helligkeit(F.d[i] / a, F.d[i + 1] / a, F.d[i + 2] / a), nx: (N.d[i] / a) * 2 - 1, ny: (N.d[i + 1] / a) * 2 - 1, lk: klemme((N.d[i + 2] / a) * 2), y: Math.floor(i / 4 / F.w) - e.fy });
    for (let k = 0; k < 3; k++) z.d[i + k] = c[k] * a;
    z.d[i + 3] = a;
  }
  return { farbe: z, glut: e.glut, fx: e.fx, fy: e.fy };
}

/** Art „stamm“: Rot Ton (Licht von oben schon darin), Grün Normale x, Blau 0 (nur Reihe `bark`). */
export const alsStamm = (e: Ebenen, k = 1): Ebenen => umrechnen(e, (q) => [klemme(q.hell * 1.45 * k * (0.62 + 0.38 * q.lk) * (0.86 - 0.34 * q.ny), 0.01), pm(q.nx), 0]);

/** Art „fern“: Rot Ton, Grün Seite zum Licht, Blau Dunst nach Höhe (y ab Fußpunkt, in Bildpunkten des Stücks). */
export const alsFerne = (e: Ebenen, dunst: (y: number) => number, ruhe = 0.7): Ebenen => umrechnen(e, (q) => [klemme(0.34 + (q.hell - 0.3) * ruhe - 0.12 * q.ny * ruhe), pm(q.nx * ruhe), klemme(dunst(q.y))]);

/** Auf die halbe Dichte verkleinert, für Blätter, die fern im Dunst stehen oder ganz weich sind. */
export function halbiert(e: Ebenen): Ebenen {
  const w = Math.ceil(e.farbe.w / 2), h = Math.ceil(e.farbe.h / 2);
  return { farbe: skaliere(e.farbe, w, h), glut: e.glut && skaliere(e.glut, w, h), normal: e.normal && skaliere(e.normal, w, h), fx: (e.fx * w) / e.farbe.w, fy: (e.fy * h) / e.farbe.h };
}
