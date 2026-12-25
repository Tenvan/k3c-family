// Zauberer: Feuerball, Eiswall, Gewitter, Meteor. L = der Zauber verlässt die Hand, H = er trifft (Sekunden, siehe `times`).
import { sek, type Stereo, type Zufall } from '../dsp/field';
import { tal, wald } from '../dsp/stage';
import { knarren } from '../nature/weather';
import { brocken, druck, knall, risse } from './impact';
import { bauch, bums, flamme, glas, gleite, hauch, klang, knistern, schwelle, splitter, szene } from './parts';
import { FALL, breit, glaette, grollen, rausch, woge } from './rumble';

/** Ansaugen, Wurf mit flatternder Flamme, dumpfer Einschlag, danach verknistert die Glut. */
export const feuerball = (z: Zufall, L: number, H: number, dauer: number): Stereo => szene(dauer, wald(z), (b) => {
  b.setze(hauch(z, L + 0.02, gleite(260, 850), schwelle(2.2)), 0, { g: 0.4 });
  b.setze(flamme(z, H, (u) => 0.25 + 0.75 * u), 0, { g: 0.22 });
  b.setze(hauch(z, H - L + 0.1, gleite(1000, 420), bauch(0.28)), sek(L), { g: 0.55, pan: 0.1 });
  b.setze(bums(z, 60, 0.5), sek(H), { g: 1, hall: 0.3 });
  b.setze(hauch(z, 0.75, gleite(950, 220), klang(5)), sek(H), { g: 0.95, hall: 0.35 });
  b.setze(flamme(z, dauer - H, klang(3.4)), sek(H), { g: 0.7 });
  b.setze(knistern(z, dauer - H - 0.05, (u) => 70 * Math.exp(-3 * u)), sek(H + 0.04), { g: 0.42, pan: 0.15 });
});

/** So lange (s) vor dem Einschlag holt der Meteor Luft: Die Stille davor macht den Schlag groß. */
const LUFT = 0.09;

/** Rauscht heran, holt Luft, schlägt mit Druck und Knall ein; dann bricht der Fels, Trümmer prasseln, der Boden grollt nach. */
export const meteor = (z: Zufall, L: number, H: number, dauer: number): Stereo => szene(dauer, tal(z), (b) => {
  const flug = H - L - LUFT, danach = dauer - H;
  b.setze(hauch(z, L + 0.05, gleite(220, 600), schwelle(2)), 0, { g: 0.4 });
  b.setze(hauch(z, flug + 0.2, gleite(1300, 240), schwelle(2.2, 0.08, 0.03), { flattern: 0.3 }), sek(L - 0.2), { g: 2.2, pan: -0.2, hall: 0.05 });
  b.setze(flamme(z, flug, schwelle(2.2, 0.08, 0.03)), sek(L), { g: 1.05, pan: -0.1, hall: 0.05 });
  // Einschlag: Subbass, Körper und Obertöne setzen im selben Augenblick ein und stehen kurz
  b.setze(druck(z, 120, 38, 1.35, { fall: 0.1, satt: 3.2, halt: 0.18 }), sek(H), { g: 2.8, hall: 0.12 });
  b.setze(druck(z, 210, 78, 0.4, { fall: 0.035, satt: 3, halt: 0.15 }), sek(H), { g: 2.9, hall: 0.2 });
  b.setze(druck(z, 420, 175, 0.2, { fall: 0.03, satt: 1.6, halt: 0.04 }), sek(H), { g: 1.7, hall: 0.3 });
  b.setze(knall(z, 8000, 480, 0.055, 0.0003), sek(H), { g: 5.5, hall: 0.4 });
  // Der Fels bricht erst, wenn der Druck gestanden hat
  b.setze(risse(z, 0.75, (u) => 210 * (1 - u) ** 1.5 + 12, (u) => Math.min(1, 0.25 + u / 0.2) * Math.exp(-3.2 * u), { ms: [2, 14], tp: gleite(3200, 800), hp: 140, dicht: 0.7 }), sek(H + 0.1), { g: 0.55, hall: 0.35 });
  for (let k = 0; k < 9; k++) { const u = (k + z.roh()) / 9; b.setze(brocken(z, z.von(85, 210)), sek(H + 0.2 + 0.45 * u ** 1.2), { g: z.von(0.5, 0.95) * (0.6 + 0.4 * u), pan: z.von(-0.7, 0.7), hall: 0.35 }); }
  // Trümmer prasseln nach
  for (let k = 0; k < 34; k++) { const u = z.roh() ** 1.2; b.setze(brocken(z, z.von(160, 620)), sek(H + 0.42 + (danach - 0.67) * u), { g: z.von(0.14, 0.45) * (1 - 0.6 * u), pan: z.von(-0.9, 0.9), hall: 0.3 }); }
  b.setze(risse(z, danach - 0.35, (u) => 130 * (1 - u) ** 2 + 6, (u) => Math.min(1, u / 0.08) * Math.exp(-2.6 * u), { ms: [1, 6], tp: gleite(3000, 1100), hp: 260 }), sek(H + 0.3), { g: 0.4, pan: 0.15, hall: 0.3 });
  b.setze(grollen(z, danach, woge(0.34, 0.2, 0.5, FALL.stetig), (t) => 120 + 330 * Math.exp(-t / 0.4)), sek(H), { g: 1, hall: 0.35 });
  b.setze(knistern(z, danach - 0.2, (u) => 40 * Math.exp(-2 * u)), sek(H + 0.18), { g: 0.14 });
});

/** Kalter Atem, Frost schießt knackend hoch, schließt sich mit einem Schlag und klingt gläsern nach. */
export const eiswall = (z: Zufall, L: number, H: number, dauer: number): Stereo => szene(dauer, wald(z), (b) => {
  b.setze(hauch(z, H, gleite(700, 1500), schwelle(1.6)), 0, { g: 0.2 });
  for (let k = 0; k < 13; k++) { const u = (k + z.roh()) / 13; b.setze(splitter(z, z.von(1100, 2600)), sek(L + (H - L) * Math.sqrt(u)), { g: 0.12 + 0.22 * u, pan: z.von(-0.6, 0.6) }); }
  b.setze(bums(z, 98, 0.24, 0.8), sek(H), { g: 0.85, hall: 0.3 });
  for (const [f, g] of [[620, 0.5], [980, 0.5], [1480, 0.4], [2150, 0.28]]) b.setze(splitter(z, f), sek(H + z.von(0, 0.008)), { g, pan: z.von(-0.4, 0.4), hall: 0.35 });
  for (const [f, g] of [[1174.7, 0.13], [1760, 0.1], [2489, 0.05]]) b.setze(glas(z, f, 1.1, 0.02), sek(H + 0.02), { g, pan: z.von(-0.5, 0.5), hall: 0.4 });
  b.setze(knarren(z, 0.5, { von: 45, bis: 110, tief: 1.5 }), sek(H + 0.12), { g: 0.16, pan: -0.2, hall: 0.3 });
  for (let k = 0; k < 15; k++) b.setze(splitter(z, z.von(900, 2900)), sek(H + 0.08 + 1.05 * z.roh() ** 1.6), { g: 0.3 * z.roh() ** 1.7 + 0.03, pan: z.von(-0.8, 0.8), hall: 0.3 });
});

/** Stärke des Donners über die Zeit: eine Woge nach dem Knall, dann je sichtbarem Folgeblitz eine schwächere (`next_bolt` in fx/spells.rs). */
function donnerwogen(z: Zufall, danach: number): (t: number) => number {
  const w = [{ g: 0.85, q: woge(0.5, 0.3, 0.3, FALL.rund) }];
  for (let k = 0; 1.15 + 0.8 * k < danach - 0.3; k++) w.push({ g: [0.6, 0.45, 0.34, 0.25, 0.18][k] ?? 0.15, q: woge(1.36 + 0.8 * k + z.von(-0.05, 0.05), z.von(0.3, 0.38), z.von(0.24, 0.32), FALL.rund) });
  return (t) => (0.2 * Math.exp(-t / 3) + w.reduce((s, x) => s + x.g * x.q(t), 0)) * Math.min(1, t / 0.25);
}

/** Ein einziger naher Einschlag: Die Luft reißt, eine Wand aus Rauschen bricht los und geht ohne Lücke in langes, dunkles Rollen über. */
export const gewitter = (z: Zufall, _L: number, H: number, dauer: number): Stereo => glaette(szene(dauer, tal(z), (b) => {
  const danach = dauer - H, RISS = 0.055;
  b.setze(hauch(z, H, gleite(200, 420), schwelle(1.4), { flattern: 0.25 }), 0, { g: 0.35 });
  // Die Luft reißt: durchgehendes helles Rauschen, das in den Knall hineinwächst und mit ihm vergeht
  b.setze(rausch(z, RISS + 0.3, (t) => 7500 * Math.exp(-Math.max(0, t - RISS) / 0.12) + 900, (t) => (t < RISS ? 0.3 * (t / RISS) ** 1.5 : Math.exp(-(t - RISS) / 0.05)), { hp: 1300, fein: 420, tief: 0.55, hell: true }), sek(H - RISS), { g: 1.3, hall: 0.3 });
  // Der Knall fällt erst schnell, dann langsam
  for (const pan of [-0.6, 0.6]) b.setze(rausch(z, 1.3, (t) => 220 + 6500 * Math.exp(-t / 0.05) + 900 * Math.exp(-t / 0.22), (t) => Math.min(1, t / 0.003) * (0.8 * Math.exp(-t / 0.07) + 0.14 * Math.exp(-t / 0.25)), { hp: 90, fein: 160, tief: 0.3 }), sek(H), { g: 5, pan, hall: 0.5 });
  // Druck darunter, träger: Er schiebt, statt zu klopfen
  b.setze(druck(z, 105, 44, 0.8, { fall: 0.12, satt: 2, halt: 0.12, an: 0.014, wank: 0.08 }), sek(H), { g: 1.5, hall: 0.3 });
  b.setze(rausch(z, 1, (t) => 130 + 170 * Math.exp(-t / 0.2), (t) => Math.min(1, t / 0.02) * Math.exp(-t / 0.28), { hp: 38, eben: true }), sek(H), { g: 2.6, hall: 0.3 });
  b.setze(rausch(z, 0.8, () => 330, (t) => Math.min(1, t / 0.012) * Math.exp(-t / 0.16), { hp: 120, eben: true }), sek(H), { g: 1.9, hall: 0.35 });
  // Rollen: Die Folgeblitze lassen es nur aufwallen
  const h = donnerwogen(z, danach);
  b.setze(rausch(z, danach, () => 105, h, { hp: 34, fein: 3, tief: 0.1, eben: true }), sek(H), { g: 1.7, hall: 0.12 });
  breit(b, z, sek(H), danach, (t) => 150 + 1350 * Math.exp(-t / 0.3), h, { hp: 90, g: 1.7, hall: 0.35 });
}), H + 0.03, 0.07, 0.06);
