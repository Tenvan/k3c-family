// Wegelagerer (Britannien): ersetzt den Gierling, darum dessen Bildzahlen, Takt und Merkpunkte. Ein Dieb aus dem Sherwood-Wald, der aus der Hocke mit dem Dolch zusticht.
import { klemme, M, MASSSTAB, mix, mix3, zufall, type Ebenen, type Stueck } from '../../core';
import { tupfer } from '../foes/dust';
import type { Glut } from '../foes/glow';
import { plus, richtung, strecke, type P2 } from '../foes/rig';
import { gerippe } from '../foes/skeleton';
import { bewegung, tod, type Wesen } from '../foes/stage';
import { MAGENTA, WEISSGLUT } from '../foes/tones';
import { AUGEN, DOLCH, male, sackkreuz, type Diebgerippe } from './thiefBody';
import { lauf, LIEGT, MASS, SACK_LOS, steht, sticht, STICH, stirbt, type Diebhaltung } from './thiefMoves';
import { GOLD, GOLD_D } from './tones';

const FAKTOR = (0.47 * M) / 760;
/** Umlauf 0,56 s bei 3 Units je Sekunde. */
const WEG = 1.68;
const spitze = (g: Diebgerippe): P2 => {
  const { hand, ellbogen } = g.armN, w = strecke(ellbogen, hand);
  return g.h.klinge > 0.5 ? plus(hand, richtung(g.h.kwi, DOLCH)) : [hand[0] + Math.cos(w) * 110, hand[1] + Math.sin(w) * 110];
};

const wesen: Wesen<Diebgerippe> = {
  faktor: FAKTOR, fein: 4, feld: [-560, -960, 700, 60], male,
  anker: (g) => {
    const [x, y] = g.brust(0, 0);
    return [x - 70, y + 515];
  },
  leuchte: (l, g, wach) => {
    for (const a of AUGEN) l.auge({ ort: g.kopf(a.u, a.v), win: (g.h.kw * Math.PI) / 180 + 0.24, l: a.l, b: 6, k: wach });
  },
  merk: (g) => ({ spitze: spitze(g), hand: g.armN.hand, auge: g.kopf(62, 3) }),
};
const bau = (h: Diebhaltung) => gerippe(h, MASS);
const zu = (h: (i: number) => Diebhaltung) => (i: number) => bau(h(i));
/** Wo der Sack sich vom Rücken löst. */
const VON = sackkreuz(bau(stirbt(SACK_LOS, [0, 0])))(0, 0);
const koerper = (g: Diebgerippe): P2[] => [g.kopf(0, 0), g.brust(0, -40), g.brust(0, 60), g.becken(0, 0), g.beinN.knie, g.beinF.knie, g.armN.ellbogen, [g.h.sack > 0.5 ? g.h.lx : g.hals[0], -90]];

/** Dolchspur: Der Stoß zieht zwei helle Linien hinter der Klinge her und blitzt an der Spitze. */
function stichspur(l: Glut, g: Diebgerippe, i: number): void {
  const k = i === STICH ? 1 : i === STICH + 1 ? 0.35 : 0, [x, y] = spitze(g);
  if (!k) return;
  for (const [d, lang] of [[-26, 300], [22, 230]]) l.zug([[x - lang, y + d * 1.5, 2], [x - lang * 0.4, y + d, 8], [x - 24, y + d * 0.3, 3]], (t, rand) => [mix3(MAGENTA, WEISSGLUT, t), 0.5 * k * t * (1 - rand)]);
  l.schein([x, y], 120, MAGENTA, 0.5 * k).schein([x, y], 46, WEISSGLUT, 0.8 * k);
}

/** Aus dem geplatzten Sack springen Münzen, hüpfen einmal und bleiben liegen; mit dem Leib verlöschen sie. */
function muenzregen(e: Ebenen, i: number): void {
  const r = zufall(29), t = (i - 3.6) / 16;
  for (let n = 0; n < 18; n++) {
    const [vx, vy, , spaet] = [(r() - 0.4) * 900, 700 + 700 * r(), r(), r() * 0.12], s = t - spaet, g = 5200;
    if (s < 0) continue;
    const auf = vy / g + Math.sqrt((vy / g) ** 2 + (2 * 150) / g), s2 = s - auf, y = s2 < 0 ? -160 - vy * s + 0.5 * g * s * s : -10 - Math.max(0, 260 * s2 - 0.5 * g * s2 * s2), x = mix(VON[0], LIEGT[0], 0.7) + vx * Math.min(s, auf + 0.1);
    tupfer(e, FAKTOR, [x, Math.min(-9, y)], s2 < 0 ? n + s * 30 : 0, [17, 9], n % 3 ? GOLD : GOLD_D, klemme((14.5 - i) / 3), n);
  }
}

export const wegelagerer: Stueck = {
  id: 'gegner/wegelagerer',
  bewegungen: {
    idle: bewegung(wesen, { frames: 12, fps: 6, gerippe: zu((i) => steht(i / 12)) }),
    lauf: bewegung(wesen, { frames: 14, fps: 25, weg: WEG, gerippe: zu((i) => lauf(i / 14, (WEG * MASSSTAB) / FAKTOR)) }),
    angriff: bewegung(wesen, { frames: 16, fps: 16, gerippe: zu(sticht), feld: [-620, -960, 960, 60], danach: (_e, l, g, i) => stichspur(l, g, i) }),
    death: tod(wesen, { frames: 17, fps: 16, gerippe: zu((i) => stirbt(i, VON)), feld: [-760, -1000, 760, 60], danach: (e, _l, _g, i) => muenzregen(e, (i * 16) / 13) }, { treffer: [150, -470], von: 6, bis: 14, gross: 700, herz: (g) => g.brust(0, 20), koerper, seed: 61 }),
  },
};
