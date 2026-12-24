// Dieb: Rückenstich und Rauchbombe. Kurz, trocken, nah.
import { sek, type Stereo, type Zufall } from '../dsp/field';
import { nah } from '../dsp/stage';
import { bauch, bums, gleite, hauch, klang, schlage, szene } from './parts';

/** Die Klinge kommt aus der Luft, trifft dumpf und klingt nur ganz kurz nach. */
export const stich = (z: Zufall, _L: number, H: number, dauer: number): Stereo => szene(dauer, nah(z), (b) => {
  b.setze(hauch(z, H + 0.02, gleite(800, 1900), bauch(0.78)), 0, { g: 0.3, pan: -0.2 });
  b.setze(bums(z, 138, 0.13, 0.9), sek(H), { g: 0.95, hall: 0.2 });
  b.setze(hauch(z, 0.16, gleite(1500, 420), klang(5, 0.02)), sek(H), { g: 0.7 });
  b.setze(schlage(z, 0.6, [{ f: 1950, t60: 0.2, a: 1 }, { f: 3120, t60: 0.17, a: 0.7 }, { f: 4480, t60: 0.1, a: 0.4 }]), sek(H), { g: 0.16, pan: 0.15, hall: 0.3 });
});

/** Ein Tontopf zerplatzt, der Rauch quillt weich heraus. */
export const rauch = (z: Zufall, _L: number, H: number, dauer: number): Stereo => szene(dauer, nah(z), (b) => {
  b.setze(hauch(z, H, gleite(500, 900), bauch(0.6)), 0, { g: 0.2 });
  b.setze(bums(z, 86, 0.22, 0.9), sek(H), { g: 0.8, hall: 0.25 });
  b.setze(schlage(z, 1.4, [{ f: 415, t60: 0.06, a: 1 }, { f: 770, t60: 0.05, a: 0.8 }, { f: 1290, t60: 0.04, a: 0.6 }, { f: 1980, t60: 0.03, a: 0.4 }]), sek(H), { g: 0.4, hall: 0.3 });
  for (let k = 0; k < 7; k++) { const f = z.von(700, 1700); b.setze(schlage(z, 0.7, [{ f, t60: 0.05, a: 1 }, { f: f * 1.9, t60: 0.03, a: 0.5 }]), sek(H + 0.06 + 0.35 * z.roh()), { g: z.von(0.03, 0.12), pan: z.von(-0.7, 0.7) }); }
  b.setze(hauch(z, dauer - H, gleite(850, 230), klang(3.2, 0.03), { q: 0.5, flattern: 0.35, rate: 9 }), sek(H), { g: 1, hall: 0.3 });
});
