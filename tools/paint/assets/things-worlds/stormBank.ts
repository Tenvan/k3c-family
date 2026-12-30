// Wolkenbank des Taifuns, Art „wolke“: Sie hängt vom oberen Bildrand, läuft in x ohne Naht um und franst unten in Fetzen aus.
// Farbe und Licht kommen aus der Tafel der Stunde, das Spiel (world/water_weather.rs) schiebt sie nur über den Himmel.
import { glatt, klemme, MASSSTAB, zufall, type Ebenen, type Stueck } from '../../core';
import { kachelfbm } from '../landscape/tile';
import { pm, Tonbild } from '../landscape/toneImage';

const W = 1024, H = 236;
/** Ballen: Mitte, Halbmesser. */
type Ballen = [number, number, number, number];

/** Drei Lagen, unten kleiner und dichter: So hängen Beulen unter der geschlossenen Decke. */
function haufen(): Ballen[] {
  const r = zufall(907), o: Ballen[] = [];
  for (const [n, y, streu, g] of [[13, 34, 26, 62], [19, 92, 34, 44], [24, 136, 42, 27]]) {
    for (let i = 0; i < n; i++) {
      const k = 0.65 + r() * 0.7;
      o.push([((i + r() * 0.8) / n) * W, y + (r() - 0.5) * 2 * streu, g * k * (1.7 + r() * 0.9), g * k]);
    }
  }
  return o;
}

/** Dicke der Wolke je Punkt, x auf dem Ring; verwirbelte Koordinaten zausen den Rand. */
function dicke(alle: Ballen[]): Float32Array {
  const f = new Float32Array(W * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const u = x / W, v = y / H, X = x + (kachelfbm(u * 14, v * 7, 14, 64, 4, 31) - 0.5) * 60, Y = y + (kachelfbm(u * 18, v * 9, 18, 64, 4, 47) - 0.5) * 44;
    let s = 0;
    for (const [bx, by, rx, ry] of alle) {
      const quer = ((((X - bx) % W) + W * 1.5) % W) - W / 2, dx = quer / rx, dy = (Y - by) / ry, e = 1 - dx * dx - dy * dy;
      if (e <= 0) continue;
      const t = e ** 0.8 * ry;
      s = s > t ? s + t * 0.12 : t + s * 0.12;
    }
    f[y * W + x] = s;
  }
  return f;
}

function bank(): Ebenen {
  const f = dicke(haufen()), b = new Tonbild(W, H, true), an = (x: number, y: number) => f[klemme(Math.floor(y), 0, H - 1) * W + ((Math.floor(x) % W) + W) % W];
  b.fuelle((x, y) => {
    // Oben ist die Decke zu, erst darunter zeigt sie Lücken; am unteren Rand der Kachel bleibt nichts stehen
    const s = Math.max(an(x, y), (1 - y / 58) * 26), a = glatt(0, 13, s) * (1 - glatt(H - 34, H - 6, y));
    if (a <= 0) return null;
    const gx = an(x - 1, y) - an(x + 1, y), gy = an(x, y - 1) - an(x, y + 1), n = 1 / Math.sqrt(gx * gx + gy * gy + 1.1);
    const ton = 0.2 - klemme(s / 44) * 0.14 + glatt(60, 190, y) * 0.1 + (kachelfbm((x / W) * 38, y / 14, 38, 64, 3, 8) - 0.5) * 0.24;
    return [klemme(ton), pm(gx * n * 0.8), pm(gy * n * 0.8), a];
  });
  const winkel = (x: number, y: number) => {
    const gx = an(x + 2, y) - an(x - 2, y), gy = an(x, y + 2) - an(x, y - 2);
    return Math.hypot(gx, gy) < 0.4 ? 0 : Math.atan2(gx, -gy);
  };
  b.uebermale({ abstand: 6, l: 16, b: 3.6, winkel, dreh: 0.4, seed: 5, deck: 0.62, ton: 0.22, kr: 0.9, var: 0.38 });
  b.uebermale({ abstand: 5, l: 9, b: 1.7, winkel, dreh: 0.6, seed: 6, deck: 0.5, ton: 0.28, kr: 0.9, var: 0.42 });
  return { farbe: b.ebene(), fx: 0, fy: 0 };
}

/** Halbe Dichte: Die Bank ist breiter als das Bild, keine Beule steht zweimal darin. */
export const taifunbank: Stueck = { id: 'effekte/taifun-bank', ring: true, masstab: MASSSTAB / 2, bewegungen: { ruhe: { frames: 1, fps: 1, male: bank } } };
