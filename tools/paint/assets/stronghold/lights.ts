// Lichter an Wegen und Bauten: Fackel auf dem Ständer, Feuerschale auf drei Beinen, Laterne am Haken. Die Flamme steht im Glutbild.
// Das Gestell wird je Stück einmal gemalt und für alle zwölf Bilder benutzt; `flamme` sagt dem Spiel, wo das Licht sitzt.
import { Bild, glied, hex, kurve, lege, MASSSTAB, mix3, skaliere, type Ebenen, type Stueck } from '../../core';
import { flamme, funken, kohlenglut, kreis, russ, type Feuer } from '../shared/build/flames';
import { EISEN, HOLZ, SEIL, stimme } from '../shared/build/materials';
import { Bau } from '../shared/build/sheet';
import { balken } from '../shared/build/timber';

const FEIN = 2;
const BILDER = 12;

/** Ein Licht: Gestell, Ort der Flamme (Punkte ab Fuß) und was in jedem Bild brennt. */
interface Licht { gestell: () => Bau; ort: [number, number]; brenne: (g: Bild, x: number, y: number, t: number) => void; schein: number }

/** Fackel: Pfahl, Seilbund, Eisenkorb mit Pech. */
function fackel(): Bau {
  const b = new Bau(44, 104, 10);
  balken(b, [1, 8], [0, -60], 2.7, 21);
  for (const y of [-52, -49, -46]) b.strich([[-3.2, y, 1], [3.2, y + 1.2, 1]], SEIL, { ao: 0.4, aoR: 1 });
  b.form(kurve([[-4, -58, 1], [4, -58, 1], [5.4, -69, 1], [-5.4, -69, 1]]), { f: hex('#33201a'), rund: 2, ao: 0.4, aoR: 2 });
  for (const x of [-5.6, -2, 2, 5.6]) b.strich([[x * 0.45, -56, 1.1], [x, -64, 1.1], [x * 1.12, -72, 0.7]], stimme(EISEN, -0.3), { glanz: 0.4 });
  b.strich([[-5.8, -64, 1.2], [0, -62.6, 1.2], [5.8, -64, 1.2]], stimme(EISEN, 0.2), { glanz: 0.5 });
  return b;
}

/** Feuerschale: flaches Eisenbecken auf drei Beinen, voller Kohlen. */
function schale(): Bau {
  const b = new Bau(60, 74, 10);
  b.strich([[0, -22, 1.6], [2, -8, 1.6], [0, 2, 1.8]], stimme(EISEN, -0.7));
  for (const s of [-1, 1]) b.form(glied([[s * 11, -25, 1.9], [s * 9, -13, 1.8], [s * 15, 4, 2.1]]), { f: stimme(EISEN, -0.2), rund: 1.8, glanz: 0.4, ao: 0.4, aoR: 2 });
  b.strich([[-9.5, -12, 1.1], [0, -10.6, 1.1], [9.5, -12, 1.1]], stimme(EISEN, -0.1), { glanz: 0.4 });
  b.form(kurve([[-19, -36, 1], [0, -38.5], [19, -36, 1], [15, -27], [7, -22.4], [-7, -22.4], [-15, -27]]), { f: (_x, y) => mix3(stimme(EISEN, 0.1), hex('#1d1a1c'), (y + 36) / 20), rund: 6, glanz: 0.5, ao: 0.4, aoR: 3 });
  b.form(kurve([[-17, -36], [0, -40.5], [17, -36], [0, -33.5]]), { f: hex('#221714'), rund: 3, ao: 0 });
  b.strich([[-19.6, -36, 1.4], [0, -33.4, 1.5], [19.6, -36, 1.4]], stimme(EISEN, 0.5), { glanz: 0.6, ao: 0.4, aoR: 1.5 });
  return b;
}

/** Laterne: Eisengehäuse mit vier Scheiben, hängt an einem Haken; Fußpunkt ist die Mitte unter dem Boden der Laterne. */
function laterne(): Bau {
  const b = new Bau(48, 58, 8);
  b.strich([[0, -46, 0.9], [4, -42, 0.9], [0, -38, 0.9], [-4, -42, 0.9], [0, -46, 0.9]], stimme(EISEN, 0.2), { glanz: 0.5 });
  b.form(kurve([[-9, -8, 1], [-10, -30, 1], [10, -30, 1], [9, -8, 1]]), { f: hex('#5a3a1c'), rund: 5, ao: 0 });
  b.leuchte((x, y) => { const k = 0.3 + 0.5 * Math.exp(-((x / 7) ** 2) - ((y + 18) / 10) ** 2); return [k, k * 0.6, k * 0.24]; });
  for (const x of [-10, -3.4, 3.4, 10]) b.strich([[x, -30, 1.1], [x * 0.92, -7, 1.1]], stimme(EISEN, -0.2), { glanz: 0.5 });
  b.form(kurve([[-13, -29, 1], [-8, -34], [0, -40, 1], [8, -34], [13, -29, 1]]), { f: stimme(EISEN, 0), rund: 4, glanz: 0.5, ao: 0.4, aoR: 2 });
  b.form(glied([[-11, -6, 2.4], [11, -6, 2.4]]), { f: stimme(EISEN, -0.1), rund: 2, glanz: 0.5, ao: 0.4, aoR: 2, win: 0 });
  b.form(glied([[-6, -2, 1.8], [6, -2, 1.8]]), { f: stimme(HOLZ, -0.6), rund: 1.6, win: 0 });
  return b;
}

const brand = (h: number, b: number, zungen: number, funkenZahl: number) => (g: Bild, x: number, y: number, t: number) => {
  const f: Feuer = { x, y, h: h * FEIN, b: b * FEIN, seed: 5 + h, zungen };
  flamme(g, f, t);
  funken(g, { x, y: y - f.h * 0.6, h: h * 2 * FEIN, b: 13 * FEIN, n: funkenZahl, seed: h, dick: FEIN * 0.9 }, t);
};

const LICHTER: Record<string, Licht> = {
  fackel: { gestell: fackel, ort: [0, -68], brenne: brand(27, 5.8, 5, 5), schein: 0.42 },
  schale: {
    gestell: schale, ort: [0, -37], schein: 0.55,
    brenne: (g, x, y, t) => {
      kohlenglut(g, { x, y: y + 0.4 * FEIN, b: 15 * FEIN, h: 5 * FEIN, n: 34, seed: 3 }, t);
      brand(27, 10.5, 8, 6)(g, x, y, t);
    },
  },
  laterne: { gestell: laterne, ort: [0, -11], brenne: brand(12, 2.6, 4, 0), schein: 0.5 },
};

let vorrat: Record<string, { e: Ebenen; b: Bau }> = {};

/** Ein Bild: ruhendes Gestell, darüber Ruß, im Glutbild Flamme und Schein auf dem Gestell. */
function male(name: string, t: number): Ebenen {
  const l = LICHTER[name], flackern = 1 + 0.12 * kreis(t, 3, 0.1) + 0.08 * kreis(t, 5, 0.6), [x, y] = l.ort;
  if (!vorrat[name]) {
    const b = l.gestell().licht(x, y - 8, 46, l.schein);
    vorrat = { ...vorrat, [name]: { b, e: b.fertig() } };
  }
  const { e } = vorrat[name], g = new Bild(e.farbe.w * FEIN, e.farbe.h * FEIN);
  l.brenne(g, (e.fx + x) * FEIN, (e.fy + y) * FEIN, t);
  const f = skaliere(g, e.farbe.w, e.farbe.h), farbe = russ(f, 2, name === 'laterne' ? 0 : 0.6), glut = e.glut!.kopie();
  lege(farbe, e.farbe, 0, 0);
  for (let i = 0; i < glut.d.length; i += 4) {
    const deckt = Math.max(f.d[i + 3], 0);
    for (let c = 0; c < 3; c++) glut.d[i + c] = glut.d[i + c] * flackern * (1 - deckt) + f.d[i + c];
  }
  return { ...e, farbe, glut, normal: deckung(e.normal!, farbe) };
}

/** Normalen in der Deckung des Farbbilds; wo nur Ruß liegt, sind sie flach. */
function deckung(n: Bild, farbe: Bild): Bild {
  const z = new Bild(n.w, n.h);
  for (let i = 0; i < z.d.length; i += 4) {
    const a = farbe.d[i + 3], r = Math.max(0, a - n.d[i + 3]);
    [z.d[i], z.d[i + 1], z.d[i + 2], z.d[i + 3]] = [n.d[i] + r * 0.5, n.d[i + 1] + r * 0.5, n.d[i + 2] + r * 0.3, a];
  }
  return z;
}

export const lichter: Stueck[] = Object.keys(LICHTER).map((name) => ({
  id: `objekte/licht-${name}-standard`,
  bewegungen: { idle: { frames: BILDER, fps: 12, punkte: () => ({ flamme: [LICHTER[name].ort[0] / MASSSTAB, (LICHTER[name].ort[1] - 10) / MASSSTAB] }), male: (i, n) => male(name, i / n) } },
}));
