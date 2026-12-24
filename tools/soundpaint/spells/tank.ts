// Tank: Spott, Schildstoß, Eisenwall, letztes Gefecht. Holz, Leder, Eisen und Trommel.
import { sek, type Stereo, type Zufall } from '../dsp/field';
import { nah, wald } from '../dsp/stage';
import { streicher, trommel, GRUPPEN } from '../instruments/orchestra';
import { leder } from '../nature/hooves';
import { bauch, bums, gleite, hauch, klang, lege, platte, schild, schwelle, szene } from './parts';

/** Drei herausfordernde Schläge auf den Schild. Kein Horn: Das kündigt im Spiel den Angriff an. */
export const spott = (z: Zufall, _L: number, H: number, dauer: number): Stereo => szene(dauer, wald(z), (b) => {
  b.setze(hauch(z, H - 0.02, gleite(300, 750), schwelle(1.6)), 0, { g: 0.22 });
  for (const [t, g] of [[0, 1], [0.3, 0.72], [0.6, 0.9]]) {
    b.setze(schild(z, z.von(0.97, 1.03), 0.55), sek(H + t), { g: 0.8 * g, pan: 0.08, hall: 0.4 });
    b.setze(bums(z, 82, 0.26), sek(H + t), { g: 0.45 * g, hall: 0.3 });
  }
});

/** Kurzer Schwung mit knarrendem Riemen, dann rammt der Schild. */
export const schildstoss = (z: Zufall, _L: number, H: number, dauer: number): Stereo => szene(dauer, nah(z), (b) => {
  b.setze(leder(z, 0.2), 0, { g: 0.07 });
  b.setze(hauch(z, H + 0.03, gleite(380, 900), bauch(0.8)), 0, { g: 0.26, pan: -0.15 });
  b.setze(schild(z, 0.84, 0.6), sek(H), { g: 1, pan: 0.1, hall: 0.35 });
  b.setze(bums(z, 74, 0.28, 0.9), sek(H), { g: 0.6, hall: 0.25 });
  b.setze(hauch(z, 0.3, gleite(900, 300), klang(5)), sek(H), { g: 0.3 });
});

/** Schwere Platten fallen ineinander und summen dunkel nach. */
export const eisenwall = (z: Zufall, _L: number, H: number, dauer: number): Stereo => szene(dauer, wald(z), (b) => {
  b.setze(hauch(z, H, gleite(260, 600), schwelle(1.8)), 0, { g: 0.28 });
  b.setze(bums(z, 66, 0.4), sek(H), { g: 0.6, hall: 0.3 });
  for (const [t, f, g, pan] of [[0, 165, 0.85, 0], [0.07, 220, 0.42, -0.5], [0.14, 247, 0.42, 0.5]]) b.setze(platte(z, f, 1.5), sek(H + t), { g, pan, hall: 0.35 });
});

/** Herzschlag der Trommel, darunter schwellen tiefe Streicher auf D und A. */
export const gefecht = (z: Zufall, _L: number, H: number, dauer: number): Stereo => szene(dauer, wald(z), (b) => {
  const n = b.n, ton = (midi: number, von: number, bis: number) => ({ t: H, dauer: dauer - H - 0.7, midi, von, bis, ende: true });
  b.setze(hauch(z, H, gleite(240, 520), schwelle(1.8)), 0, { g: 0.25 });
  lege(b, trommel([[0, 1], [0.32, 0.8], [1.08, 0.86], [1.4, 0.7]].map(([t, staerke]) => ({ t: H + t, art: 'tief' as const, staerke })), n, 901), 1, 0.9);
  b.setze(bums(z, 58, 0.5), sek(H), { g: 0.6, hall: 0.3 });
  b.setze(platte(z, 147, 1.4, 0.1), sek(H), { g: 0.2, hall: 0.4 });
  lege(b, streicher([ton(38, 0.5, 0.85), ton(45, 0.4, 0.8)], n, 902, { ...GRUPPEN.cello, ansatz: 0.35 }), 0.42, 0.9);
  lege(b, streicher([ton(50, 0.3, 0.75), ton(53, 0.2, 0.7)], n, 903, { ...GRUPPEN.bratsche, ansatz: 0.5 }), 0.2, 0.9);
});
