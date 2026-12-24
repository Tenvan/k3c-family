// Zauber der Klasse Heiler: AUFERSTEHUNG. Eine Lichtsäule schlägt in 0,1 s vom Himmel ins Gras, wo die Krone liegt (oben 0,6, unten
// 1,5 Units halb breit); ein Strahlenkranz platzt auf, eine kleine Welle läuft 2,4 Units nach beiden Seiten, Funken steigen in der
// Säule auf. Oben verliert sie sich im Dunst. Krone, König und die fliehenden Gierlinge zeichnet das Spiel.
import { glatt, klemme, type Ebenen, type Stueck } from '../../core';
import { aus, F, strahl, Tafel, UNIT, wurf, type Lichtschicht } from './lightBrush';
import { front } from './lightWave';

const DICHTE = 18, BILDER = 30, FPS = 20, HOCH = 9.8, EINSCHLAG = 0.08;

/** Funken steigen in der Säule, unten dicht, oben einzeln. */
function funken(l: Lichtschicht, s: number, k: number): void {
  for (let i = 0; i < 70; i++) {
    const u = (s * (0.55 + 0.5 * wurf(i, 61)) + wurf(i, 62)) % 1;
    l.funke([(wurf(i, 63) - 0.5) * 110 * (1 - 0.35 * u) + Math.sin(u * 7 + i) * 4, -4 - 330 * u], -1.57, 5, 1.3 + 1.2 * wurf(i, 64), k * Math.sin(Math.PI * u) * 0.95, i, i % 5 ? F.gold : F.kern);
  }
}

/** Goldregen des Einschlags: Funken springen im Bogen aus dem Gras. */
function wurfgarbe(l: Lichtschicht, d: number): void {
  for (let i = 0; i < 48; i++) {
    const u = d / (0.5 + 0.6 * wurf(i, 82));
    if (d <= 0 || u >= 1) continue;
    const w = -1.57 + (wurf(i, 83) - 0.5) * 2.2, v = (90 + 190 * wurf(i, 84)) * ((1 - Math.exp(-d * 2.4)) / 2.4), y = -6 + Math.sin(w) * v + 90 * d * d;
    l.funke([Math.cos(w) * v, Math.min(4, y)], Math.atan2(Math.sin(w) + d * 1.6, Math.cos(w)), 3.5, 1.2 + wurf(i, 85), (1 - u) ** 0.7, i, i % 4 ? F.gold : F.gruenH);
  }
}

function licht(i: number, n: number): Ebenen {
  const s = (i + 0.6) / FPS, d = s - EINSCHLAG, ende = (n + 2.5) / FPS, t = new Tafel({ links: 3.6, rechts: 3.6, oben: HOCH + 0.1, unten: 0.6 }, DICHTE), l = t.licht;
  const saeule = (0.55 + 0.45 * Math.exp(-Math.max(0, d) * 2.6)) * (1 - glatt(0.75, ende, s)) * (1 + 0.05 * Math.sin(s * 27));
  strahl(l, { oben: HOCH * UNIT, bo: 24, bu: 70, k: 1.08 * saeule, s: s * 1.6, bis: klemme(0.45 + (s / EINSCHLAG) * 0.55) });
  // Heißer Fuß der Säule
  if (d > 0) l.schein([0, -16], 62, 1.5 * saeule * glatt(0, 0.08, d), 7, F.hell, s * 2);
  funken(l, s, saeule * glatt(0, 0.15, s));
  wurfgarbe(l, d);
  l.schlag([0, -14], d / 0.42, 96, 14, 0.9);
  const u = klemme(d / 0.85), r = 2.4 * UNIT * aus(u);
  for (const seite of [-1, 1] as const) front(l, { x: seite * r, seite, hoch: 34 * (1 - 0.35 * u), k: (1 - u) ** 1.1 * glatt(5, 60, r), s, seed: seite > 0 ? 60 : 160, lang: 0.55 });
  return t.fertig({ hof: 0.7, rad: 9, ton: 0.55 });
}

export const auferstehung: Stueck = { id: 'zauber/auferstehung', masstab: DICHTE, bewegungen: { licht: { frames: BILDER, fps: FPS, male: licht } } };
