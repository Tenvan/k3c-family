// Tengu (Sengoku, 0,62 M): ersetzt den Goblin-Bogenschützen, darum dessen Bewegungen, Bildzahlen und Merkpunkte. Bergdämon mit langer Nase und Rabenflügeln; den fliegenden Pfeil setzt das Spiel.
import { hex, M, MASSSTAB, mix3, zufall, zug as linie, type Ebenen, type Gl, type Stueck } from '../../core';
import type { Schuetzengerippe, Schuetzenhaltung } from '../foes/archerBody';
import { enden, SEHNE } from '../foes/archerBow';
import { gerippe, lauf, pfeilspitze, schiesst, SCHUSS, SCHUSSBILDER, steht, stirbt } from '../foes/archerMoves';
import { tupfer } from '../foes/dust';
import type { Glut } from '../foes/glow';
import type { P2 } from '../foes/rig';
import { bewegung, tod, type Wesen } from '../foes/stage';
import { MAGENTA, WEISSGLUT } from '../foes/tones';
import { male } from './tenguBody';
import { AUGEN } from './tenguHead';

const FAKTOR = (0.6 * M) / 1000;
/** Umlauf 0,8 s bei 3 Units je Sekunde. */
const WEG = 2.4;

/** Glut der Pfeilspitze; k wächst mit der Spannung. */
function spitzenglut(l: Glut, p: P2, k: number): void {
  l.schein(p, 150, MAGENTA, 0.5 * k).schein(p, 80, MAGENTA, 0.7 * k).schein(p, 38, WEISSGLUT, 0.9 * k);
}

const wesen: Wesen<Schuetzengerippe> = {
  faktor: FAKTOR, fein: 4, feld: [-620, -1240, 780, 60], male,
  anker: (g) => {
    const [x, y] = g.brust(0, 0);
    return [x - 30, y + 710];
  },
  leuchte: (l, g, wach) => {
    for (const a of AUGEN) l.auge({ ort: g.kopf(a.u, a.v), win: (g.h.kw * Math.PI) / 180 + 0.28, l: a.l, b: 6, k: wach });
    const p = pfeilspitze(g);
    if (p) spitzenglut(l, p, (0.6 + 0.0026 * Math.max(0, g.h.zug - 26)) * wach);
  },
  merk: (g) => ({ spitze: pfeilspitze(g) ?? g.armF.hand, hand: g.armF.hand, auge: g.kopf(AUGEN[0].u, AUGEN[0].v) }),
};

/** Der Tengu steht stolz und gerade: kaum Buckel, Kopf über den Schultern. Liegt er, bleibt alles beim Alten. */
function aufrecht(h: Schuetzenhaltung): Schuetzenhaltung {
  return { ...h, bw: h.bw > 0 ? h.bw * 0.5 : h.bw, kx: h.kx - 54, ky: h.ky - 34, kw: h.kw < 0 ? h.kw * 0.7 : h.kw };
}
const zu = (h: (i: number) => Schuetzenhaltung) => (i: number) => gerippe(aufrecht(h(i)));

/** Sehne als feine Linie; nach dem Schuss schwirrt sie. */
function sehne(e: Ebenen, g: Schuetzengerippe): void {
  const { h, bogenkreuz: A } = g, [o, u] = enden(g.fest ? h.zug : 0), punkt = ([x, y]: P2): Gl => [e.fx + x * FAKTOR, e.fy + Math.min(-6, y) * FAKTOR, 0.42], f = hex('#efe6d2');
  const zeichne = (x: number, deck: number) => {
    const p = [A(...o), g.fest ? g.armN.hand : A(x, 0), A(...u)].map(punkt);
    linie(e.farbe, p, () => f, deck);
    if (e.normal) linie(e.normal, p, () => [0.4, 0.4, 0.5], deck);
  };
  if (Math.abs(h.sehne) > 2) for (const q of [-1, 0.2]) zeichne(SEHNE + h.sehne * q, 0.4);
  zeichne(SEHNE + h.sehne, 0.85);
}

/** Nach dem Schuss lösen sich ein paar schwarze Federn und trudeln zu Boden. */
function federn(e: Ebenen, i: number): void {
  const t = (i - SCHUSS) / 16, r = zufall(77);
  if (t <= 0 || t > 0.56) return;
  for (let j = 0; j < 5; j++) {
    const x = -150 - 120 * r() - (260 + 240 * r()) * t, y = -820 + 240 * r() - 200 * t + (700 + 400 * r()) * t * t, w = 0.6 + r() * 2 + 3 * Math.sin(t * 9 + j);
    tupfer(e, FAKTOR, [x, y], w, [34, 7], mix3(hex('#14121c'), hex('#4a4a68'), r()), Math.min(1, (0.56 - t) * 6, t * 12), j);
  }
}

const koerper = (g: Schuetzengerippe): P2[] => [g.hals, g.kopf(40, 0), g.brust(0, -60), g.brust(-90, 40), g.brust(0, 60), g.becken(0, -40), g.beinN.knie, g.beinF.knie, g.beinN.huefte];

export const tengu: Stueck = {
  id: 'gegner/tengu',
  bewegungen: {
    idle: bewegung(wesen, { frames: 12, fps: 6, gerippe: zu((i) => steht(i / 12)), danach: (e, _l, g) => sehne(e, g) }),
    lauf: bewegung(wesen, { frames: 16, fps: 20, weg: WEG, gerippe: zu((i) => lauf(i / 16, (WEG * MASSSTAB) / FAKTOR)), danach: (e, _l, g) => sehne(e, g) }),
    angriff: bewegung(wesen, {
      frames: SCHUSSBILDER, fps: 16, gerippe: zu(schiesst), feld: [-620, -1420, 1200, 60],
      danach: (e, l, g, i) => {
        sehne(e, g);
        federn(e, i);
        const [x, y] = g.armF.hand, k = 1 - (i - SCHUSS) / 2;
        if (i >= SCHUSS && k > 0) l.schein([x + 60, y], 170, MAGENTA, 0.8 * k).zug([[x - 60, y, 6], [x + 120, y, 12], [x + 330, y + 4, 2]], (t, rand) => [mix3(WEISSGLUT, MAGENTA, rand), 0.8 * k * (1 - 0.5 * t)]);
      },
    }),
    death: tod(wesen, { frames: 17, fps: 16, gerippe: zu(stirbt), feld: [-1180, -1340, 880, 60], danach: (e, _l, g) => sehne(e, g) }, { treffer: [130, -720], von: 8, bis: 14.5, gross: 950, herz: (g) => g.brust(30, 40), koerper, seed: 13 }),
  },
};
