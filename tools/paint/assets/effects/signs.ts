// Kleine Zeichen: „kein Ziel“ als blasser, unterbrochener Kreis mit Querstrich und der Kristallsplitter des Splitter-Titans.
import { backe, Blatt, glutbild, hex, mix3, type Ebenen, type RGB, type Stueck } from '../../core';
import { bild, dunkel, type P2 } from './common';
import { Licht, type Zugpunkt } from './light';

const KREIDE: RGB = [0.82, 0.88, 0.96];

/** Zwei lockere Kreidebögen und ein Querstrich: hier ist nichts zu treffen. */
function keinZiel(): Ebenen {
  const f = 1.5, e = dunkel(14, 14, f), l = new Licht(e, f);
  const bogen = (von: number, bis: number, r: number, k: number) => {
    const p = Array.from({ length: 13 }, (_v, i): Zugpunkt => {
      const t = i / 12, w = von + (bis - von) * t;
      return [Math.cos(w) * r, Math.sin(w) * r * 0.96, 0.35 + 0.75 * Math.sin(Math.PI * t) ** 0.6];
    });
    l.zug(p, (_t, rand) => [KREIDE, k * (1 - 0.45 * rand)]);
  };
  bogen(-2.5, 0.35, 9.4, 0.72);
  bogen(0.75, 3.35, 9, 0.62);
  l.zug([[-6.2, 6, 0.3], [0, 0.3, 0.95], [6.6, -6, 0.3]], (_t, rand) => [KREIDE, 0.72 * (1 - 0.45 * rand)]);
  return l.schein([0, 0], 13, KREIDE, 0.09, 1) && e;
}

/** Kristallsplitter, Spitze nach rechts: zwei Facetten, kaltes Eigenlicht. */
function splitter(): Ebenen {
  const b = new Blatt(40, 26, 12, -20, -13), tief = hex('#3f4f86'), hell = hex('#a9c4f0'), rand: P2[] = [[-14, -1], [-6, -5.6], [6, -4.4], [15, 0.4], [4, 5], [-8, 4]];
  b.form(rand, { f: (x, y) => mix3(tief, hell, 0.35 - y * 0.05 + x * 0.012), rund: 3, glanz: 0.9, win: 0.1 });
  b.form([[-14, -1], [-6, -5.6], [6, -4.4], [15, 0.4], [-2, -0.6]], { f: hell, rund: 2, glanz: 1, ao: 0.2, aoR: 1.5, win: 0.1 });
  b.strich([[-13, -1, 0.3], [-2, -0.6, 0.5], [14, 0.4, 0.3]], hex('#e6f0ff'));
  const f = 1.4, e = backe(b, f, [0, 0]), g = glutbild(e);
  for (let i = 0; i < g.d.length; i += 4) for (let c = 0; c < 3; c++) g.d[i + c] = e.farbe.d[i + c] * [0.22, 0.28, 0.42][c];
  new Licht(e, f).schein([1, 0], 12, hex('#6f8cff'), 0.4, 1.6);
  return e;
}

export const zeichen: Stueck[] = [bild('kein-ziel', { idle: { frames: 1, fps: 1, male: keinZiel } }, 1.5), bild('splitter', { idle: { frames: 1, fps: 1, male: splitter } }, 1.4)];
