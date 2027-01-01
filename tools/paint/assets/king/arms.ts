// Der gehobene Arm der Gesten allein (B-1375): Im Ritt legt ihn das Spiel über die laufende Gangart (art/arms.rs), das Tier darunter läuft weiter und die
// Zügelhand hält Zügel und Banner. Ein Blatt für alle Reittiere, mit denselben Bildern und Zeiten wie die ganzen Gesten.
import { Bild, klemme, zufall, type Bewegung, type Ebenen } from '../../core';
import type { Tracht } from './attire';
import { imAusschnitt, inUnits, oberkoerper, rund } from './frames';
import { blende, type Geste } from './gesture';
import { GESTEN } from './gestures';
import { kopf } from './head';
import type { Haltung } from './pose';
import { freierArm, schulterpelz } from './rider';
import { Figurenblatt, type Ausschnitt } from './sheet';
import { bemale } from './strokes';

/** Platz um den Fußpunkt in Bildpunkten; was frei bleibt, schneidet der Packer weg. */
const PLATZ: Ausschnitt = [150, 240, 150, 8];
/** Wann der Arm sich von den Zügeln löst und zu ihnen zurückkehrt: Ein- und Ausblenden je Geste. */
const DA: Record<string, [number, number, number, number]> = { zauber: [0.08, 0.17, 0.76, 0.88], hieb: [0.08, 0.17, 0.76, 0.88], schild: [0.1, 0.2, 0.8, 0.92] };

/** Schneidet den Kopf aus: Er liegt im Ritt schon unter dem Blatt und gehört vor Arm und Pelz. */
function hinterKopf(b: Figurenblatt, h: Haltung): void {
  const davor = new Figurenblatt(PLATZ, b.tracht);
  kopf(davor, h, zufall(11));
  for (let i = 0; i < b.a.length; i++) {
    const frei = 1 - davor.a[i];
    b.a[i] *= frei;
    for (let c = 0; c < 3; c++) b.alb[i * 3 + c] *= frei;
  }
}

/** So weit nach hinten und vorn (Bildpunkte) reicht das Leuchten: Schmaler passt jede Geste in eine Zeile des Blatts, eine zweite kostete das Doppelte an Speicher. */
const SCHEIN: Record<string, [number, number]> = { zauber: [20, 88], hieb: [66, 88], schild: [20, 60] };
function begrenzt(g: Bild, [hinten, vorn]: [number, number]): Bild {
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) {
    const u = x + 0.5 - PLATZ[0], k = klemme((u + hinten) / 6) * klemme((vorn - u) / 6), i = (y * g.w + x) * 4;
    for (let c = 0; c < 3; c++) g.d[i + c] *= k;
  }
  return g;
}

function arm(name: string, g: Geste, p: number, tracht?: Tracht): Ebenen {
  const { h, bei = {}, glut } = g.szene(p), da = blende(p, ...DA[name]), b = new Figurenblatt(PLATZ, tracht);
  if (da > 0) {
    bei.hinterArm?.(b);
    if (bei.ueberKragen) bei.ueberKragen(b);
    else {
      freierArm(b, h, 1);
      schulterpelz(b, h, 1, 0.3);
    }
    hinterKopf(b, h);
    bei.vorn?.(b);
  }
  const { farbe, normal } = bemale(b, { arm: h.arm.stelle, brust: h.T, geraet: bei.geraet }, true);
  for (let i = 0; i < farbe.d.length; i++) farbe.d[i] *= da;
  const licht = glut && new Bild(farbe.w, farbe.h);
  if (licht) glut(licht, imAusschnitt(PLATZ));
  return { farbe, normal, ...(licht ? { glut: begrenzt(licht, SCHEIN[name]) } : {}), fx: PLATZ[0], fy: PLATZ[1] };
}

export const arme = (tracht?: Tracht): Record<string, Bewegung> => Object.fromEntries(Object.entries(GESTEN).map(([name, g]) => [name, {
  frames: g.frames, fps: rund(g.frames / g.sekunden, 100), male: (i: number, n: number) => arm(name, g, i / n, tracht),
  punkte: (i: number, n: number) => Object.fromEntries(Object.entries({ ...oberkoerper(g.szene(i / n).h), ...g.punkte(i / n) }).map(([was, q]) => [was, inUnits(q)])),
}]));
