// Radar-Zeichen der Orte: Burg, Portal, Ausgang, Treppen, Hafen und die Adern. Jedes hat seinen eigenen Umriss.
import { glied, hex, klemme, kurve, mix3, type Blatt, type Ebenen, type RGB } from '../../core';
import { GOLD, goldlauf, lage, oval, type P2 } from './common';
import { fleckig, FORM, HELL, radarblatt, zeichen } from './radarKit';

const STEIN = fleckig(hex('#cfc6b4'), hex('#857d78'), hex('#f2ead6'), 3);
const NACHT = hex('#140f1c'), WARM = hex('#ffcf74');

/** Breiter Bergfried mit drei Zinnen, leuchtendem Tor und Fahne. */
export function burg(): Ebenen {
  const b = radarblatt();
  b.form([[-20, 0], [-18, -24], [18, -24], [20, 0]], { f: STEIN, ...FORM, rund: 4 });
  for (const x of [-22, -6.5, 9]) b.form([[x, -21], [x, -33], [x + 13, -33], [x + 13, -21]], { f: STEIN, ...FORM });
  b.form(kurve([[-7, 0, 1], [-7, -9], [0, -16], [7, -9], [7, 0, 1]]), { f: WARM, rund: 1.4, flach: -0.8, ao: 0.7, aoR: 3 });
  b.strich([[0, -32, 1.3], [0, -54, 1.2]], GOLD, { glanz: 1 });
  b.form(kurve([[0.6, -54, 1], [10, -51.6], [19, -53.4, 1], [14, -47.4], [19, -41.6, 1], [10, -43], [0.6, -41.6, 1]]), { f: hex('#cf3a34'), rund: 2, ao: 0.3, aoR: 1, glanz: 0.5 });
  return zeichen(b, HELL, 19);
}

/** Hochkantes Oval aus dunklem Stein, darin der violette Wirbel. */
export function portal(): Ebenen {
  const b = radarblatt(), wirbel = (x: number, y: number): RGB => { const d = Math.hypot(x / 11, (y + 25) / 19), w = Math.sin(Math.atan2((y + 25) / 19, x / 11) * 2 + d * 8) * 0.5 + 0.5; return mix3(mix3(hex('#ffe9ff'), hex('#c04cff'), klemme(d * 1.5)), hex('#5a14a0'), klemme(d * 0.7 - 0.25 + w * 0.42)); };
  b.form(oval(0, -25, 17, 25.5), { f: fleckig(hex('#4a4160'), hex('#241d36'), hex('#8478a4'), 5), ...FORM, rund: 4 });
  b.form(oval(0, -25, 11, 19), { f: wirbel, rund: 1.4, flach: -0.4, ao: 0.5, aoR: 2, glanz: 0.4 });
  for (const s of [-1, 1]) b.form([[s * 9, 0], [s * 21, 0], [s * 18, -10], [s * 11, -8]], { f: fleckig(hex('#4a4160'), hex('#241d36'), hex('#8478a4'), 8), ...FORM });
  return zeichen(b, hex('#eebcff'), 15);
}

/** Offenes Tor, aus dem Tageslicht fällt: der freie Weg hinaus. */
export function ausgang(): Ebenen {
  const b = radarblatt();
  b.form(kurve([[-19, 0, 1], [-19, -24], [0, -44], [19, -24], [19, 0, 1]]), { f: STEIN, ...FORM, rund: 4 });
  b.form(kurve([[-12, 0, 1], [-12, -22], [0, -35], [12, -22], [12, 0, 1]]), { f: (x, y) => mix3(hex('#fffbe6'), hex('#ffc34a'), klemme(Math.hypot(x, (y + 10) * 0.7) / 20)), rund: 1, flach: -0.4, ao: 0.6, aoR: 2 });
  b.form([[-8, -13], [0, -24], [8, -13], [3.4, -13], [3.4, -4], [-3.4, -4], [-3.4, -13]], { f: hex('#9a4a12'), rund: 1.4, ao: 0.2, aoR: 1 });
  return zeichen(b, hex('#ffe9a0'), 18);
}

/** Treppenprofil: Stufen steigen zur Seite, ein Pfeil zeigt hinauf oder hinab. */
export function treppe(ab: boolean): Ebenen {
  const b = radarblatt(), s = ab ? -1 : 1, stufen: P2[] = [[-22 * s, 0], [-22 * s, -8], [-11 * s, -8], [-11 * s, -16], [0, -16], [0, -24], [11 * s, -24], [11 * s, -32], [22 * s, -32], [22 * s, 0]];
  b.form(stufen, { f: STEIN, ...FORM });
  for (let i = 0; i < 4; i++) b.form([[(-22 + i * 11) * s, -8 - i * 8], [(-11 + i * 11) * s, -8 - i * 8], [(-11 + i * 11) * s, -5 - i * 8], [(-22 + i * 11) * s, -5 - i * 8]], { f: hex('#fff6dc'), rund: 0.8, ao: 0 });
  const x = -10 * s, y = -36, r = ab ? 1 : -1;
  b.form([[x - 4, y - 9 * r], [x + 4, y - 9 * r], [x + 4, y + r], [x + 10.5, y + r], [x, y + 13 * r], [x - 10.5, y + r], [x - 4, y + r]], { f: ab ? hex('#58b6ff') : hex('#ffd45c'), rund: 2, ao: 0.4, aoR: 1.4, glanz: 0.8 });
  return zeichen(b, HELL, 18);
}

/** Anker mit dickem Schaft und breiten Armen. */
export function hafen(): Ebenen {
  const b = radarblatt(), f = goldlauf(-52, 0), o = { f, rund: 2.4, ao: 0.5, aoR: 2, glanz: 0.9 };
  b.form(oval(0, -45, 7.6, 7.6), o).form(oval(0, -45, 3.2, 3.2), { f: NACHT, rund: 0.6, flach: -1, ao: 0 });
  b.form(glied([[0, -38, 3.4], [0, -4, 3.6]]), o).form(glied([[-13, -32, 2.6], [13, -32, 2.6]]), o);
  b.form(glied([[-20, -17, 2.6], [-15, -7, 3.6], [0, -2.6, 4.2], [15, -7, 3.6], [20, -17, 2.6]]), o);
  for (const s of [-1, 1]) b.form([[s * 27, -13], [s * 21, -26], [s * 11.6, -16.6]], o);
  return zeichen(b, hex('#bfe6ff'), 17);
}

/** Schräge Spitzhacke hinter dem Stoff: Sie sagt bei jeder Ader dasselbe, der Stoff davor sagt, was. */
function pickel(b: Blatt): void {
  const l = lage(2, -31, 0.62);
  b.form(glied(l.gl([[0, -4, 2.6], [0, 32, 2.8]])), { f: hex('#9a6636'), rund: 1.8, ao: 0.4, aoR: 1.4 });
  b.form(kurve(l.pt([[-25, 7, 1], [-15, -6], [0, -11], [15, -6], [25, 7, 1], [13, 1], [0, -2], [-13, 1]])), { f: fleckig(hex('#aebccb'), hex('#62717f'), hex('#f2f9ff'), 6), rund: 2.2, ao: 0.6, aoR: 2, glanz: 1 });
}

/** Zwei behauene Quader, versetzt gestapelt: breit und eckig, das Kupfer daneben ist ein runder Haufen. */
const steinblock = (b: Blatt): void => {
  const f = fleckig(hex('#d8c9a4'), hex('#968563'), hex('#fff4d2'), 7), tief = hex('#8d7c5c'), hell = hex('#fff3d0');
  for (const [x, y, w, h] of [[-31, 0, 38, 14], [-27, -14, 20, 11]]) {
    b.form([[x + w, y], [x + w, y - h], [x + w + 6, y - h - 4], [x + w + 6, y - 4]], { f: tief, rund: 1, ao: 0.5, aoR: 2 });
    b.form([[x, y - h], [x + 6, y - h - 4], [x + w + 6, y - h - 4], [x + w, y - h]], { f: hell, rund: 1, ao: 0 });
    b.form([[x, y], [x, y - h], [x + w, y - h], [x + w, y]], { f, ...FORM });
  }
};
const kupferklumpen = (b: Blatt): void => {
  for (const [x, y, r, w] of [[1, -8, 9, 0.5], [-17, -7.4, 9, 0.1], [-8, -17, 8.6, 1.1]]) {
    const l = lage(x, y, w), f = fleckig(hex('#f07c34'), hex('#a0461a'), hex('#ffb884'), 9 + r);
    b.form(l.li([[-r, -r * 0.3], [-r * 0.4, -r], [r * 0.6, -r * 0.8], [r * 1.1, 0], [r * 0.5, r * 0.85], [-r * 0.6, r * 0.8]]), { f, rund: 2, ao: 0.7, aoR: 2.4, glanz: 1 });
    b.form(l.li([[-r * 0.4, -r], [r * 0.6, -r * 0.8], [r * 0.1, -r * 0.1], [-r, -r * 0.3]]), { f: hex('#ffd0a4'), rund: 0.8, ao: 0, nur: true });
  }
};
const eisenwuerfel = (b: Blatt): void => {
  const l = lage(-9, -11, -0.24);
  b.form(l.li([[-11, -11], [11, -11], [11, 11], [-11, 11]]), { f: fleckig(hex('#7f9cbc'), hex('#40566e'), hex('#d8ecff'), 4), ...FORM, glanz: 1 });
  b.form(l.li([[-11, -11], [-4, -17], [18, -17], [11, -11]]), { f: hex('#eef8ff'), rund: 1, ao: 0 }).form(l.li([[11, -11], [18, -17], [18, 4], [11, 11]]), { f: hex('#2c3c4e'), rund: 1, ao: 0 });
};
const kristalle = (b: Blatt): void => {
  for (const [x, w, h, br] of [[-17, -0.42, 24, 4.6], [0, 0.4, 22, 4.4], [-8, 0, 36, 6]]) {
    const l = lage(x, 0, w);
    b.form(l.li([[-br, 0], [-br, -h * 0.7], [0, -h], [br, -h * 0.7], [br, 0]]), { f: hex('#ff9a2a'), rund: 1.6, ao: 0.6, aoR: 2, glanz: 0.8 });
    b.form(l.li([[-br, 0], [-br, -h * 0.7], [0, -h], [0, 0]]), { f: hex('#ffd888'), rund: 0.8, ao: 0, nur: true });
  }
};

function ader(stoff: (b: Blatt) => void, f: RGB): Ebenen {
  const b = radarblatt();
  pickel(b);
  stoff(b);
  return zeichen(b, f, 17);
}
export const ADERN: Record<string, () => Ebenen> = {
  'ader-stein': () => ader(steinblock, hex('#fff1cc')), 'ader-kupfer': () => ader(kupferklumpen, hex('#ffcfa4')), 'ader-eisen': () => ader(eisenwuerfel, hex('#d6ecff')), 'ader-kristall': () => ader(kristalle, hex('#ffe2a6')),
};
