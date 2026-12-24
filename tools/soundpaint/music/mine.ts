// Mine (Tiefe 2): tiefe Laute im Schritt eines müden Bergmanns, darunter Holz und Eisen wie ferne Arbeit. Das Waldmotiv (D – A – H – G – E) liegt
// eine Oktave tiefer, in der Mitte antwortet ein Cello. G-Mixolydisch, 3/4, Tempo 60, 20 Takte.
import { Zufall } from '../dsp/chamber';
import type { Stueck } from '../desk';
import type { WerkTon } from '../instruments/deep';
import type { LautenTon } from '../instruments/lute';
import { streicher } from '../score/phrases';
import { Zeit, begleite, melodie as mel, zupfmelodie } from '../score/timing';

/** Arbeit in der Ferne: der Holzhammer trägt den Schritt, das Eisen antwortet unregelmäßig, selten eine Kette. */
function arbeit(z: Zeit, takte: number): WerkTon[] {
  const r = new Zufall('mine/werk'), s: WerkTon[] = [], j = () => r.gauss() * 0.012;
  for (let t = 0; t < takte; t++) {
    const ruht = t % 8 === 7 || t === takte - 1;
    s.push({ t: z.bei(t) + 0.02 + j(), art: 'balken', v: ruht ? 0.4 : 0.66, pan: -0.25, fern: 0.25, f: 112 });
    if (!ruht) s.push({ t: z.bei(t, 4) + j(), art: 'balken', v: 0.42, pan: -0.15, fern: 0.35, f: 142 });
    if (t % 2 === 1 && !ruht) s.push({ t: z.bei(t, 2) + j(), art: 'eisen', v: 0.4 + 0.1 * r.next(), pan: 0.45, fern: 0.5, f: 588 }, { t: z.bei(t, 3) + j(), art: 'eisen', v: 0.24, pan: 0.45, fern: 0.55, f: 588 });
  }
  for (const [t, p] of [[3, 0.6], [11, -0.6], [18, 0.5]]) s.push({ t: z.bei(t, 3), art: 'kette', v: 0.4, pan: p, fern: 0.5 });
  return s;
}

export function mine(): Stueck {
  const z = new Zeit(20, 0.5, { 4: 0.08, 8: 0.1, 12: 0.07, 16: 0.1, 20: 0.15 }, 0.014), r = new Zufall('mine'), L: LautenTon[] = [];
  // Schritt und Motiv, tief gezupft
  L.push(...begleite(z, 'G bass | GB bass | C bass | G bass', 0, 0.4, r), ...zupfmelodie(z, mel('D3:2 A3:4 | B3:2 G3:4 | E3:5 r:1', 0), 0.46, r, 0.3, 0.6));
  L.push(...begleite(z, 'G bass | GB bass | C bass | G ruhe', 4, 0.42, r), ...zupfmelodie(z, mel('D3:2 A3:4 | B3:3 A3:1 G3:2 | E3:4 F3:2 | D3:6', 4), 0.5, r, 0.3, 0.6));
  // Das Cello singt, die Laute wiegt darunter
  L.push(...begleite(z, 'C gang | GB halb | Dm gang | G halb', 8, 0.36, r));
  L.push(...begleite(z, 'G bass | F bass | C bass | G bass', 12, 0.42, r), ...zupfmelodie(z, mel('D4:3 C4:1 B3:2 | A3:4 F3:2 | G3:2 A3:2 C4:2 | B3:6', 12), 0.5, r, 0.3, 0.6));
  // Müde: vom Motiv bleiben zwei Töne
  L.push(...begleite(z, 'G bass | F ruhe | C bass | G bass', 16, 0.36, r), ...zupfmelodie(z, mel('D3:2 A3:4 | r:6 | r:2 E3:4 | D3:6', 16), 0.42, r, 0.3, 0.8));
  return {
    name: 'mine', laenge: z.laenge, schleife: true, nachklang: 7, lufs: -21, ausgleich: 0.3, einstieg: z.bei(19, 5), hall: { art: 'stube', t60: 1.7, vor: 0.012, hell: 2400 }, spuren: {
      laute: { auftrag: [{ art: 'laute', toene: L, name: 'mine' }], ziel: -23, raum: -9, eq: [['tief', 3400, 0.6, 0]] },
      werk: { auftrag: [{ art: 'werk', toene: arbeit(z, 20), name: 'mine' }], ziel: -33, raum: -5 },
      bass: { auftrag: [streicher(z, 'bass', 'r:12 | G2:6 C2:3 G2:3 | C2:3 B1:3 D2:3 G2:3 | G2:3 F2:3 C2:3 G2:3 | G2:3 F2:3 C2:3 G2:2', [[12, 0.12], [20, 0.36], [30, 0.5], [42, 0.5], [50, 0.3], [59, 0.05]], 1021)], ziel: -30, raum: -9 },
      cello: { auftrag: [streicher(z, 'melodie', 'r:24 | E3:2 G3:1 | D3:3 | F3:2 A3:1 | G3:3', [[24, 0.26], [29, 0.5], [33, 0.58], [36, 0.14]], 1022)], ziel: -26, raum: -5 },
      bratsche: { auftrag: [streicher(z, 'bratsche', 'r:36 | B3:3 | A3:3 | G3:2 E3:1 | D3:4', [[36, 0.1], [41, 0.4], [45, 0.36], [49, 0.04]], 1023)], ziel: -31, raum: -4 },
    },
  };
}
