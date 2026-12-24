// Die drei Ebenen unter der Höhle als nahtlose Schleifen, im Kreis gerechnet: Mine (Tiefe 2), Eisenstollen (3), Kristallhöhle (4).
// Nichts davon klingt wie ein Signal oder ein Gegner: Die Warnung vor einem Angriff muss unverwechselbar bleiben.
import { SR, Zufall, type Mono, type Stereo, eins, filter, klemme, kurve, mono, plus, rms, rosa, sek } from '../dsp/field';
import { Buehne, hallantwort } from '../dsp/stage';
import { amboss, balken, eisen, kette, kristall } from '../instruments/deep';
import { hauch, knistern, platte, splitter } from '../spells/parts';
import { blase, knarren, korn } from './weather';

/** Je Ohr eigenes Rauschen mit gemeinsamem Kern, geformt von `form`, mit den Pegeln `gl` und `gr` dazu. */
function grund(s: Stereo, z: Zufall, gl: number, gr: number, form: (x: Mono) => Mono): void {
  const n = s.l.length, kern = rosa(n, z, true);
  for (const [ohr, g] of [[s.l, gl], [s.r, gr]] as const) {
    const eig = rosa(n, z, true);
    for (let i = 0; i < n; i++) eig[i] += 0.5 * kern[i];
    plus(ohr, eins(form(eig)), 0, g);
  }
}
/** Rauschen unter `f` Hz (Kurve um den Faktor `hub`), dessen Stärke mit `zug` schwankt. */
function wehen(zug: Mono, f: number, hub: number, stark: number): (x: Mono) => Mono {
  const lage = zug.map((v) => f * Math.exp(hub * v));
  return (x) => filter(filter(x, 'tp', lage, 0.6, true, 2), 'hp', 55, 0.7, true).map((v, i) => v * Math.exp(stark * klemme(zug[i], -2.5, 2)));
}
/** Verteilt `zahl` Ereignisse unregelmäßig über den Kreis. */
function verteilt(z: Zufall, n: number, zahl: number, bau: (ab: number, k: number) => void): void {
  const start = z.roh();
  for (let k = 0; k < zahl; k++) bau(Math.floor((((k + start + z.von(-0.3, 0.3)) / zahl) * n + n) % n), k);
}
/** Dumpfes Glucksen eines Flusses unter Brettern oder zwischen Steinen. */
function gluckser(z: Zufall, n: number, rate: number, gross: number, hoch: number): Mono {
  const x = mono(n), lauf = kurve(n, z, 0.4, true); let t = 0;
  while (t < n) {
    const i = Math.floor(t); t += z.warte(rate * Math.exp(0.7 * lauf[i])) * SR; if (t >= n) break;
    blase(x, Math.floor(t), gross * z.von(0.5, 1.5), 0.3 * z.roh() ** 1.4, z.von(0.02, 0.16));
  }
  return filter(x, 'tp', hoch, 0.6, true);
}

/** Staub und Steinchen rieseln einen Balken hinab. */
function geriesel(z: Zufall, dauer: number): Mono {
  const x = mono(sek(dauer + 0.1)); let t = 0;
  while (t < dauer) { const u = t / dauer; korn(x, sek(t), z, z.von(900, 2300), z.von(0.6, 2.2), 0.5 * z.roh() ** 2 * Math.sin(Math.PI * u ** 0.5) + 0.02, 1.2); t += z.warte(70 * Math.sin(Math.PI * u ** 0.6) + 6); }
  return filter(x, 'tp', 3000, 0.6);
}

/** Mine: dumpfer Schachtwind, Balken knarren unter der Last, das Förderrad ächzt bei jeder Umdrehung, Ketten, Staub, weit hinten eine Spitzhacke. */
export function mine(z: Zufall): Stereo {
  const n = sek(58), bu = new Buehne(n, true), rad = 9;
  for (let k = 0; k < rad; k++) { // Förderrad: gleiche Stelle, gleiche Dauer, nie ganz gleich
    const ab = Math.floor(((k + 0.4 + 0.03 * z.gauss()) / rad) * n + n) % n;
    bu.setze(knarren(z, z.von(1.3, 1.7), { von: 11, bis: 26, tief: 0.62 }), ab, { pan: 0.55, fern: 0.6, g: 0.5 * z.mal(1.15), hall: 0.4 });
    bu.setze(balken(z, 96), ab + sek(2.1), { pan: 0.5, fern: 0.65, g: 0.2, hall: 0.4 });
  }
  verteilt(z, n, 5, (ab) => bu.setze(knarren(z, z.von(0.7, 1.6), { von: 18, bis: 46, tief: z.von(0.45, 0.7) }), ab, { pan: z.von(-0.9, 0.2), fern: z.von(0.1, 0.4), g: 0.42, hall: 0.3 }));
  verteilt(z, n, 4, (ab) => bu.setze(kette(z, z.ganz(4, 10), 0.11), ab, { pan: z.von(-0.4, 0.8), fern: z.von(0.35, 0.6), g: 0.26, hall: 0.4 }));
  verteilt(z, n, 6, (ab) => bu.setze(geriesel(z, z.von(0.8, 2.4)), ab, { pan: z.von(-0.9, 0.9), fern: z.von(0, 0.3), g: 0.42, hall: 0.2 }));
  verteilt(z, n, 3, (ab) => { let t = ab; for (let k = z.ganz(3, 5); k > 0; k--) { bu.setze(eisen(z, 720), t % n, { pan: -0.7, fern: 0.8, g: 0.3 * z.mal(1.2), hall: 0.7 }); t += sek(z.von(1.05, 1.25)); } });
  bu.setze(gluckser(z, n, 5, 0.0075, 1000), 0, { pan: 0.1, fern: 0.2, g: 0.5, hall: 0.2 });
  const s = bu.fertig(hallantwort(z, { t60: 1.1, einsatz: 0.02, vorlauf: 0.01, hell: 0.35, echos: 8 })), p = Math.max(rms(s.l), rms(s.r)), zug = kurve(n, z, 0.13, true);
  grund(s, z, 0.62 * p, 0.55 * p, wehen(zug, 300, 0.22, 0.34));
  return s;
}

/** Eisenstollen: fernes Grollen der Lavafälle, zähe Blasen, Glut knistert, warmes Eisen dehnt sich, Dampf entweicht. */
export function eisenstollen(z: Zufall): Stereo {
  const n = sek(57), bu = new Buehne(n, true);
  for (const [pan, fern, rate] of [[-0.35, 0.55, 1.5], [0.5, 0.65, 1.2]]) { // zähe Lava: große, langsame Blasen
    const x = mono(n); let t = z.warte(rate) * SR;
    while (t < n) { blase(x, Math.floor(t), z.von(0.011, 0.026), 0.6 * z.von(0.3, 1), z.von(0.03, 0.12)); t += z.warte(rate) * SR; }
    bu.setze(filter(x, 'tp', 700, 0.6, true), 0, { pan, fern, g: 1, hall: 0.5 });
  }
  verteilt(z, n, 7, (ab) => bu.setze(platte(z, z.von(82, 128), z.von(1.4, 2.4), 0.05), ab, { pan: z.von(-0.9, 0.9), fern: z.von(0.6, 0.85), g: z.von(0.35, 0.7), hall: 0.8 }));
  verteilt(z, n, 3, (ab) => bu.setze(amboss(z, 210, 1.6), ab, { pan: z.von(-0.6, 0.6), fern: 0.9, g: 0.22, hall: 1 }));
  verteilt(z, n, 3, (ab) => bu.setze(kette(z, z.ganz(8, 14), 0.13), ab, { pan: z.von(-0.8, 0.8), fern: 0.7, g: 0.3, hall: 0.8 }));
  verteilt(z, n, 4, (ab) => bu.setze(hauch(z, z.von(2, 3.4), (u) => 1500 - 500 * u, (u) => Math.sin(Math.PI * u ** 0.55) ** 1.5, { q: 0.6 }), ab, { pan: z.von(-0.9, 0.9), fern: 0.4, g: 0.19, hall: 0.5 }));
  verteilt(z, n, 9, (ab) => bu.setze(knistern(z, z.von(3, 7), (u) => 9 * Math.sin(Math.PI * u)), ab, { pan: z.von(0.2, 0.7), fern: 0.15, g: 0.42, hall: 0.25 }));
  const s = bu.fertig(hallantwort(z, { t60: 4.2, einsatz: 0.09, vorlauf: 0.06, hell: 0.4, echos: 12 })), p = Math.max(rms(s.l), rms(s.r)), zug = kurve(n, z, 0.15, true), wall = kurve(n, z, 1.3, true);
  grund(s, z, 0.85 * p, 0.95 * p, wehen(zug.map((v, i) => 0.8 * v + 0.35 * wall[i]), 210, 0.2, 0.22));
  return s;
}

/** Töne des Kristallherzens: Obertöne über D, als sehr schmal gefilterte Luft; sie schweben, statt zu stehen. */
const OBERTOENE: [number, number, number][] = [[146.8, 0.5, 0], [293.7, 1, -0.4], [440, 0.8, 0.5], [587.3, 0.7, -0.7], [740, 0.42, 0.2], [880, 0.4, 0.75], [1174.7, 0.22, -0.2]];

/** Kristallhöhle: fast Stille. Das Herz atmet viermal je Umlauf, Obertöne kommen und gehen, Eis knackt und ein Prisma antwortet auf der anderen Seite. */
export function kristallhoehle(z: Zufall): Stereo {
  const n = sek(61), bu = new Buehne(n, true), ton = [293.7, 440, 493.9, 587.3, 659.3, 830.6, 880];
  const atem = mono(n); for (let i = 0; i < n; i++) atem[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * 4 * i) / n);
  for (const [f, g, pan] of OBERTOENE) {
    const w = kurve(n, z, 0.17, true), x = eins(filter(rosa(n, z, true), 'bp', f, 42, true, 2));
    for (let i = 0; i < n; i++) x[i] *= 0.055 * g * Math.exp(0.32 * klemme(w[i], -2.5, 1.6)) * (0.42 + 0.58 * atem[i]);
    bu.setze(x, 0, { pan, fern: 0.25, hall: 0.6 });
  }
  verteilt(z, n, 7, (ab) => { // Knacken, danach die Antwort: tiefer, weicher, gegenüber
    const pan = z.von(0.3, 0.9) * (z.roh() < 0.5 ? -1 : 1), g = z.von(0.14, 0.3);
    for (let k = z.ganz(1, 3), t = ab; k > 0; k--) { bu.setze(splitter(z, z.von(1300, 2300)), t % n, { pan, fern: 0.35, g: g * z.von(0.5, 1), hall: 0.8 }); t += sek(z.von(0.05, 0.22)); }
    if (z.roh() < 0.7) bu.setze(kristall(z, z.wahl(ton), 5), (ab + sek(z.von(0.5, 1.3))) % n, { pan: -pan, fern: 0.55, g: 0.17, hall: 1 });
  });
  verteilt(z, n, 6, (ab) => bu.setze(kristall(z, z.wahl(ton), 6), ab, { pan: z.von(-0.9, 0.9), fern: z.von(0.4, 0.7), g: z.von(0.09, 0.17), hall: 1 }));
  bu.setze(gluckser(z, n, 0.5, 0.0045, 2200), 0, { pan: -0.2, fern: 0.3, g: 0.32, hall: 0.9 });
  const s = bu.fertig(hallantwort(z, { t60: 5, einsatz: 0.05, vorlauf: 0.035, hell: 0.7, echos: 10 })), p = Math.max(rms(s.l), rms(s.r)), zug = atem.map((v) => 2.4 * v - 1.2);
  grund(s, z, 0.42 * p, 0.42 * p, wehen(zug, 240, 0.2, 0.25));
  return s;
}
