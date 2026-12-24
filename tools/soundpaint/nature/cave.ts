// Höhle (Tiefe 1): Tropfen an festen Stellen, ferner Wasserfall, Luftzug aus dem Deckenloch. Nahtlose Schleife im Kreis gerechnet.
import { SR, Zufall, type Mono, type Stereo, band, eins, filter, klemme, kurve, mono, plus, rms, rosa, sek } from '../dsp/field';
import { Buehne, hallantwort } from '../dsp/stage';
import { blase, korn } from './weather';

/** Kalksteinhalle: später erster Rückwurf, langer Nachhall, in den Höhen gedämpft. */
export const kalkhalle = (z: Zufall) => hallantwort(z, { t60: 3.2, einsatz: 0.07, vorlauf: 0.045, hell: 0.5, echos: 12 });

/** Wo es tropft: Seite, Ferne, Größe der Blase (m), Abstand der Tropfen (s), Pegel. */
const STELLEN: [number, number, number, number, number][] = [
  [-0.55, 0.12, 0.0046, 4.7, 0.8], [0.4, 0.3, 0.0034, 6.1, 0.75], [0.85, 0.5, 0.0052, 3.6, 0.7],
  [-0.9, 0.62, 0.0029, 2.9, 0.6], [0.1, 0.75, 0.0061, 7.9, 0.9], [-0.2, 0.85, 0.0038, 2.3, 0.7],
];
/** Tropfenketten: Beginn (s), Zahl, Seite. Wasser sammelt sich und läuft auf einmal ab. */
const KETTEN: [number, number, number][] = [[17, 6, 0.55], [44, 8, -0.4]];

/** Ein Tropfen fällt ins Wasser: leiser Aufschlag, dann die Luftblase, die den Ton gibt; oft folgt eine kleinere. */
function tropfen(z: Zufall, r: number): Mono {
  const x = mono(sek(0.32)), ab = sek(0.004);
  korn(x, ab, z, z.von(1500, 2600), z.von(0.8, 1.8), 0.1, 1.1);
  blase(x, ab + sek(z.von(0.008, 0.016)), r * z.mal(1.05), 0.8, z.von(0.05, 0.13));
  if (z.roh() < 0.45) blase(x, ab + sek(z.von(0.05, 0.1)), r * z.von(0.55, 0.75), 0.25, z.von(0.05, 0.15));
  return filter(x, 'tp', 3800, 0.6);
}

function tropfsteine(bu: Buehne, z: Zufall): void {
  const n = bu.n;
  for (const [pan, fern, r, abstand, g] of STELLEN) {
    // Ganze Zahl von Tropfen je Umlauf, jeder etwas früher oder später: gleichmäßig wie echte Zapfen, nie wie ein Uhrwerk
    const zahl = Math.round(n / SR / abstand), start = z.roh();
    for (let k = 0; k < zahl; k++) {
      if (z.roh() < 0.12) continue;
      const t = ((k + start + z.gauss() * 0.07) / zahl) * n;
      bu.setze(tropfen(z, r), Math.floor((t + n) % n), { pan, fern, g: g * z.mal(1.25), hall: 0.42 + 0.7 * fern });
    }
  }
  for (const [t0, zahl, pan] of KETTEN) {
    let t = t0; const r = z.von(0.003, 0.0045);
    for (let k = 0; k < zahl; k++) { bu.setze(tropfen(z, r * (1 + 0.05 * k)), sek(t), { pan: pan + z.von(-0.08, 0.08), fern: 0.45, g: 0.6 * (1 - 0.07 * k), hall: 0.75 }); t += z.von(0.13, 0.2) + 0.035 * k; }
  }
}

/** Dünnes Rinnsal am Fuß einer Säule: viele kleine Blasen in Schüben. */
function rinnsal(z: Zufall, n: number): Mono {
  const x = mono(n), lauf = kurve(n, z, 0.35, true); let t = 0;
  while (t < n) {
    const i = Math.floor(t); t += z.warte(24 * Math.exp(0.7 * lauf[i]!)) * SR; if (t >= n) break;
    blase(x, Math.floor(t), z.von(0.0012, 0.0032), 0.12 * z.roh() ** 1.5, z.von(0, 0.12));
  }
  return filter(x, 'tp', 3600, 0.6, true);
}

/** Wasserfall weit hinten: je Ohr eigenes Rauschen, aus der Ferne ohne Höhen, schwankt kaum. */
function wasserfall(z: Zufall, kern: Mono): Mono {
  const n = kern.length, eig = rosa(n, z, true), w = kurve(n, z, 0.25, true), w2 = kurve(n, z, 1.6, true), mix = mono(n), f = mono(n);
  for (let i = 0; i < n; i++) { mix[i] = eig[i]! + 0.45 * kern[i]!; f[i] = 950 * Math.exp(0.13 * w[i]!); }
  const y = eins(filter(filter(mix, 'tp', f, 0.55, true, 2), 'hp', 190, 0.7, true));
  for (let i = 0; i < n; i++) y[i]! *= Math.exp(0.09 * w[i]! + 0.05 * w2[i]!);
  return y;
}

/** Luft zieht durch das Loch in der Decke: tiefes Wehen, darin schwach der Ton der Halle, der mit dem Zug steigt. */
function luftzug(z: Zufall, zug: Mono): Mono {
  const n = zug.length, r = rosa(n, z, true), f = mono(n), t = kurve(n, z, 0.2, true);
  for (let i = 0; i < n; i++) f[i] = 168 * Math.exp(0.1 * zug[i]! + 0.06 * t[i]!);
  const hohl = eins(filter(r, 'bp', f, 5, true, 2)), weit = eins(band(r, 60, 260, true));
  for (let i = 0; i < n; i++) { const s = klemme(0.5 + 0.55 * zug[i]!, 0.08, 1.7); hohl[i] = (0.4 * hohl[i]! + 0.75 * weit[i]!) * s; }
  return hohl;
}

export function hoehle(z: Zufall): Stereo {
  const n = sek(61), bu = new Buehne(n, true);
  tropfsteine(bu, z);
  bu.setze(rinnsal(z, n), 0, { pan: -0.6, fern: 0.4, g: 0.5, hall: 0.3 });
  const s = bu.fertig(kalkhalle(z), 1.15), p = Math.max(rms(s.l), rms(s.r)), kern = rosa(n, z, true), zug = kurve(n, z, 0.11, true);
  plus(s.l, wasserfall(z, kern), 0, 0.36 * p); plus(s.r, wasserfall(z, kern), 0, 0.48 * p);
  plus(s.l, luftzug(z, zug), 0, 0.42 * p); plus(s.r, luftzug(z, zug), 0, 0.36 * p);
  return s;
}
