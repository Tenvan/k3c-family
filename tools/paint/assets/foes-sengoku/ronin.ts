// Ronin (Sengoku, 0,58 M): ersetzt den Goblin, darum dessen Bewegungen, Bildzahlen und Treffer. Ein herrenloser Samurai, der sein langes Schwert nachschleift und von oben zuschlägt.
import { hex, klemme, M, MASSSTAB, mix3, zufall, type Ebenen, type Stueck } from '../../core';
import { tupfer } from '../foes/dust';
import type { Glut } from '../foes/glow';
import { lauf, SCHLAG, SCHLAGBILDER, schlaegt, steht, stirbt } from '../foes/goblinMoves';
import type { P2 } from '../foes/rig';
import { bewaffnet, gerippe, waffe, type Waffenhaltung } from '../foes/skeleton';
import { bewegung, tod, type Wesen } from '../foes/stage';
import { MAGENTA, WEISSGLUT } from '../foes/tones';
import { sichel } from '../foes-mine/swoosh';
import { schneidenpunkt } from './gear';
import { AUGEN, KLINGE, male, MASS, type Roningerippe } from './roninBody';

/** Maßstab und Weg des Goblins: Seine Schritte sitzen damit am Boden. */
const FAKTOR = (0.52 * M) / 942;
const WEG = 2.4;
const FPS = 16;
const spitze = (h: Waffenhaltung, t = 1): P2 => schneidenpunkt(waffe(h), h.kwi, KLINGE, t);

const wesen: Wesen<Roningerippe> = {
  faktor: FAKTOR, fein: 5, feld: [-1060, -1180, 760, 50], male,
  anker: (g) => {
    const [x, y] = g.brust(0, 0);
    return [x - 50, y + 680];
  },
  leuchte: (l, g, wach) => {
    for (const a of AUGEN) l.auge({ ort: g.kopf(a.u, a.v), win: (g.h.kw * Math.PI) / 180 + 0.16, l: a.l, b: 7, k: wach });
  },
  merk: (g) => ({ spitze: spitze(g.h), hand: g.armN.hand, auge: g.kopf(AUGEN[0].u, AUGEN[0].v) }),
};

/** Der Mensch steht höher und aufrechter als der Goblin; die Füße bleiben, wo sie sind. */
function aufrecht(h: Waffenhaltung): Waffenhaltung {
  return { ...h, hy: h.hy * 1.13, bw: h.bw > 0 ? h.bw * 0.62 : h.bw, kx: 46, ky: -176, kw: h.kw * 0.6 + 4, tw: h.tw * 0.7 };
}
/** Arme neu greifen lassen: Die Schultern sitzen anders als beim Goblin. Im Lauf und im Sturz führt die Haltung die Hände selbst. */
const greift = (h: Waffenhaltung): Waffenhaltung => bewaffnet(h, MASS, -74);
/** `n` = Bilder je Welle des Mantels. */
const zu = (h: (i: number) => Waffenhaltung, n: number, griff = true) => (i: number): Roningerippe => {
  const a = aufrecht(h(i));
  return { ...gerippe(griff ? greift(a) : a, MASS), ph: i / n };
};
const koerper = (g: Roningerippe): P2[] => [g.hals, g.brust(0, -60), g.brust(-50, 60), g.brust(50, 60), g.becken(-40, 0), g.becken(40, 10), g.beinN.knie, g.beinF.knie, g.armF.ellbogen];

/** Funken, wo die Klinge in den Boden fährt, und ein paar Erdkrumen. */
function einschlag(e: Ebenen, l: Glut, i: number): void {
  const t = (i - SCHLAG) / FPS, [x, y0] = spitze(aufrecht(greift(aufrecht(schlaegt(SCHLAG))))), y = Math.min(-20, y0), r = zufall(61);
  if (t < 0 || t > 0.3) return;
  const k = 1 - t / 0.3;
  l.schein([x, y], 190, MAGENTA, 0.5 * k * k).schein([x, y], 70, WEISSGLUT, 0.6 * k * k);
  for (let j = 0; j < 16; j++) {
    const w = -2.9 + 2.7 * r(), v = 900 + 1500 * r(), px = x + Math.cos(w) * v * t, py = y + Math.sin(w) * v * t + 5200 * t * t, g = 9 + 10 * r();
    if (py > -6) continue;
    if (j % 2) l.funke([px, py], Math.atan2(Math.sin(w) * v + 10400 * t, Math.cos(w) * v), g * 0.8, klemme(t * 3), k, j);
    else tupfer(e, FAKTOR, [px, py], w + t * 9, [g * 1.5, g], mix3(hex('#2e2723'), hex('#a5835f'), r()), klemme(k * 1.5), j);
  }
}

export const ronin: Stueck = {
  id: 'gegner/ronin',
  bewegungen: {
    idle: bewegung(wesen, { frames: 12, fps: 6, gerippe: zu((i) => steht(i / 12), 12) }),
    lauf: bewegung(wesen, { frames: 16, fps: 26.7, weg: WEG, gerippe: zu((i) => lauf(i / 16, (WEG * MASSSTAB) / FAKTOR), 16, false) }),
    angriff: bewegung(wesen, {
      frames: SCHLAGBILDER, fps: FPS, gerippe: zu(schlaegt, SCHLAGBILDER), feld: [-1060, -1760, 1220, 50],
      danach: (e, l, _g, i) => {
        const bahn = (q: number): [P2, P2] => {
          const h = greift(aufrecht(schlaegt(i - q)));
          return [spitze(h, 0.42), spitze(h)];
        }, farbe = mix3(hex('#e8f0ff'), MAGENTA, 0.2);
        if (i === SCHLAG - 1) sichel(e, l, { bahn, lang: 0.7, k: 0.5, glut: 0.35, farbe, hinter: true });
        if (i === SCHLAG) sichel(e, l, { bahn, lang: 1.1, k: 1, glut: 0.5, farbe, hinter: true });
        einschlag(e, l, i);
      },
    }),
    death: tod(wesen, { frames: 17, fps: FPS, gerippe: zu(stirbt, 16, false), feld: [-1180, -1250, 760, 50] }, { treffer: [110, -660], von: 6, bis: 14, gross: 950, herz: (g) => g.brust(20, 40), koerper, seed: 12 }),
  },
};
