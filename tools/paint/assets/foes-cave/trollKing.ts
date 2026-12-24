// Troll-König (Miniboss der Höhle): 1,4 M, einen Kopf größer als seine Trolle, mit Krone aus Tropfstein und Knochen.
import { hex, klemme, M, MASSSTAB, type Gl, type Stueck } from '../../core';
import type { Glut } from '../foes/glow';
import { mal } from '../foes/goblinBody';
import { G, plus, richtung, zwischen, type P2 } from '../foes/rig';
import { gerippe, type Gerippe, type Waffenhaltung } from '../foes/skeleton';
import { bewegung, tod, type Wesen } from '../foes/stage';
import { MAGENTA } from '../foes/tones';
import { bruch, rissglut, widerschein } from './glimmer';
import { HOCH, KOPF, male, MASS } from './trollKingBody';
import { aufprall, schwung } from './strike';
import { KEULE, keulenort, KEULENRISS, keulenkreuz } from './trollKingGear';
import { AUGEN, KRISTALL, kronenkreuz } from './trollKingHead';
import { lauf, RAMMT, RUF, ruft, RUFBILDER, SCHLAG, SCHLAGBILDER, schlaegt, SPITZE, steht, stirbt } from './trollKingMoves';

type G1 = Gerippe<Waffenhaltung>;
/** Bildpunkte je Unit. */
const DICHTE = 24;
const FAKTOR = ((1.42 * M) / HOCH) * (DICHTE / MASSSTAB);
const FPS = 14;
/** Weg je Umlauf in Units. */
const WEG = 3.2;
/** Glut, die beim Ruf von der Keule aus durch den Boden läuft. */
const WURZELN: Gl[][] = [bruch([[-20, -8], [-150, -16], [-330, -6]], 9, 84), bruch([[20, -8], [160, -18], [360, -6]], 9, 85)];
/** Wo die Keule beim Ruf im Boden steckt. */
const FUSS = SPITZE[0];
const spitze = (h: Waffenhaltung, l = KEULE): P2 => plus(keulenort(h), richtung(h.kwi, l));

/** Ob ein Punkt der Keule verdeckt ist: Nur beim Ausholen und nach dem Loslassen liegt sie hinter Armen, Leib und Kopf. */
function verdeckt(g: G1, [x, y]: P2 | Gl): boolean {
  const nah = (o: P2, r: number) => Math.hypot(x - o[0], y - o[1]) < r, { schulter: s, ellbogen: e, hand } = g.armN;
  if (g.h.kvorn > 0.5) return false;
  return nah([s[0] - 80, s[1] - 40], 110) || nah([s[0] + 60, s[1] - 40], 110) || nah(zwischen(s, e, 0.6), 110) || nah(e, 95) || nah(zwischen(e, hand, 0.5), 95) || nah(g.brust(-40, 0), 330) || nah(g.kopf(20, 0), 220);
}
/** Die sichtbaren Stücke eines Risses: Glut liegt über allem und schiene sonst durch den Leib. */
function frei(g: G1, zug: Gl[]): Gl[][] {
  const o: Gl[][] = [];
  let lauf: Gl[] = [];
  for (const p of zug) {
    if (verdeckt(g, p)) lauf = [];
    else if (lauf.push(p) === 2) o.push(lauf);
  }
  return o;
}

/** Augen, Kronenkristall und der Riss in der Keule. */
function leuchte(l: Glut, g: G1, wach: number): void {
  const { h } = g, K = mal(g.kopf, KOPF), k = wach * h.glut, kristall = kronenkreuz(K, h).K(...KRISTALL), S = keulenkreuz(keulenort(h), h.kwi), riss = KEULENRISS.flatMap((r) => frei(g, G(r, S))), offen = riss.length > 0 ? 1 : 0;
  for (const a of AUGEN) l.auge({ ort: K(a.u, a.v), win: (h.kw * Math.PI) / 180 + 0.12, l: a.l, b: 9, k: wach * (a.l > 20 ? 1 : 0.7) });
  l.schein(kristall, 120, MAGENTA, 0.34 * k).tupf(kristall, 1.57 + (h.kw * Math.PI) / 180, 30, 8, [1, 0.62, 0.92], 0.7 * k, 5);
  // Auch im Stand glüht die Keule sichtbar, sonst liest man sie nicht als Waffe
  for (const r of riss) rissglut(l, r, Math.max(k, 0.9 * wach * klemme(h.glut * 3)));
  widerschein(l, [{ ort: kristall, r: 210, k: 0.7 * k }, { ort: K(110, -40), r: 150, k: 0.35 * wach }, { ort: S(0, -400), r: 250, k: 0.7 * k * offen }, { ort: K(120, 90), r: 220, k: 0.5 * wach * h.maul * h.glut }]);
}

const wesen: Wesen<G1> = {
  faktor: FAKTOR, masstab: DICHTE, fein: 5, feld: [-860, -1640, 860, 40], male, leuchte,
  anker: (g) => {
    const [x, y] = g.brust(0, 0);
    return [x - 60, y + 870];
  },
  merk: (g) => ({ spitze: spitze(g.h), hand: g.armN.hand, auge: g.kopf(90, -60), maul: g.kopf(200, 90) }),
};
const zu = (h: (i: number) => Waffenhaltung) => (i: number) => gerippe(h(i), MASS);
const koerper = (g: G1): P2[] => [g.hals, g.brust(0, -160), g.brust(-220, 0), g.brust(200, 20), g.becken(-160, -40), g.becken(200, -20), g.beinN.knie, g.beinF.knie, g.armF.ellbogen];

export const trollKoenig: Stueck = {
  id: 'bosse/troll-koenig', masstab: DICHTE,
  bewegungen: {
    idle: bewegung(wesen, { frames: 12, fps: 5, gerippe: zu((i) => steht(i / 12)) }),
    lauf: bewegung(wesen, { frames: 14, fps: 12, weg: WEG, gerippe: zu((i) => lauf(i / 14, (WEG * DICHTE) / FAKTOR)) }),
    angriff: bewegung(wesen, {
      frames: SCHLAGBILDER, fps: FPS, gerippe: zu(schlaegt), feld: [-880, -1900, 1400, 40],
      danach: (e, l, _g, i) => {
        const bahn = (q: number): [P2, P2] => [spitze(schlaegt(i - q), 250), spitze(schlaegt(i - q), KEULE)];
        if (i === SCHLAG) schwung(e, l, FAKTOR, { bahn, lang: 0.86, k: 0.9, farbe: hex('#a9b1a6'), kern: MAGENTA });
        aufprall(e, FAKTOR, spitze(schlaegt(SCHLAG), 500)[0], (i - SCHLAG + 0.6) / FPS, { gross: 250, hoch: 300, seed: 71 });
      },
    }),
    ruf: bewegung(wesen, { frames: RUFBILDER, fps: 10, gerippe: zu(ruft), feld: [-860, -1640, 960, 70],
      danach: (e, l, _g, i) => {
        const s = (i - RAMMT + 0.6) / 10, k = klemme(s * 8) * klemme((RUF + 5 - i) / 2.4), lang = klemme(0.12 + s * 1.65);
        aufprall(e, FAKTOR, FUSS, s, { gross: 250, hoch: 190, seed: 72 });
        for (const z of WURZELN) rissglut(l, z.map(([x, y, w]) => [FUSS + x * lang, y, w * (0.55 + 0.55 * lang)]), k);
        l.schein([FUSS, -20], 200 + 170 * lang, MAGENTA, 0.36 * k);
      },
    }),
    death: tod(wesen, { frames: 14, fps: 12, gerippe: zu(stirbt), feld: [-1000, -1640, 960, 40] }, { treffer: [300, -800], von: 6, bis: 12.4, gross: 1350, herz: (g) => g.brust(60, 60), koerper, seed: 24 }),
  },
};
