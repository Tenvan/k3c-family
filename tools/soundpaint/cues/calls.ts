// Rufe des Königs: Banner aufnehmen, Banner ablegen, Angriff am Tor. Dasselbe Horn wie in der Warnung, näher und in D; das Leitmotiv D – A – D
// geht hinaus und kommt zurück. Dazu der Galopp auf der Steintreppe beim Wechsel der Ebene.
import { filter, plus, mono, sek, type Mono, type Stereo, type Zufall } from '../dsp/field';
import { hallantwort, nah, wald } from '../dsp/stage';
import { harfe, trommel } from '../instruments/orchestra';
import { trittTief } from '../nature/grounds';
import { hornton } from '../nature/horn';
import { bauch, gleite, hauch, lege, szene } from '../spells/parts';

const D3 = 146.83, FIS3 = 185, A3 = 220, D4 = 293.66, FIS4 = 369.99, A4 = 440;
/** Horn aus der Nähe: die Obertöne, die ihm Glanz geben, bleiben bis `hell` Hz. */
const horn = (z: Zufall, toene: [number, number, number][], druck: number, hell = 2600): Mono => filter(hornton(z, toene, druck), 'tp', hell, 0.6);

/** Banner aufnehmen: Aufbruch. Zwei Hörner steigen D – A – D, das zweite eine Terz darunter; Pauken tragen den Schluss. */
export const bannerAuf = (z: Zufall, dauer: number): Stereo => szene(dauer, wald(z), (b) => {
  b.setze(horn(z, [[0, 0.2, D4], [0.22, 0.2, D4], [0.44, 0.42, A4], [0.88, 0.16, FIS4], [1.06, 0.95, A4]], 1), 0, { g: 0.8, pan: -0.15, hall: 0.5 });
  b.setze(horn(z, [[0, 0.2, A3], [0.22, 0.2, A3], [0.44, 0.42, D4], [0.88, 0.16, D4], [1.06, 0.95, FIS4]], 0.85, 2100), sek(0.012), { g: 0.5, pan: 0.22, hall: 0.5 });
  b.setze(horn(z, [[0, 1, D3]], 0.8, 1500), sek(1.06), { g: 0.34, hall: 0.4 });
  lege(b, trommel([{ t: 0.02, art: 'mittel', staerke: 0.5 }, { t: 0.44, art: 'tief', staerke: 0.6 }, { t: 0.88, art: 'mittel', staerke: 0.45 }, { t: 1.07, art: 'tief', staerke: 0.8 }], b.n, 981), 0.5, 0.5);
});

/** Banner ablegen: Heimkehr. Ein Horn sinkt A – Fis – D, die Harfe schließt den Klang. */
export const bannerAb = (z: Zufall, dauer: number): Stereo => szene(dauer, wald(z), (b) => {
  b.setze(horn(z, [[0, 0.3, A3], [0.3, 0.3, FIS3], [0.6, 0.85, D3]], 0.85, 1900), 0, { g: 0.8, pan: 0.1, hall: 0.5 });
  lege(b, harfe([{ t: 0.62, midi: 50, staerke: 0.46 }, { t: 0.7, midi: 57, staerke: 0.4 }, { t: 0.78, midi: 62, staerke: 0.36 }], b.n, 983, [50, 57, 62]), 0.4, 0.7);
});

/** Angriffsruf am Tor: ein tiefes Schlachthorn stößt zweimal, die Trommeln treiben die Gruppen hinaus. */
export const angriff = (z: Zufall, dauer: number): Stereo => szene(dauer, wald(z), (b) => {
  for (const [f, g, pan] of [[D3, 0.8, -0.12], [A3, 0.5, 0.2]]) b.setze(horn(z, [[0, 0.34, f], [0.42, 1.25, f]], 1, 2000), sek(pan > 0 ? 0.015 : 0), { g, pan, hall: 0.45 });
  const s = [[0, 0.8], [0.42, 0.9], [0.7, 0.55], [0.84, 0.7], [1.12, 0.6], [1.26, 0.85], [1.54, 0.5], [1.68, 0.6]];
  lege(b, trommel(s.flatMap(([t, staerke], k) => [{ t: 0.02 + t, art: 'tief' as const, staerke }, ...(k % 2 ? [{ t: 0.02 + t, art: 'mittel' as const, staerke: 0.6 * staerke }] : [])]), b.n, 985), 0.75, 0.4);
});

/** Dreitakt des Galopps über einen Sprung (s): Zeit, Huf, Kraft. */
const SPRUNG: [number, number, number][] = [[0, 0, 0.75], [0.15, 2, 0.8], [0.166, 1, 0.95], [0.29, 3, 1.1]];

/**
 * Galopp auf der Steintreppe: vier Sprünge von Stufe zu Stufe. `ab` = hinunter: Jeder Sprung klingt tiefer und weiter weg, die Luft wird
 * dunkler; hinauf umgekehrt. Trocken gebaut, wenn es hinunter geht: Den Raum der Ebene gibt das Spiel dazu.
 */
export const treppe = (ab: boolean) => (z: Zufall, dauer: number): Stereo => szene(dauer, ab ? nah(z) : hallantwort(z, { t60: 1.3, einsatz: 0.012, vorlauf: 0.02, hell: 0.6, echos: 8 }), (b) => {
  b.setze(hauch(z, dauer * 0.9, ab ? gleite(800, 240) : gleite(260, 900), bauch(0.35), { q: 0.6 }), 0, { g: 0.16, hall: 0.3 });
  for (let k = 0; k < 4; k++) {
    const weg = ab ? k / 3 : 1 - k / 3;
    for (const [t, nr, kraft] of SPRUNG) {
      // Die Kante der Stufe: Hinterhand und Vorhand treffen nacheinander zwei Stufen
      const x = mono(sek(0.6)), h = trittTief(z, 'fels', nr, kraft); plus(x, h); plus(x, h, sek(0.034), 0.3);
      b.setze(filter(x, 'tp', 6500 - 3300 * weg, 0.6), sek(0.02 + k * 0.5 + t + 0.006 * z.gauss()), { g: kraft * (1 - 0.5 * weg), pan: (nr % 2 ? 0.14 : -0.14), hall: ab ? 0.15 : 0.5 });
    }
  }
});
