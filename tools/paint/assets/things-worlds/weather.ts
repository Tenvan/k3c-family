// Wetter als Kacheln: Regen und Windböen des Taifuns, Sandstreifen des Sandsturms. Jede Kachel läuft in x UND y ohne Naht um; das Spiel legt sie
// über die Zelle und schiebt nur die Quelle. Im Sandsturm liegt `sand-schwaden` zuunterst, darüber `fern`, dann `nah`. `nah` läuft schneller als `fern`; Farbe ist deckend mit Alpha, ohne Normalen.
import { Bild, glatt, hash2, hex, klemme, MASSSTAB, mix3, strich, zufall, type Ebenen, type RGB, type Strichart, type Stueck } from '../../core';
import { kachelfbm } from '../landscape/tile';

/** Neigung des Regens: seitlicher Weg je Fallhöhe, wie `SLANT` in fx/painted_weather.rs. */
export const NEIGUNG = 0.36;

/** Strich auf einer Kachel: malt über die Ränder hinweg auf der Gegenseite weiter. */
export function rundum(m: Bild, x: number, y: number, win: number, l: number, b: number, f: RGB, a: number, seed: number, o: Strichart = {}): void {
  const r = l + b + 2, px = ((x % m.w) + m.w) % m.w, py = ((y % m.h) + m.h) % m.h;
  for (const dx of [0, m.w, -m.w]) for (const dy of [0, m.h, -m.h]) {
    if (px + dx + r < 0 || px + dx - r > m.w || py + dy + r < 0 || py + dy - r > m.h) continue;
    strich(m, px + dx, py + dy, win, l, b, f, a, seed, o);
  }
}

const blatt = (farbe: Bild): Ebenen => ({ farbe, fx: 0, fy: 0 });
const kachel = (id: string, bewegungen: Record<string, () => Ebenen>): Stueck => ({ id: `effekte/${id}`, ring: true, bewegungen: Object.fromEntries(Object.entries(bewegungen).map(([n, male]) => [n, { frames: 1, fps: 1, male }])) });

const REGEN_H = hex('#e6eef6'), REGEN = hex('#a9bccf'), REGEN_D = hex('#7f97b2');

/** Fallende Striche: dünner Schweif, am unteren Ende ein hellerer Tropfen. */
function regen(n: number, lang: [number, number], breit: number, a: number, seed: number): Ebenen {
  const m = new Bild(512, 512), r = zufall(seed), win = Math.atan2(1, NEIGUNG), c = Math.cos(win), s = Math.sin(win);
  for (let i = 0; i < n; i++) {
    const x = r() * 512, y = r() * 512, k = r(), l = lang[0] + (lang[1] - lang[0]) * k * k, b = breit * (0.6 + 0.7 * r()), stark = a * (0.45 + 0.55 * r()), f = mix3(REGEN_D, REGEN, r());
    rundum(m, x, y, win, l, b, f, stark * 0.7, i, { form: 1, var: 0 });
    rundum(m, x + c * l * 0.45, y + s * l * 0.45, win, l * 0.5, b * 1.15, mix3(REGEN, REGEN_H, r()), stark, i + 7, { form: 1, var: 0 });
  }
  return blatt(m);
}

const BOE = hex('#dfe8ee');
/** Windböen: gebündelte, leicht geschwungene Züge, dazwischen ein paar mitgerissene Blätter. */
function boeen(): Ebenen {
  const m = new Bild(512, 512), r = zufall(61);
  for (let i = 0; i < 6; i++) {
    const X = r() * 512, Y = (i + 0.15 + r() * 0.7) * (512 / 6), hoch = 5 + r() * 9, lang = 90 + r() * 130, n = 9 + Math.floor(r() * 7);
    // Eine Böe schwingt als ganzes Band auf und ab; ihre Züge setzen einander fort
    for (let k = 0; k < n; k++) {
      const u = (k + r() * 0.5) / n - 0.5, x = u * lang * 2, rand = 1 - (2 * u) ** 2, w = u * 5 + i;
      rundum(m, X + x, Y + hoch * Math.sin(w) + (r() - 0.5) * 12, Math.atan((hoch * 2.5 * Math.cos(w)) / lang), 26 + r() * 40, 0.8 + r() * 1.3, BOE, (0.14 + r() * 0.3) * (0.3 + 0.7 * rand), i * 20 + k, { kr: -Math.sin(w) * 0.5, trocken: 0.95, var: 0.05 });
    }
  }
  for (let i = 0; i < 16; i++) rundum(m, r() * 512, r() * 512, r() * 6.28, 3.4 + r() * 2.6, 1.6 + r(), mix3(hex('#56682f'), hex('#a8843a'), r()), 0.9, i, { form: 1, kr: (r() - 0.5) * 0.8 });
  return blatt(m);
}

const SAND = hex('#d9b273'), SAND_H = hex('#f3dba6'), SAND_D = hex('#a87c46');

/** Halbe Dichte: Eine Kachel von 512 Punkten deckt 22,6 Units, bei 16:9 fast das ganze Bild; so steht kein Fleck zweimal nebeneinander. */
const HALB = MASSSTAB / 2;
/** Staubschwaden als eigene Lage: langgezogene Bänke mit ausgefransten Rändern, nirgends ganz klar und nirgends dicht. */
function schwaden(): Ebenen {
  const m = new Bild(512, 512);
  for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) {
    const u = x / 512, v = y / 512, zug = (kachelfbm(u * 2, v * 3, 2, 3, 3, 81) - 0.5) * 0.5, n = kachelfbm(u * 3, v * 7 + zug * 7, 3, 7, 5, 74), fein = kachelfbm(u * 5, v * 34 + zug * 34, 5, 34, 3, 75);
    const a = 0.1 + 0.3 * glatt(0.3, 0.72, n * 0.8 + fein * 0.2), i = (y * 512 + x) * 4, f = mix3(SAND_D, SAND_H, klemme(n * 0.9 + (fein - 0.5) * 0.5 - 0.05));
    for (let c = 0; c < 3; c++) m.d[i + c] = f[c] * a;
    m.d[i + 3] = a;
  }
  const r = zufall(76);
  for (let i = 0; i < 260; i++) rundum(m, r() * 512, r() * 512, 0.04 + (r() - 0.5) * 0.1, 20 + r() * 60, 1.5 + r() * 4, mix3(SAND_D, SAND_H, r()), 0.03 + r() * 0.07, i, { trocken: 0.95, var: 0.1, kr: (r() - 0.5) * 0.6 });
  return blatt(m);
}

/** Sandstreifen und Körner, gleichmäßig gestreut: je Feld eines 8 × 8-Netzes gleich viele, damit die Kachel kein Muster zeigt. */
function sand(o: { n: number; lang: [number, number]; breit: number; deck: number; koerner: number; seed: number }): Ebenen {
  const m = new Bild(512, 512), r = zufall(o.seed), feld = (i: number): [number, number] => [((i % 8) + r()) * 64, ((Math.floor(i / 8) % 8) + r()) * 64];
  for (let i = 0; i < o.n; i++) {
    const [x, y] = feld(i), l = o.lang[0] + (o.lang[1] - o.lang[0]) * r() ** 2;
    rundum(m, x, y, 0.05 + (r() - 0.5) * 0.09, l, o.breit * (0.4 + r()), mix3(r() < 0.3 ? SAND_D : SAND, SAND_H, r()), o.deck * (0.25 + 0.55 * r()) * klemme(1.25 - l / 160), i, { kr: (r() - 0.5) * 0.9, trocken: 0.95, var: 0.1 });
  }
  for (let i = 0; i < o.koerner; i++) { const [x, y] = feld(i); rundum(m, x, y, 0.05, 1.4 + r() * 4, 0.6 + r() * 0.7, mix3(SAND, SAND_H, hash2(i, 5)), 0.4 + r() * 0.4, i, { form: 2, var: 0 }); }
  return blatt(m);
}

export const wetter: Stueck[] = [
  kachel('regen-striche', { nah: () => regen(175, [30, 82], 1.4, 0.66, 5), fern: () => regen(390, [14, 36], 0.85, 0.44, 6) }),
  kachel('wind-striche', { idle: boeen }),
  kachel('sand-striche', { nah: () => sand({ n: 256, lang: [16, 90], breit: 1.8, deck: 0.7, koerner: 448, seed: 71 }), fern: () => sand({ n: 448, lang: [10, 46], breit: 1, deck: 0.46, koerner: 320, seed: 72 }) }),
  { ...kachel('sand-schwaden', { idle: schwaden }), masstab: HALB },
];
