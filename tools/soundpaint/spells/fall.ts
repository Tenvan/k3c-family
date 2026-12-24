// Fall des Bosses: Holz knackt und ächzt, der Körper aus Stamm, Moos und Erde schlägt auf, danach ein tiefer letzter Atem.
import { sek, type Stereo, type Zufall } from '../dsp/field';
import { wald } from '../dsp/stage';
import { knarren } from '../nature/weather';
import { bauch, bums, gleite, hauch, klang, knistern, schlage, szene } from './parts';

/** Brechender Ast: kurzer, trockener Schlag auf Holz; tief < 1 macht ihn dicker. */
const bruch = (z: Zufall, tief: number) => schlage(z, 0.5, [{ f: 260, t60: 0.12, a: 0.8 }, { f: 470, t60: 0.1, a: 1 }, { f: 890, t60: 0.07, a: 0.9 }, { f: 1650, t60: 0.05, a: 0.6 }, { f: 2700, t60: 0.035, a: 0.35 }].map((m) => ({ ...m, f: m.f * tief })));

/** H = Aufschlag: Im Bild geben dann die Knie nach (`tools/paint/assets/foes/chief.ts`, Bewegung `death`). */
export const bossfall = (z: Zufall, _L: number, H: number, dauer: number): Stereo => szene(dauer, wald(z), (b) => {
  // Er wankt: Der Stamm ächzt, Äste brechen
  b.setze(knarren(z, H + 0.1, { von: 22, bis: 60, tief: 0.6 }), 0, { g: 0.5, pan: -0.1, hall: 0.3 });
  for (const [t, tief, g, pan] of [[0, 1, 0.42, 0.2], [0.17, 0.8, 0.3, -0.35], [0.36, 0.7, 0.4, 0.1]]) b.setze(bruch(z, tief), sek(t), { g, pan, hall: 0.35 });
  // Aufschlag: schwerer Körper, das Holz bricht, Äste und Erdbrocken folgen
  b.setze(bums(z, 46, 0.75, 0.9), sek(H), { g: 1, hall: 0.35 });
  b.setze(bums(z, 71, 0.4, 1.2), sek(H + 0.015), { g: 0.6, pan: -0.2, hall: 0.3 });
  b.setze(bruch(z, 0.5), sek(H), { g: 0.75, hall: 0.4 });
  b.setze(bums(z, 60, 0.4, 1), sek(H + 0.21), { g: 0.42, pan: 0.3, hall: 0.35 });
  for (let k = 0; k < 7; k++) b.setze(bruch(z, z.von(0.55, 1.2)), sek(H + 0.05 + 0.6 * z.roh() ** 1.5), { g: z.von(0.12, 0.32), pan: z.von(-0.7, 0.7), hall: 0.4 });
  // Moos und Laub rutschen nach
  b.setze(hauch(z, 0.9, gleite(1500, 500), klang(4)), sek(H), { g: 0.5 });
  b.setze(knistern(z, 0.9, (u) => 60 * (1 - u) ** 2 + 2), sek(H + 0.03), { g: 0.3, pan: 0.15 });
  // Der letzte Atem: zwei Hohlräume eines großen Rachens, sie sinken und werden dunkel
  const an = H + 0.42, lang = dauer - an - 0.1;
  b.setze(hauch(z, lang, gleite(230, 105), bauch(0.3), { q: 1.6, flattern: 0.4, rate: 22 }), sek(an), { g: 0.36, hall: 0.5 });
  b.setze(hauch(z, lang * 0.9, gleite(620, 290), bauch(0.27), { q: 1.8, flattern: 0.3, rate: 18 }), sek(an), { g: 0.24, hall: 0.5 });
});
