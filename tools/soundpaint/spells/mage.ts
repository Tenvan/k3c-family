// Zauberer: Feuerball, Eiswall, Gewitter, Meteor. L = der Zauber verlässt die Hand, H = er trifft (Sekunden, siehe `times`).
import { band, mal, sek, weiss, type Stereo, type Zufall } from '../dsp/field';
import { tal, wald } from '../dsp/stage';
import { knarren } from '../nature/weather';
import { bauch, bums, donner, flamme, glas, gleite, hauch, klang, knistern, schlage, schwelle, splitter, szene } from './parts';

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

/** Der Brocken grollt heran und wird dabei tiefer und lauter; der Einschlag wirft Steine und Glut auf. */
export const meteor = (z: Zufall, L: number, H: number, dauer: number): Stereo => szene(dauer, tal(z), (b) => {
  const flug = H - L, danach = dauer - H;
  b.setze(hauch(z, L + 0.05, gleite(220, 600), schwelle(2)), 0, { g: 0.3 });
  b.setze(hauch(z, flug, gleite(900, 260), schwelle(2, 0.16, 0.04), { flattern: 0.3 }), sek(L), { g: 0.72, pan: -0.15 });
  b.setze(flamme(z, flug, schwelle(1.6, 0.2, 0.04)), sek(L), { g: 0.55 });
  b.setze(bums(z, 46, 1.1, 0.7), sek(H), { g: 1.25, hall: 0.4 });
  b.setze(bums(z, 78, 0.5), sek(H), { g: 0.7, hall: 0.4 });
  b.setze(schlage(z, 1.6, [{ f: 175, t60: 0.2, a: 1 }, { f: 290, t60: 0.15, a: 0.9 }, { f: 470, t60: 0.11, a: 0.8 }, { f: 760, t60: 0.07, a: 0.6 }]), sek(H), { g: 0.8, hall: 0.4 }); // der Fels selbst
  b.setze(hauch(z, 1.2, gleite(1100, 160), klang(4.5)), sek(H), { g: 1.05, hall: 0.4 });
  b.setze(donner(z, danach, 0.1), sek(H + 0.03), { g: 0.75 });
  for (let k = 0; k < 16; k++) { // Steine fallen zurück
    const f = z.von(260, 760), t = H + 0.2 + 1.1 * z.roh() ** 1.3;
    b.setze(schlage(z, z.von(0.8, 2), [{ f, t60: 0.05, a: 1 }, { f: f * 2.2, t60: 0.03, a: 0.6 }, { f: f * 3.7, t60: 0.02, a: 0.4 }]), sek(t), { g: z.von(0.06, 0.22) * (1.6 - 0.5 * t), pan: z.von(-0.8, 0.8), hall: 0.25 });
  }
  b.setze(knistern(z, danach - 0.1, (u) => 60 * Math.exp(-2 * u)), sek(H + 0.08), { g: 0.35 });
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

/** Wind zieht auf, dann Donner im Takt der sichtbaren Blitze: der erste nah, die folgenden ferner. */
export const gewitter = (z: Zufall, _L: number, H: number, dauer: number): Stereo => szene(dauer, tal(z), (b) => {
  b.setze(hauch(z, H + 0.05, gleite(240, 620), schwelle(1.2), { flattern: 0.25 }), 0, { g: 0.24 });
  // Abstände wie `next_bolt` in fx/spells.rs: 0,35 s, danach je 0,8 s
  for (const [t, g, nahe, pan] of [[0, 1.15, 1, 0], [0.35, 0.45, 0.5, -0.35], [1.15, 0.85, 0.65, 0.4], [1.95, 0.55, 0.45, -0.2]]) b.setze(donner(z, Math.min(2.2, dauer - H - t), nahe), sek(H + t), { g, pan, hall: 0.3, fern: 0.35 * (1 - nahe) });
  b.setze(bums(z, 52, 0.7, 0.8), sek(H), { g: 0.7, hall: 0.3 });
  b.setze(mal(band(weiss(sek(dauer), z), 700, 2400), 0.05), 0, { hall: 0.1 }); // Regen, kaum zu hören
});

