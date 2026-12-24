// Bühne der Gegner: Blatt, dessen Strichraster am Leib hängt, Backen mit scharfem Gesicht, Augenglut, Merkpunkte und der Tod.
import { backe, MASSSTAB, mix, type Bewegung, type Bild, type Ebenen } from '../../core';
import { Fellblatt } from './fur';
import { Glut } from './glow';
import type { P2 } from './rig';
import { blitz, fortschritt, rauch, zerfall, type Ende } from './vanish';

/** Ausschnitt um den Fußpunkt in Einheiten: links, oben, rechts, unten. Was darüber hinausragt, wird abgeschnitten. */
export type Feld = [number, number, number, number];

/** Was ein Wesen in jeder Bewegung gleich macht. G = Gerippe, aus dem gemalt wird. */
export interface Wesen<G> {
  /** Punkte je Einheit im gemalten Bild. */
  faktor: number;
  /** Punkte je Unit, wenn das Stück gröber gemalt ist als üblich. */
  masstab?: number;
  /** Übergröße beim Malen, ganze Zahl. */
  fein: number;
  feld: Feld;
  /** Körperpunkt, an dem das Raster der Pinselstriche hängt. */
  anker: (g: G) => P2;
  male: (b: Fellblatt, g: G) => void;
  /** Augen und Glühendes; `wach` 0..1. */
  leuchte: (l: Glut, g: G, wach: number) => void;
  merk: (g: G) => Record<string, P2>;
}

export interface Ablauf<G> {
  frames: number; fps: number; weg?: number;
  /** Gerippe zum Bild i (auch zwischen zwei Bildern). */
  gerippe: (i: number) => G;
  feld?: Feld;
  /** Was nach dem Backen dazukommt: Wischer, Staub, Atem. */
  danach?: (e: Ebenen, l: Glut, g: G, i: number) => void;
}

type Lies = (i: number, c: number) => number;
/** Mittel des ungestrichenen Blatts über einen Zielpunkt: Farbe und Anteil feiner Stellen. */
function mittel(b: Fellblatt, fein: number, x: number, y: number, lies: Lies): { s: number[]; k: number } {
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

/** Holt feine Stellen aus dem ungestrichenen Blatt zurück: Im Spiel ist ein Gesicht nur ein Dutzend Punkte hoch. */
function schaerfe(e: Ebenen, b: Fellblatt, fein: number): void {
  const zieh = (z: Bild, lies: Lies) => {
    for (let y = 0; y < z.h; y++) for (let x = 0; x < z.w; x++) {
      const { s, k } = mittel(b, fein, x, y, lies), o = (y * z.w + x) * 4;
      for (let c = 0; c < 3 && k > 0; c++) z.d[o + c] = mix(z.d[o + c], s[c], k * 0.9);
    }
  };
  zieh(e.farbe, (i, c) => b.alb[i * 3 + c]);
  if (e.normal) zieh(e.normal, (i, c) => [0.5 + b.nx[i] / 2, 0.5 + b.ny[i] / 2, Math.min(1, (b.lk[i] * (1 + b.gl[i])) / 2)][c] * b.a[i]);
}

type Kasten = [number, number, number, number];
/** Versatz des Leibs gegenüber dem Stand in ganzen Punkten. */
function versatz<G>(w: Wesen<G>, g: G): P2 {
  const [x, y] = w.anker(g);
  return [Math.round(x * w.faktor), Math.round(y * w.faktor)];
}

/** Größe des Blatts in Punkten, für alle Bilder einer Bewegung gleich: so weit, dass der Ausschnitt bei jedem Versatz hineinpasst. */
function kasten<G>(w: Wesen<G>, a: Ablauf<G>): Kasten {
  const [l, o, r, u] = a.feld ?? w.feld, f = w.faktor, v = Array.from({ length: a.frames }, (_q, i) => versatz(w, a.gerippe(i))), dx = v.map((p) => p[0]), dy = v.map((p) => p[1]);
  return [Math.floor(l * f) - Math.max(...dx), Math.floor(o * f) - Math.max(...dy), Math.ceil(r * f) - Math.min(...dx), Math.ceil(u * f) - Math.min(...dy)];
}

/** Malt ein Gerippe ohne Glut. Das Blatt rückt in ganzen Punkten mit dem Leib mit, so wandern die Pinselstriche mit. */
function leib<G>(w: Wesen<G>, g: G, [l, o, r, u]: Kasten): Ebenen {
  const f = w.faktor, [dx, dy] = versatz(w, g), b = new Fellblatt((r - l) / f - 1e-7, (u - o) / f - 1e-7, f * w.fein, (l + dx) / f, (o + dy) / f);
  w.male(b, g);
  const e = backe(b, f, [0, 0]);
  schaerfe(e, b, w.fein);
  return e;
}

/** Blendet aus, was tiefer als `tief` Punkte unter dem Boden liegt: Rauch und Staub sollen den Rahmen nicht nach unten strecken. */
function kappe(e: Ebenen, tief: number): Ebenen {
  const { w, h } = e.farbe;
  for (let y = Math.max(0, Math.ceil(e.fy + tief - 3)); y < h; y++) {
    const k = Math.max(0, (e.fy + tief - y) / 3);
    for (const b of [e.farbe, e.normal, e.glut]) if (b) for (let i = y * w * 4; i < (y + 1) * w * 4; i++) b.d[i] *= k;
  }
  return e;
}

function merkpunkte<G>(w: Wesen<G>, a: Ablauf<G>): Bewegung['punkte'] {
  const u = w.faktor / (w.masstab ?? MASSSTAB);
  return (i) => Object.fromEntries(Object.entries(w.merk(a.gerippe(i))).map(([k, [x, y]]) => [k, [x * u, y * u]]));
}

export function bewegung<G>(w: Wesen<G>, a: Ablauf<G>): Bewegung {
  let blatt: Kasten | undefined;
  return {
    frames: a.frames, fps: a.fps, ...(a.weg ? { weg: a.weg } : {}), punkte: merkpunkte(w, a),
    male: (i) => {
      const g = a.gerippe(i), e = leib(w, g, (blatt ??= kasten(w, a))), l = new Glut(e, w.faktor);
      w.leuchte(l, g, 1);
      a.danach?.(e, l, g, i);
      return kappe(e, (a.feld ?? w.feld)[3] * w.faktor);
    },
  };
}

type Sterben<G> = Omit<Ende, 'fps' | 'schluss' | 'koerper' | 'herz'> & { herz: (g: G) => P2; koerper: (g: G) => P2[] };
/** Tod: ein Ablauf, dessen Leib nach dem Treffer zerfällt; das letzte Bild ist leer. Gemalt werden nur `bilder` Bilder, die Dauer bleibt. */
export function tod<G>(w: Wesen<G>, lang: Ablauf<G>, ende: Sterben<G>, bilder = 14): Bewegung {
  const q = (lang.frames - 1) / (bilder - 1), a: Ablauf<G> = { ...lang, frames: bilder, fps: lang.fps / q, gerippe: (i) => lang.gerippe(i * q) };
  const o: Ende = { ...ende, von: ende.von / q, bis: ende.bis / q, fps: a.fps, schluss: a.frames - 1, herz: (i) => ende.herz(a.gerippe(i)), koerper: (i) => ende.koerper(a.gerippe(i)) };
  let blatt: Kasten | undefined;
  return {
    frames: a.frames, fps: a.fps, punkte: merkpunkte(w, a),
    male: (i) => {
      const g = a.gerippe(i), e = leib(w, g, (blatt ??= kasten(w, a))), l = new Glut(e, w.faktor), d = fortschritt(o, i);
      a.danach?.(e, l, g, i);
      w.leuchte(l, g, 1 - d * 1.15 > 0 ? (1 - d) ** 0.6 : 0);
      zerfall(e, l, o, i);
      rauch(e, l, o, i);
      blitz(l, o, i - 1);
      return kappe(e, (a.feld ?? w.feld)[3] * w.faktor);
    },
  };
}
