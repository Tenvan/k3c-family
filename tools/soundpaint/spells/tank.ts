// Tank: Spott, Schildstoß, Eisenwall, letztes Gefecht. Holz, Leder, Eisen und Trommel.
import { plus, sek, type Mono, type Stereo, type Zufall } from '../dsp/field';
import { nah, wald } from '../dsp/stage';
import { streicher, trommel, GRUPPEN } from '../instruments/orchestra';
import { leder } from '../nature/hooves';
import { druck } from './impact';
import { bauch, bums, gleite, hauch, klang, lege, platte, schild, schwelle, szene } from './parts';
import { FALL, glaette, rausch, woge, type Zeit } from './rumble';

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

/** Ein schwerer Schild setzt auf Erde auf: dickes Holz, sofort verschluckt, darüber ein Hauch schabendes Eisen; tief < 1 macht ihn größer. */
const aufsatz = (z: Zufall, tief: number): Mono => {
  const holz = rausch(z, 0.26, (t) => (250 + 1100 * Math.exp(-t / 0.012)) * tief, (t) => Math.min(1, t / 0.004) * Math.exp(-t / 0.028), { hp: 62 * tief, fein: 90, tief: 0.2 });
  const eisen = rausch(z, 0.12, () => 4200, (t) => Math.min(1, t / 0.002) * Math.exp(-t / 0.014), { hp: 1100, fein: 500, tief: 0.6, hell: true });
  return plus(holz, eisen, 0, 0.9);
};

/** Kettenhemd und Beschläge in Bewegung: Rauschen mit feiner, unregelmäßiger Körnung. */
const kette = (z: Zufall, dauer: number, h: Zeit): Mono => rausch(z, dauer, () => 4600, h, { hp: 1500, fein: 260, tief: 0.75, hell: true });

/** Eine Reihe schwerer Schilde setzt in einem einzigen rauen Schlag auf und verkeilt sich. Nur Rauschen und Bodendruck: Nichts klingt nach Glocke. */
export const eisenwall = (z: Zufall, _L: number, H: number, dauer: number): Stereo => glaette(szene(dauer, nah(z), (b) => {
  // Die Reihe hebt an: Leder, Kettenhemd, ein schwerer Schritt
  b.setze(leder(z, 0.22), 0, { g: 0.07, pan: 0.2 });
  for (const pan of [-0.6, 0.6]) b.setze(kette(z, H + 0.05, woge(H - 0.03, 0.2, 0.05, FALL.rasch)), 0, { g: 0.22, pan, hall: 0.2 });
  b.setze(rausch(z, H + 0.1, () => 170, woge(H - 0.02, 0.2, 0.05, FALL.rasch), { hp: 45, eben: true }), 0, { g: 0.2, hall: 0.2 });
  // Vierzehn Schilde in 0,14 s, vorn am dichtesten; die ersten drei tragen den Einsatz
  const zahl = 14;
  for (let k = 0; k < zahl; k++) {
    const t = k < 3 ? 0.004 * k : 0.14 * ((k - 2 + z.von(-0.4, 0.4)) / (zahl - 3)) ** 1.25;
    b.setze(aufsatz(z, z.von(0.75, 1.2)), sek(H + Math.min(0.15, t)), { g: (k < 3 ? 1.1 : 0.85) * z.von(0.8, 1.15), pan: k < 1 ? 0 : z.von(-0.9, 0.9), hall: 0.15 });
  }
  // Die Masse dahinter: ein breiter Schub, der die Schläge zu einem verbindet, und der Boden, der nachgibt
  for (const pan of [-0.5, 0.5]) b.setze(rausch(z, 0.6, (t) => 260 + 1100 * Math.exp(-t / 0.05), (t) => Math.min(1, t / 0.004) * (t < 0.1 ? 1 : Math.exp(-(t - 0.1) / 0.025)), { hp: 60, fein: 70, tief: 0.2, eben: true }), sek(H), { g: 1.7, pan, hall: 0.12 });
  b.setze(druck(z, 96, 47, 0.55, { fall: 0.06, satt: 1.8, halt: 0.1, an: 0.008, wank: 0.06 }), sek(H), { g: 0.62, hall: 0.15 });
  // Nachrücken und Verkeilen: Holz reibt an Holz, Ketten ziehen nach; dann steht die Wand
  for (const [pan, t] of [[-0.55, 0.36], [0.5, 0.42]]) {
    b.setze(rausch(z, 0.5, () => 900, woge(0.2, 0.17, 0.12, FALL.rasch), { hp: 160, fein: 55, tief: 0.45, eben: true }), sek(H + t - 0.2), { g: 0.24, pan, hall: 0.3 });
    b.setze(kette(z, 0.45, woge(0.2, 0.16, 0.1, FALL.rasch)), sek(H + t - 0.18), { g: 0.11, pan, hall: 0.2 });
  }
  b.setze(rausch(z, dauer - H - 0.1, () => 85, (t) => Math.min(1, t / 0.12) * Math.exp(-t / 0.4), { hp: 32, fein: 3, tief: 0.1, eben: true }), sek(H + 0.08), { g: 0.75, hall: 0.1 });
}), H, 0.05, 0.012);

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
