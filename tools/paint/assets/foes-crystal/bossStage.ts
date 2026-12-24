// Bühne der Kristallbosse, nach dem Muster der Waldgegner (foes/stage.ts): Kristallblatt mit eigenem Licht, Widerschein des Kerns auf den Flächen, weiche Bildränder, Tod.
import { backe, klemme, mix, type Bewegung, type Bild, type Ebenen } from '../../core';
import { Glut } from '../foes/glow';
import type { P2 } from '../foes/rig';
import type { Ablauf, Feld } from '../foes/stage';
import { blitz, fortschritt, rauch, zerfall, type Ende } from '../foes/vanish';
import { backeLicht, Kristallblatt } from './bossSheet';
import { bescheine, type Schein } from './bossGlow';

/** Was ein Boss in jeder Bewegung gleich macht. G = Gerippe, aus dem gemalt wird. */
export interface Boss<G> {
  /** Punkte je Einheit und Punkte je Unit im gemalten Bild. */
  faktor: number; masstab: number;
  /** Übergröße beim Malen, ganze Zahl. */
  fein: number;
  feld: Feld;
  /** Körperpunkt, an dem das Raster der Pinselstriche hängt. */
  anker: (g: G) => P2;
  male: (b: Kristallblatt, g: G, wach: number) => void;
  schein: (g: G) => Schein[];
  /** Augen, Höfe, Funken; `wach` 0..1, `u` Lage im Umlauf 0..1. */
  leuchte: (l: Glut, g: G, wach: number, u: number) => void;
  merk: (g: G) => Record<string, P2>;
}

type Lies = (i: number, c: number) => number;
/** Mittel des ungestrichenen Blatts über einen Zielpunkt: Farbe und Anteil feiner Stellen. */
function mittel(b: Kristallblatt, fein: number, x: number, y: number, lies: Lies): { s: number[]; k: number } {
  const s = [0, 0, 0];
  let a = 0, k = 0;
  for (let v = 0; v < fein; v++) for (let u = 0; u < fein; u++) {
    const i = (y * fein + v) * b.w + x * fein + u;
    a += b.a[i];
    k += b.a[i] * b.fein[i];
    for (let c = 0; c < 3; c++) s[c] += lies(i, c) / (fein * fein);
  }
  return { s, k: a > 0 ? k / a : 0 };
}

/** Holt feine Stellen und einen Grundanteil `grund` aus dem ungestrichenen Blatt zurück: Schliff braucht klare Kanten. */
function schaerfe(e: Ebenen, b: Kristallblatt, fein: number, grund: number): void {
  const zieh = (z: Bild, lies: Lies) => {
    for (let y = 0; y < z.h; y++) for (let x = 0; x < z.w; x++) {
      const { s, k } = mittel(b, fein, x, y, lies), o = (y * z.w + x) * 4;
      for (let c = 0; c < 3; c++) z.d[o + c] = mix(z.d[o + c], s[c], Math.max(grund, k * 0.9));
    }
  };
  zieh(e.farbe, (i, c) => b.alb[i * 3 + c]);
  if (e.normal) zieh(e.normal, (i, c) => [0.5 + b.nx[i] / 2, 0.5 + b.ny[i] / 2, Math.min(1, (b.lk[i] * (1 + b.gl[i])) / 2)][c] * b.a[i]);
}

type Kasten = [number, number, number, number];
/** Versatz des Leibs gegenüber dem Stand in ganzen Punkten. */
function versatz<G>(w: Boss<G>, g: G): P2 {
  const [x, y] = w.anker(g);
  return [Math.round(x * w.faktor), Math.round(y * w.faktor)];
}

/** Größe des Blatts in Punkten, für alle Bilder einer Bewegung gleich. */
function kasten<G>(w: Boss<G>, a: Ablauf<G>): Kasten {
  const [l, o, r, u] = a.feld ?? w.feld, f = w.faktor, v = Array.from({ length: a.frames }, (_q, i) => versatz(w, a.gerippe(i))), dx = v.map((p) => p[0]), dy = v.map((p) => p[1]);
  return [Math.floor(l * f) - Math.max(...dx), Math.floor(o * f) - Math.max(...dy), Math.ceil(r * f) - Math.min(...dx), Math.ceil(u * f) - Math.min(...dy)];
}

/** Malt ein Gerippe mit seinem Licht. Das Blatt rückt in ganzen Punkten mit dem Leib mit, so wandern die Pinselstriche mit. */
function leib<G>(w: Boss<G>, g: G, [l, o, r, u]: Kasten, wach: number): Ebenen {
  const f = w.faktor, [dx, dy] = versatz(w, g), b = new Kristallblatt((r - l) / f - 1e-7, (u - o) / f - 1e-7, f * w.fein, (l + dx) / f, (o + dy) / f);
  w.male(b, g, wach);
  const e = backe(b, f, [0, 0]);
  schaerfe(e, b, w.fein, 0.4);
  backeLicht(b, e, 0.8);
  bescheine(e, f, w.schein(g).map((q) => ({ ...q, k: q.k * wach })));
  return e;
}

/** Rand des Ausschnitts: nach außen auf null, damit Schein, Rauch und Staub nie an der Bildkante abreißen. */
function saeume(e: Ebenen, [l, o, r, u]: Feld, f: number): Ebenen {
  const { w, h } = e.farbe, x0 = e.fx + l * f, x1 = e.fx + r * f, y0 = e.fy + o * f, y1 = e.fy + u * f, blaetter = [e.farbe, e.normal, e.glut].filter((b) => b !== undefined && b !== null);
  const daempfe = (i: number, k: number): void => {
    for (const b of blaetter) for (let c = 0; c < 4; c++) b.d[i + c] *= k;
  };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const k = klemme(Math.min((x - x0) / 5, (x1 - 1 - x) / 5, (y - y0) / 5, (y1 - 1 - y) / 3));
    if (k < 1) daempfe((y * w + x) * 4, k);
  }
  return e;
}

function merkpunkte<G>(w: Boss<G>, a: Ablauf<G>): Bewegung['punkte'] {
  const u = w.faktor / w.masstab;
  return (i) => Object.fromEntries(Object.entries(w.merk(a.gerippe(i))).map(([k, [x, y]]) => [k, [x * u, y * u]]));
}

/** Was der Test braucht, um jedes Bild ohne Malen zu prüfen: Ausschnitt, Punkte je Einheit und die Steine des Bildes i. */
export interface Probe { feld: Feld; faktor: number; steine: (b: Kristallblatt, i: number) => void }
export const PROBEN = new WeakMap<Bewegung, Probe>();
function mitProbe<G>(w: Boss<G>, a: Ablauf<G>, b: Bewegung): Bewegung {
  PROBEN.set(b, { feld: a.feld ?? w.feld, faktor: w.faktor, steine: (blatt, i) => w.male(blatt, a.gerippe(i), 1) });
  return b;
}

export function bewegung<G>(w: Boss<G>, a: Ablauf<G>): Bewegung {
  let blatt: Kasten | undefined;
  return mitProbe(w, a, {
    frames: a.frames, fps: a.fps, ...(a.weg ? { weg: a.weg } : {}), punkte: merkpunkte(w, a),
    male: (i) => {
      const g = a.gerippe(i), e = leib(w, g, (blatt ??= kasten(w, a)), 1), l = new Glut(e, w.faktor);
      w.leuchte(l, g, 1, i / a.frames);
      a.danach?.(e, l, g, i);
      return saeume(e, a.feld ?? w.feld, w.faktor);
    },
  });
}

type Sterben<G> = Omit<Ende, 'fps' | 'schluss' | 'koerper' | 'herz'> & { herz: (g: G) => P2; koerper: (g: G) => P2[]; /** Glut im Leib beim Bild i, 0..1. */ glut: (i: number) => number };
/** Tod: Der Kern erlischt, der Leib zerfällt wie bei der Schattenbrut des Waldes; das letzte Bild ist leer. */
export function tod<G>(w: Boss<G>, a: Ablauf<G>, ende: Sterben<G>): Bewegung {
  const o: Ende = { ...ende, fps: a.fps, schluss: a.frames - 1, herz: (i) => ende.herz(a.gerippe(i)), koerper: (i) => ende.koerper(a.gerippe(i)) };
  let blatt: Kasten | undefined;
  return mitProbe(w, a, {
    frames: a.frames, fps: a.fps, punkte: merkpunkte(w, a),
    male: (i) => {
      const g = a.gerippe(i), d = fortschritt(o, i), wach = ende.glut(i) * klemme(1 - d * 1.15) ** 0.6, e = leib(w, g, (blatt ??= kasten(w, a)), ende.glut(i)), l = new Glut(e, w.faktor);
      if (d < 0.9) w.leuchte(l, g, wach, i / a.frames);
      a.danach?.(e, l, g, i);
      zerfall(e, l, o, i);
      rauch(e, l, o, i);
      blitz(l, o, i - 1);
      return saeume(e, a.feld ?? w.feld, w.faktor);
    },
  });
}
