// Reitwolf und weißer Wolf: derselbe Bau, eigenes Fell, eigenes Zeug; der weiße trägt längeres Haar, helle Augen und Reif.
import { zufall } from '../../core';
import { zuegelAn, type Stall } from './beast';
import { abbildungen, hund, type Hund } from './caninePose';
import { hinterlauf, vorderlauf, type Laufart } from './canineLegs';
import { ferneSeite, fellton, GRAU, WEISS, type Pelz } from './coat';
import { reif, schneelicht } from './frost';
import { brustgeschirr, decke, FROSTZEUG, halfter, WALDZEUG, type Zeug } from './tack';
import { krause, rumpf, rute } from './wolfBody';
import { blick, kopf, kopfAbb } from './wolfHead';



const laufart = (p: Pelz): Laufart => ({ fell: (x, y) => fellton(p, x, y), fern: ferneSeite(p), tief: p.tief, hell: p.spitze, kralle: p.nase, dick: 1.06, behang: 1.1 * p.zottig, pfote: 1.08 });

const wolf = (p: Pelz, z: Zeug, hebt: number, mehr?: (k: Hund) => Partial<ReturnType<Stall>>): Stall => (h) => {
  const k = hund(h, h.gang === 'stand' ? -0.03 : 0.04, hebt), a = laufart(p), H = kopfAbb(k);
  return {
    zuegel: zuegelAn(h, H(133, 18)),
    abb: abbildungen(k),
    male: (b) => {
      hinterlauf(b, k.hf, a, true);
      vorderlauf(b, k.vf, a, true);
      rute(b, k, p, zufall(51));
      rumpf(b, k, p, zufall(52));
      hinterlauf(b, k.hn, a, false);
      vorderlauf(b, k.vn, a, false);
      krause(b, k, p, zufall(53));
      brustgeschirr(b, h, z);
      kopf(b, k, p, zufall(54));
      halfter(b, H, z);
      decke(b, h, z);
    },
    ...mehr?.(k),
  };
};

export const reitwolf: Stall = wolf(GRAU, WALDZEUG, 0.1, (k) => ({ davor: (l) => blick(l, k, GRAU) }));
export const weisserWolf: Stall = wolf(WEISS, FROSTZEUG, 0.34, (k) => ({ davor: (l) => { reif(l, k); blick(l, k, WEISS); }, lampen: schneelicht(k) }));
