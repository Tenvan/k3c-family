// Förderrad auf seinem Bock: Das Rad dreht sich als eigenes Stück (acht gleiche Speichen, darum schließt ein Achtel Umdrehung die Schleife),
// der Bock steht still davor und dahinter. Beide Stücke teilen den Fußpunkt.
import { fbm, mix, reihe, type Ebenen, type Stueck } from '../../core';
import { Bau } from '../shared/build/sheet';
import { alsStamm, EISEN, HOLZ, ruhend } from './common';
import { halde } from './rubble';
import { balken, leiter, reif, seil } from './timber';

/** Nabe über der Gehlinie und Halbmesser. */
const NABE = { x: 0, y: -404 } as const, R = 122, SPEICHEN = 8, BILDER = 12;

const kreis = (r: number, n = 24): [number, number][] => Array.from({ length: n }, (_v, i) => [NABE.x + Math.cos((i / n) * 6.2832) * r, NABE.y + Math.sin((i / n) * 6.2832) * r]);

/** Kranz aus gebogenen Hölzern. Die Maserung hängt am Holz, nicht am Ort, sonst wanderte sie beim Drehen. */
function kranz(b: Bau, r: number, breit: number, dreh: number, o: { x: number; y: number; lk: number }): void {
  const n = SPEICHEN * 2;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.2832 + dreh, c = ((i + 1.03) / n) * 6.2832 + dreh, bogen = (e: number) => Array.from({ length: 6 }, (_v, k): [number, number] => {
      const t = mix(a, c, e > 0 ? k / 5 : 1 - k / 5);
      return [o.x + Math.cos(t) * (r + (e * breit) / 2), o.y + Math.sin(t) * (r + (e * breit) / 2)];
    });
    b.form([...bogen(1), ...bogen(-1)], {
      f: (x, y) => reihe(HOLZ, 0.4 + (i % 2) * 0.06 + (fbm(((Math.atan2(y - o.y, x - o.x) - a + 12.5664) % 6.2832) * (r / 24), Math.hypot(x - o.x, y - o.y) / 2.4, 3, 40 + (i % 2)) - 0.5) * 0.85),
      rund: breit * 0.26, win: (a + c) / 2 + 1.57, ao: 0.3, aoR: 4, lk: o.lk,
    });
  }
}

function rad(i: number, frames: number): Ebenen {
  const dreh = ((i / frames) * 6.2832) / SPEICHEN, b = new Bau(R * 2 + 30, 560, 0, 2), { x, y } = NABE;
  kranz(b, R * 0.97, 12, dreh, { x: x - 9, y: y + 2, lk: 0.55 });
  for (let k = 0; k < SPEICHEN; k++) {
    const a = (k / SPEICHEN) * 6.2832 + dreh, c = Math.cos(a), s = Math.sin(a);
    balken(b, [x + c * R * 0.08, y + s * R * 0.08], [x + c * R * 0.96, y + s * R * 0.96], 5.4, { seed: 7, rund: 0.6 });
  }
  kranz(b, R, 15, dreh, { x, y, lk: 1 });
  for (let k = 0; k < SPEICHEN * 2; k++) {
    const a = ((k + 0.5) / (SPEICHEN * 2)) * 6.2832 + dreh, c = Math.cos(a), s = Math.sin(a);
    b.strich([[x + c * R * 0.93, y + s * R * 0.93, 3.6], [x + c * R * 1.07, y + s * R * 1.07, 3.6]], EISEN[2], { ao: 0.3, aoR: 3, glanz: 0.6 });
  }
  b.form(kreis(R * 0.17), { f: HOLZ[2], rund: 7, ao: 0.5, aoR: 6 }).form(kreis(R * 0.1), { f: EISEN[2], rund: 6, ao: 0.5, aoR: 4, glanz: 0.7 });
  return alsStamm(b.fertig(), 1.1);
}

/** Bock: zwei schräge Beinpaare mit Kreuzstreben, Lager, Leiter, Seile in den Schacht. */
function bock(): Ebenen {
  const b = new Bau(420, 470, 14, 2), { x, y } = NABE;
  for (const [e, lk, s] of [[-1, 0.5, 3], [1, 0.5, 4]] as const) balken(b, [x + e * 78 - 14, 2], [x + e * 34 - 12, y + 6], 8, { seed: 400 + s, lk });
  leiter(b, [x - 96, 0], [x - 30, y + 118], 12, 3, { seed: 420, hell: 0.9 });
  for (const e of [-1, 1]) balken(b, [x + e * 104, 6], [x + e * 9, y - 8], 11.5, { seed: 410 + e, rund: 0.35 });
  balken(b, [x - 84, -96], [x + 66, -216], 6.5, { seed: 431 });
  balken(b, [x + 84, -96], [x - 66, -216], 6.5, { seed: 432 });
  for (const [h, yy] of [[96, -88], [62, -226]] as const) balken(b, [x - h, yy], [x + h, yy + 1], 8, { seed: 440 + h, rund: 0.35 });
  reif(b, [x, y + 14], 17, 450, Math.PI / 2, 8);
  b.form(kreis(8, 14), { f: EISEN[3], rund: 5, ao: 0.6, aoR: 5, glanz: 0.9 });
  seil(b, [x - R - 2, y], [x - R + 4, -40], 0, 1.6);
  seil(b, [x + R + 2, y], [x + 196, -26], 14, 1.6);
  halde(b, 96, 6, 84, 44, 70, 9, 460, 0.6);
  return alsStamm(b.fertig(), 1.1);
}

export const foerderrad: Stueck[] = [{ id: 'mine/foerderrad', bewegungen: { ruhe: { frames: BILDER, fps: 9, male: rad } } }, ruhend('foerderbock', bock)];
