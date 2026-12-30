// Weiße Klippen: hohe Kreidewände über dem Meer, oben grüne Hügel; vorn die nächste Klippe mit Leuchtturm, Felstor und Nadeln.
import { fbm, glatt, hash2, klemme, mix, ringfbm, zufall, type Ebenen, type Stueck } from '../../core';
import { fernbaum } from '../landscape/farTrees';
import { pm, Tonbild } from '../landscape/toneImage';
import { leuchtturm } from '../landscape-britannien/farBuildings';
import { segelboot } from '../landscape-sengoku/farBuildings';
import { fertig, GEH, S, stuecke, WEIT, zeile } from '../shared/region/panorama';
import { fern as dunstig } from '../shared/region/trees';
import { wasser } from '../shared/region/water';

const gegend = stuecke('gegend-britannien'), B = WEIT * S;

/** Landzunge in Punkten des Vorbilds: Mitte, halbe Breite, Höhe, Fuß, Dunst, Seite des Absturzes (1 rechts), Seed. */
interface Klippe { x: number; b: number; h: number; fuss: number; dunst: number; seite: 1 | -1; seed: number }

/** Oberkante in Bildzeilen: eine Seite fällt senkrecht ab, die andere senkt sich in Stufen ins Meer. */
function kante(q: Klippe, x: number): number {
  const u = ((x / S - q.x) / q.b) * q.seite, zack = (ringfbm(x, 2, B, 14, 1, 3, q.seed + 1) - 0.5) * 0.05, bruch = 1 - 34 / q.b;
  const flanke = (0.42 * glatt(1, 0.985, u + zack) + 0.33 * glatt(bruch + 0.03, bruch, u + zack * 2) + 0.25 * glatt(2 * bruch - 0.98, 2 * bruch - 1.03, u + zack * 2)) * glatt(-1.02, -0.3, u + zack * 3) ** 0.8, kuppen = 0.82 + 0.13 * Math.sin(u * 5.2 + q.seed) + (ringfbm(x, 5, B, 60, 1, 3, q.seed) - 0.5) * 0.3;
  return zeile(q.fuss) - q.h * S * flanke * kuppen;
}

/** Kreide: breite Pfeiler mit Schattenseite, feine Rinnen, Bänder aus Feuerstein und Schutt am Fuß. */
function kreide(x: number, tief: number, rest: number, seed: number): [number, number] {
  const pfeiler = (z: number) => ringfbm(z, tief * 0.35, B, 22, 80, 2, seed + 20) * 0.75 + ringfbm(z, tief, B, 6, 30, 3, seed + 21) * 0.45, da = pfeiler(x + tief * 0.1), licht = klemme((pfeiler(x + 2.5 + tief * 0.1) - da) * 10, -1, 1);
  const lage = tief + ringfbm(x, 3, B, 60, 1, 2, seed + 8) * 14, band = Math.abs((lage % 13) - 6) < 0.6 && hash2(Math.floor(x / 5), Math.floor(lage / 13), seed) > 0.35 ? 0.14 : 0;
  const schutt = glatt(0.5, 0.6, ringfbm(x, 5, B, 34, 1, 2, seed + 30)) * glatt(20, 6, rest);
  return [0.6 + (da - 0.6) * 1.15 + licht * 0.2 - band - schutt * 0.26, licht];
}

/** Abgestürzte Brocken vor dem Abbruch, nach außen kleiner; sie nehmen der Kante die Senkrechte. */
function geroell(b: Tonbild, q: Klippe, r: () => number): void {
  for (let i = 0; i < 46; i++) {
    const t = r() ** 1.6, w = (3 + r() * 9) * (1 - 0.6 * t) * (q.h / 200) * S * 2, x = (q.x + q.seite * q.b * (0.97 + t * 0.2)) * S, y = zeile(q.fuss) - (1 - t) ** 3 * r() * q.h * S * 0.2, ton = 0.34 + r() * 0.26;
    for (let k = -w; k <= w; k++) for (let j = -w * 0.8; j <= w * 0.5; j++) {
      const rand = 1 - Math.max(Math.abs(k + j * 0.3) / w, Math.abs(j) / (w * 0.8)) + (fbm(k / 4 + i * 9, j / 4, 2, q.seed) - 0.5) * 0.7;
      if (rand > 0 && y + j < zeile(q.fuss) + 2) b.punkt(x + k, y + j, [klemme(ton - (j / w) * 0.26 + (k / w) * q.seite * 0.1), pm((k / w) * 0.7), q.dunst + 0.02], klemme(rand * 5));
    }
  }
}

function klippe(b: Tonbild, q: Klippe): void {
  const fuss = Math.round(zeile(q.fuss)), r = zufall(q.seed);
  for (let x = Math.floor((q.x - q.b * 1.04) * S); x <= (q.x + q.b * 1.04) * S; x++) {
    const oben = kante(q, x), wiese = q.h * S * (0.1 + 0.16 * ringfbm(x, 2, B, 40, 1, 3, q.seed + 3)) * klemme((fuss - oben) / (q.h * S));
    for (let y = Math.floor(oben); y <= fuss; y++) {
      const tief = y - oben, gras = glatt(wiese + 1, wiese - 1, tief + (ringfbm(x, y, B, 5, 3, 2, 9) - 0.5) * 7), [ton, licht] = kreide(x, tief, fuss - y, q.seed);
      const halm = 0.1 + (ringfbm(x, tief * 2, B, 14, 6, 3, 12) - 0.5) * 0.34 + Math.exp(-tief / 1.4) * 0.16, wand = ton - glatt(5, 0, tief - wiese) * 0.3;
      b.punkt(x, y, [klemme(mix(wand, halm, gras)), pm(licht * (1 - gras * 0.7)), klemme(q.dunst + 0.16 * glatt(12, 0, fuss - y))], klemme(tief + 0.6));
    }
  }
  geroell(b, q, r);
  // Brandung und das helle Spiegelbild der Wand
  for (let i = 0; i < q.b * 0.8; i++) {
    const u = r() * 2 - 1, tief = r() ** 1.4, y = fuss + 1 + tief * q.h * S * 0.34, weiss = i % 3 === 0;
    b.strich((q.x + u * q.b * 0.98) * S, weiss ? fuss + r() * 4 : y, 0, 4 + r() * 13, 0.7 + r() * 0.7, [weiss ? 1 : 0.8, 0.5, q.dunst], weiss ? 0.75 : 0.42 * (1 - tief), i, { form: 1 });
  }
}

/** Felsnadel aus Kreide: Mitte, halbe Breite und Höhe in Punkten. */
function nadel(b: Tonbild, x: number, w: number, h: number, fuss: number, seed: number, tor = 0): void {
  for (let y = 0; y < h * S; y++) for (let k = -w * S * 1.2; k <= w * S * 1.2; k++) {
    const t = y / (h * S), halb = w * S * (0.62 + 0.38 * t + (fbm(y / 9, k > 0 ? 3 : 7, 2, seed) - 0.5) * 0.5) * glatt(-0.02, 0.05, t + (fbm(k / 5, 2, 2, seed) - 0.5) * 0.06);
    const loch = tor * S - Math.hypot(k + w * S * 0.1, Math.max(0, (1 - t) * h * S > tor * S * 1.7 ? (1 - t) * h * S - tor * S * 1.7 : 0));
    if (Math.abs(k) > halb || (tor && loch > 0)) continue;
    const [ton, licht] = kreide(x * S + k, y, h * S - y, seed);
    b.punkt(x * S + k, zeile(fuss) - h * S + y, [klemme(t < 0.05 ? 0.12 : ton + (k / halb) * 0.1), pm(licht * 0.6 + (k / halb) * 0.5), 0.06]);
  }
  const r = zufall(seed);
  for (let i = 0; i < w * 0.8; i++) b.strich((x + (r() - 0.5) * w * 3) * S, zeile(fuss) + r() * 4, 0, 4 + r() * 8, 0.8, [1, 0.5, 0.06], 0.65, i, { form: 1 });
}

const FERN: Klippe[] = [
  { x: 2560, b: 360, h: 120, fuss: 560, dunst: 0.42, seite: -1, seed: 8411 }, { x: 1180, b: 400, h: 130, fuss: 560, dunst: 0.4, seite: 1, seed: 8412 },
  { x: 420, b: 520, h: 214, fuss: 574, dunst: 0.18, seite: 1, seed: 8413 }, { x: 1980, b: 480, h: 236, fuss: 578, dunst: 0.14, seite: -1, seed: 8414 },
];

function kueste(): Ebenen {
  const b = new Tonbild(B, zeile(GEH + 14), true), r = zufall(8401);
  wasser(b, 552, 8402, 1.5, (y) => 0.5 - 0.3 * glatt(552, 640, y));
  FERN.forEach((q) => klippe(b, q));
  for (const x of [1080, 1290, 1400, 2700]) segelboot(b, x * S, zeile(580 + 12 * r()), 9 + 5 * r(), dunstig(0.2, 1));
  return fertig(b);
}

const NAH: Klippe[] = [{ x: 2230, b: 420, h: 250, fuss: 622, dunst: 0.04, seite: -1, seed: 8421 }, { x: 640, b: 330, h: 120, fuss: 622, dunst: 0.05, seite: 1, seed: 8422 }];

function bucht(): Ebenen {
  const b = new Tonbild(B, zeile(GEH + 14), true), r = zufall(8403), f = dunstig(0.05, 1);
  leuchtturm(b, 2060 * S, kante(NAH[0], 2060 * S) + 4, 1.7, f);
  NAH.forEach((q) => klippe(b, q));
  for (let i = 0; i < 26; i++) { const q = NAH[i % 3 ? 0 : 1], x = q.x + q.b * q.seite * (r() * 1.1 - 0.75); fernbaum(b, x * S, kante(q, x * S) + 4 + r() * 6, 15 + 12 * r(), dunstig(0.06, 0.8), 8430 + i); }
  nadel(b, 1690, 30, 118, 620, 8441);
  nadel(b, 1600, 74, 96, 620, 8442, 26);
  return fertig(b);
}

export const klippen: Stueck[] = [gegend('klippen-fern', kueste), gegend('klippen-nah', bucht)];
