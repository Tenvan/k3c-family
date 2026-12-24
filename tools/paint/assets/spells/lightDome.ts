// Zauber der Klasse Heiler: GÖTTLICHER SCHILD. Eine Lichtkuppel (Halbmesser 3,2 Units, Höhe 4,75 Units) aus zehn Feldern mit
// Spitzbogen, Lilienblatt, Blattband und Ranken. `auf`: Ein Strahl fällt von oben, die Kuppel wächst vom Scheitel zum Boden.
// `stand`: Sie dreht sich je Umlauf um genau ein Feld, alle Züge wiederholen sich je Feld, darum schließt die Schleife ohne Sprung.
// `ab`: Sie löst sich vom Boden nach oben in Goldflocken. Die Haut bleibt fast durchsichtig, damit König und Kampf lesbar sind.
import { fbm, glatt, klemme, mix, type Ebenen, type Stueck } from '../../core';
import { aus, F, fenster, goldton, strahl, Tafel, TAU, UNIT, wurf, type Feld, type Lichtschicht, type P2 } from './lightBrush';

const DICHTE = 25, A = 3.2 * UNIT, HOEHE = 4.75 * UNIT, TIEFE = 0.15 * A, FELDER = 10, SCHRITT = TAU / FELDER, VIERTEL = Math.PI / 2;
const AUF = { frames: 17, fps: 20 }, STAND = { frames: 44, fps: 16 }, AB = { frames: 17, fps: 20 };

/** Stärke der Haut an einer Stelle: Umlauf th (0 = vorn) und Höhe ph (0 Boden, π/2 Scheitel). */
type Kraft = (th: number, ph: number) => number;
/** Eine Fassung der Kuppel: Lichtschicht, Drehung, Stärke, Vorder- oder Rückseite. */
interface Kuppel { l: Lichtschicht; dreh: number; kraft: Kraft; hinten: boolean }

/** Punkt der Kuppelhaut; der Scheitel läuft leicht spitz zu. */
const haut = (th: number, ph: number): P2 => {
  const c = Math.max(0, Math.cos(ph)) ** 0.94, s = Math.sin(ph);
  return [A * c * Math.sin(th), 3 - HOEHE * s * (1 + 0.035 * s ** 8) + TIEFE * c * Math.cos(th)];
};
const richtung = (a: P2, b: P2) => Math.atan2(b[1] - a[1], b[0] - a[0]);

/** Linie auf der Haut aus kurzen Zügen: vorn hell, hinten blass, zum Umriss hin dichter. */
function linie(k: Kuppel, p: (u: number) => P2, n: number, br: number, st: number, seed: number, takt = n): void {
  let v = p(0), V = haut(...v);
  for (let i = 1; i <= n; i++) {
    const q = p(i / n), Q = haut(...q), th = (v[0] + q[0]) / 2, ph = (v[1] + q[1]) / 2, l = Math.hypot(Q[0] - V[0], Q[1] - V[1]), z = i % takt;
    if (Math.cos(th) >= -0.03 !== k.hinten && l > 0.05) {
      const a = k.kraft(th, ph) * st * (0.6 + 0.6 * wurf(z, seed)) * (1 + 0.9 * Math.abs(Math.sin(th)) ** 6), w = richtung(V, Q), m: P2 = [(V[0] + Q[0]) / 2, (V[1] + Q[1]) / 2];
      k.l.zug(m, w, [l * 0.75 + 1.4, br * 1.15], goldton(0.35 + 0.3 * wurf(z, seed + 2)), a * 0.7, z + seed);
      if (!k.hinten) k.l.zug(m, w, [l * 0.6 + 0.8, br * 0.55], F.kern, a * 0.5, z * 3 + seed);
    }
    v = q;
    V = Q;
  }
}

/** Ein Feld: Spitzbogen, Lilienblatt, eingerolltes Seitenblatt und Ranke, je Seite gespiegelt; Mittelrippe und Naht. */
function feld(k: Kuppel, t: number, st: number): void {
  const m = t + SCHRITT / 2;
  for (const r of [-1, 1]) {
    linie(k, (u) => [m + r * (SCHRITT / 2) * (1 - (1 - Math.cos(u * VIERTEL)) ** 1.15), mix(0.02, 0.64, u ** 0.95)], 20, 1.15, st * 0.8, r + 2);
    linie(k, (u) => [m + r * SCHRITT * 0.2 * Math.sin(u * Math.PI) ** 0.8 * (1 - 0.45 * u), mix(0.13, 0.5, u)], 12, 0.8, st * 0.6, r + 14);
    linie(k, (u) => [m + r * SCHRITT * (0.1 + 0.26 * Math.sin(u * 3.9) * (1 - u * 0.55)), 0.17 + 0.07 * (1 - Math.cos(u * 3.9)) * (1 - u * 0.4)], 12, 0.7, st * 0.5, r + 26);
    linie(k, (u) => [m + r * SCHRITT * (0.04 + 0.4 * Math.sin(u * 4.6) * (1 - u * 0.62)), 0.9 + 0.16 * u + 0.075 * (1 - Math.cos(u * 4.6)) * (1 - u * 0.62)], 18, 0.8, st * 0.62, r + 39);
  }
  linie(k, (u) => [m, mix(0.17, 0.62, u)], 9, 0.7, st * 0.4, 52);
  linie(k, (u) => [t + 0.05 * Math.sin(u * 6), mix(0.86, 1.32, u)], 12, 0.8, st * 0.5, 63);
}

/** Alle Ornamente einer Seite: Felder, Gurtringe und das Blattband dazwischen. */
function ornament(k: Kuppel): void {
  const st = k.hinten ? 0.4 : 1.1;
  for (let i = 0; i < FELDER; i++) feld(k, k.dreh + i * SCHRITT, st);
  for (const [ph, br, s] of [[0.03, 1.5, 1], [0.7, 0.9, 0.8], [0.8, 0.9, 0.8], [1.33, 0.8, 0.8]]) linie(k, (u) => [k.dreh + u * TAU, ph], 100, br, st * s, Math.round(ph * 90), 10);
  for (let i = 0; i < FELDER * 3; i++) {
    const t = k.dreh + (i / 3) * SCHRITT;
    if (Math.cos(t) >= 0 !== k.hinten) k.l.zug(haut(t, 0.75), i % 3 ? 0.7 : -0.7, [1 + 3.4 * Math.abs(Math.cos(t)), 1.3], F.hell, k.kraft(t, 0.75) * st * 0.75, i % 3, 1);
  }
}

/** Haut: hauchdünn, nur zum Rand hin dichter, aus langen Zügen entlang der Wölbung; `puls` 0..1 läuft je Schleife einmal um. */
function schale(l: Lichtschicht, kraft: Kraft, puls: number): void {
  const zug = (th: number, ph: number, d: number, [lang, br]: P2, f: ReturnType<typeof goldton>, k: number, i: number) => {
    const p = haut(th, Math.max(0, ph - d)), q = haut(th, Math.min(1.571, ph + d));
    l.zug([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], richtung(p, q), [lang, br], f, k, i);
  };
  for (let i = 0; i < 230; i++) {
    const rand = i < 150, th = (i % 2 ? 1 : -1) * (rand ? 1.571 - 0.34 * wurf(i, 61) ** 1.8 : 1.3 * wurf(i, 62)), ph = Math.asin(wurf(i, 63) * 0.995) * 0.93 + 0.075, k = kraft(th, ph) * (0.75 + 0.35 * Math.sin(TAU * puls + i));
    zug(th, ph, 0.03, rand ? [Math.min(15, 5 + ph * 60), 1.3 + 2.2 * wurf(i, 64)] : [20, 4.5], goldton(rand ? 0.2 + 0.5 * wurf(i, 65) : 0.2), k * (rand ? 0.34 : 0.075), i);
  }
  for (let i = 0; i < 120; i++) {
    const u = i / 119, links = u < 0.5, th = links ? -1.571 : 1.571, ph = 0.02 + (links ? u * 2 : (1 - u) * 2) * 1.551;
    zug(th, ph, 0.02, [7, 1 + 0.8 * wurf(i, 66)], i % 3 ? F.hell : F.kern, kraft(th, ph) * 0.6 * (0.5 + 0.7 * wurf(i, 67)), i);
  }
}

/** Lilie auf dem Scheitel. */
function scheitel(l: Lichtschicht, k: number): void {
  const [x, y] = haut(0, 1.571);
  for (let i = 0; i < 7; i++) {
    const w = -VIERTEL + (i - 3) * 0.42;
    l.zug([x + Math.cos(w) * 8, y + Math.sin(w) * 8 - 1], w, [8 - Math.abs(i - 3), 1.7], i % 2 ? F.hell : F.kern, 0.75 * k, i, 1);
  }
}

function kuppel(t: Tafel, dreh: number, kraft: Kraft, puls: number): void {
  ornament({ l: t.licht, dreh, kraft, hinten: true });
  schale(t.licht, kraft, puls);
  ornament({ l: t.licht, dreh, kraft, hinten: false });
  scheitel(t.licht, kraft(0, 1.56));
}

/** Staubkörner sinken im Strahl. */
function staub(l: Lichtschicht, s: number, k: number): void {
  for (let i = 0; i < 40; i++) {
    const u = (s * (0.2 + 0.2 * wurf(i, 41)) + wurf(i, 42)) % 1, y = -285 + u * 285;
    l.funke([(wurf(i, 43) - 0.5) * mix(80, 230, u) + Math.sin(s * 1.3 + i) * 6, y], 1.57, 1.5, 0.8 + 0.8 * wurf(i, 44), 0.65 * k * Math.sin(Math.PI * u), i, i % 5 ? F.gold : F.gruenH);
  }
}

const grund: Feld = { links: 3.62, rechts: 3.62, oben: 5.45, unten: 0.75 };

/** Kuppel wächst vom Scheitel zum Boden, die Wachstumskante glüht. Endet als erstes Bild von `stand`. */
function auf(i: number, n: number): Ebenen {
  const u = (i + 1) / n, s = u * 0.9, t = new Tafel({ ...grund, oben: 6.2 }, DICHTE), licht = fenster(s, -0.1, 0.16, 0.5, 0.9);
  const kraft: Kraft = (th, ph) => {
    const lauf = klemme(s / 0.78) * 1.42 - (1 - ph / VIERTEL) - fbm(th * 2.2 + 13, ph * 3, 2, 8) * 0.15;
    return glatt(0, 0.16, lauf) * (1 + 1.6 * Math.exp(-(((lauf - 0.08) / 0.09) ** 2)));
  };
  strahl(t.licht, { oben: 6.1 * UNIT, bo: 34, bu: 120, k: 0.42 * licht, s, bis: klemme(0.45 + s / 0.25) });
  staub(t.licht, s, licht);
  kuppel(t, -SCHRITT * (1 - u) * 0.3, kraft, 0);
  return t.fertig({ hof: 0.65, rad: 6 });
}

function stand(i: number, n: number): Ebenen {
  const t = new Tafel(grund, DICHTE), u = i / n;
  kuppel(t, SCHRITT * u, () => 1, u);
  return t.fertig({ hof: 0.65, rad: 6 });
}

/** Kuppel vergeht vom Boden nach oben, aus der Kante lösen sich Flocken. */
function ab(i: number, n: number): Ebenen {
  const s = (i + 1) / AB.fps, dauer = n / AB.fps, t = new Tafel({ ...grund, oben: 5.6 }, DICHTE), ende = 1 - glatt(dauer - 0.1, dauer + 0.05, s);
  kuppel(t, s * 0.2, (th, ph) => {
    const lauf = (s / 0.62) * 1.35 - ph / VIERTEL - fbm(th * 2.2 + 13, ph * 3, 2, 8) * 0.175;
    return (1 - glatt(0, 0.2, lauf)) * (1 + 1.2 * Math.exp(-(((lauf + 0.02) / 0.09) ** 2)));
  }, 0);
  for (let q = 0; q < 110; q++) {
    const ph = Math.asin(wurf(q, 51)), u = (s - 0.02 - (ph / 1.571) * 0.45) / (0.42 + 0.3 * wurf(q, 53));
    if (u <= 0 || u >= 1) continue;
    const [x, y] = haut((wurf(q, 52) - 0.5) * Math.PI * 1.05, ph);
    t.licht.funke([x + Math.sin(u * 5 + q) * 7, y - 34 * aus(u) * (0.5 + wurf(q, 54))], -1.57 + Math.cos(u * 5 + q) * 0.6, 3, 1 + wurf(q, 55), 0.95 * (1 - u) * Math.min(1, u * 8) * ende, q, q % 4 ? F.gold : F.gruenH);
  }
  return t.fertig({ hof: 0.65, rad: 6 });
}

export const schild: Stueck = { id: 'zauber/goettlicher-schild', masstab: DICHTE, bewegungen: { auf: { ...AUF, male: auf }, stand: { ...STAND, male: stand }, ab: { ...AB, male: ab } } };
