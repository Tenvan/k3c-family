// Goblin-Anführer: ein Koloss von Goblin. Leib und Glieder teilt er mit seinem Volk, breiter und schwerer, dazu Rüstzeug und Umhang.
import { hex, kurve, mix, mix3, zufall } from '../../core';
import type { Fellblatt } from './fur';
import { mal, rumpf, schurz } from './goblinBody';
import { kopf, ohr } from './goblinHead';
import { arm, bein, faust, type Gliedart } from './goblinLimbs';
import { axt, fernhorn, helm, schaedelkette, schulterplatte, umhangbahn } from './leaderGear';
import { strecke } from './rig';
import { zottel } from './shag';
import { waffe, type Gerippe, type Mass, type Waffenhaltung } from './skeleton';
import { PELZ, PELZ_D, PELZ_H, stoff } from './tones';

/** Einheiten: stehend 1400 hoch bis zur Hornspitze. */
export const HOCH = 1370;
export const MASS: Mass = { bein: [262, 244], arm: [292, 276], rumpf: 330, schulterN: [-122, -92], schulterF: [176, -86], huefteN: [-84, 34], huefteF: [92, 28], knoechel: 56, ballen: 78, ferse: 58 };
const ART: Gliedart = {
  haut: [hex('#6a5a55'), hex('#2d2324')], hell: hex('#a8958c'), haar: [hex('#1d1619'), hex('#544447')], dick: 1.26, kralle: hex('#b7a89c'),
  wickel: [hex('#747b87'), hex('#343842')], besatz: [hex('#241c1c'), hex('#6d5346')], schiene: [hex('#7b828e'), hex('#363a44')], reif: hex('#d2a24a'),
};
/** Größe von Leib und Kopf gegenüber dem einfachen Goblin: Der Kopf wächst weniger mit, das macht ihn riesig. */
const LEIB = 1.34;
export const KOPF = 1.1;

function umhang(b: Fellblatt, g: Gerippe<Waffenhaltung>): void {
  const { h } = g, H = umhangbahn(g.brust, 10 + h.schw), r = zufall(61);
  b.form(kurve([H(1, 0), H(0.5, 0), H(0, 0), H(0, 0.4), H(0, 0.8), H(0.05, 1), H(0.4, 0.95), H(0.8, 0.98), H(1, 0.8), H(1, 0.4)]), { f: stoff(PELZ, PELZ_D, 70, 61, g.brust(0, 0)), rund: 70, ao: 0.4, lk: 0.75, win: 1.7 });
  for (let q = 0; q < 6; q++) for (let i = 0; i < 13; i++) {
    const k = r();
    zottel(b, { ort: H((i + r()) / 13, 0.06 + q * 0.17 + r() * 0.08), w: -14 - h.schw - h.weh * 0.5 + (r() - 0.5) * 26, l: 110 + r() * 80, b: 22, f: k < 0.4 ? mix3(PELZ, PELZ_H, r() * 0.7) : mix3(PELZ_D, PELZ, r()), lk: 0.72 + 0.05 * q, bieg: -h.weh * 0.4 });
  }
}

/** Pelzkragen über den Schultern. */
function kragen(b: Fellblatt, g: Gerippe<Waffenhaltung>): void {
  const r = zufall(62);
  for (let i = 0; i < 34; i++) {
    const t = i / 33, k = r();
    zottel(b, { ort: g.brust(mix(-190, 220, t), mix(-206, -176, t) + 12 * Math.sin(i * 2)), w: mix(-56, 40, t) - g.h.bw + (r() - 0.5) * 30, l: 110 + r() * 70, b: 25, f: k < 0.5 ? mix3(PELZ, PELZ_H, r() * 0.8) : mix3(PELZ_D, PELZ, r()), lk: 0.95 });
  }
}

export function male(b: Fellblatt, g: Gerippe<Waffenhaltung>): void {
  const { h, brust: B } = g, K = mal(g.kopf, KOPF), haelt = h.keule > 0.5, zwei = h.zwei > 0.5, vorn = h.kvorn > 0.5, waffen = () => axt(b, waffe(h), h.kwi);
  umhang(b, g);
  fernhorn(b, K);
  if (!vorn) waffen();
  arm(b, g.armF, ART, 0.6, 3, 'alles', zwei);
  bein(b, g.beinF, ART, 0.6, 12);
  rumpf(b, g, ART, hex('#8a736a'), LEIB);
  schaedelkette(b, mal(B, 1.1));
  bein(b, g.beinN, ART, 1, 16);
  schurz(b, g, LEIB);
  kragen(b, g);
  kopf(b, K, h.maul);
  ohr(b, K, false, h.ohr - 14, 1.05);
  helm(b, K);
  if (vorn) waffen();
  arm(b, g.armN, ART, 1, 4, 'alles', haelt);
  schulterplatte(b, g.armN.schulter, h.bw * 0.6 - 12);
  if (zwei && vorn) faust(b, g.armF.hand, strecke(g.armF.ellbogen, g.armF.hand), ART, 0.85, true);
}
