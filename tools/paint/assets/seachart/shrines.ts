// Bauten der fremden Welten: Pagode, Torii und Fürstenburg (Sengoku), Pyramide, Tempel und Obelisk (Nil), Steinkreis und Rundturm (Britannien).
import { fbm, hex, klemme, mix3 } from '../../core';
import { dachstoff, glatterStoff, GOLDSTOFF, LICHT, mauerstoff, ROT, TUER, WEISSTUCH } from './buildings';
import type { Stoff, Szene } from './mesh';

const LACK = glatterStoff('#a8352a', 0.18), PUTZ = glatterStoff('#ece3cf', 0.12), ZIEGELGRAU = dachstoff('#6a7488', '#2f3645', 1.6), BASALT = mauerstoff('#8f8b86', '#4d4a4c', 3);
const GRUENDACH = dachstoff('#4f8a78', '#1f4a44', 1.6);

/** Pagode mit geschweiften Dächern, nach oben schmaler. */
export function pagode(s: Szene, x: number, y: number, z: number, stufen: number, g = 1): void {
  s.mit({ x, y, z, s: g }, () => {
    s.stoff(BASALT).kasten(0, 0, 34, 34, -10, 4, 1.5);
    for (let i = 0; i < stufen; i++) {
      const k = 1 - i * 0.13, u = 4 + i * 17;
      s.stoff(i % 2 ? PUTZ : LACK).kasten(0, 0, 21 * k, 21 * k, u, u + 13);
      s.stoff(LACK);
      for (const q of [-1, 0, 1]) s.kasten(q * 9.4 * k, 10.8 * k, 1.3, 1.3, u, u + 13);
      s.stoff(LICHT).kasten(-4.8 * k, 10.6 * k, 3.2, 0.7, u + 1.4, u + 7).kasten(4.8 * k, 10.6 * k, 3.2, 0.7, u + 1.4, u + 7);
      s.stoff(GRUENDACH, i).walm(0, 0, 33 * k, 33 * k, u + 12, i === stufen - 1 ? 12 : 5.6, i === stufen - 1 ? 0.04 : 0.5, 1.1);
    }
    const o = 4 + stufen * 17 + 5;
    s.stoff(GOLDSTOFF).stab([0, o, 0], [0, o + 17, 0], 0.8, 0.3);
    for (let i = 0; i < 4; i++) s.rund(0, 0, [[o + 3 + i * 3, 0.3], [o + 4 + i * 3, 2.4 - i * 0.4], [o + 4.8 + i * 3, 0.3]], 10);
  });
}

/** Rotes Tor im flachen Wasser oder am Weg. */
export function torii(s: Szene, x: number, y: number, z: number, g = 1, dreh = 0): void {
  s.mit({ x, y, z, s: g, dreh }, () => {
    s.stoff(ROT);
    for (const q of [-1, 1]) s.stab([q * 11, -6, 0], [q * 9.6, 24, 0], 1.7, 1.4);
    s.kasten(0, 0, 25, 1.8, 17, 19.4);
    s.flaeche(8, 1, (u, v) => { const a = (u - 0.5) * 2; return [a * 17, 24 + a * a * 2.6 + 3.4 * (1 - v), 1.6]; });
    s.stoff(TUER).flaeche(8, 1, (u, v) => { const a = (u - 0.5) * 2; return [a * 18.5, 27.4 + a * a * 3, -2.4 + v * 4.8]; });
  });
}

/** Fürstenburg auf schrägem Steinsockel. */
export function fuerstenburg(s: Szene, x: number, y: number, z: number, g = 1): void {
  s.mit({ x, y, z, s: g }, () => {
    s.stoff(BASALT).kasten(0, 0, 92, 60, -14, 12, 7);
    for (const [bx, bz, b, t, u, h] of [[0, -4, 54, 34, 12, 19], [0, -4, 41, 26, 37, 17], [0, -4, 29, 19, 60, 15]]) {
      s.stoff(PUTZ).kasten(bx, bz, b, t, u, u + h);
      s.stoff(TUER).kasten(bx, bz, b + 0.6, t + 0.6, u, u + 4.4);
      s.stoff(LICHT);
      for (let i = -2; i <= 2; i++) s.kasten(bx + (i * b) / 5.6, bz + t / 2, 2.4, 0.9, u + 7, u + 12.5);
      s.stoff(ZIEGELGRAU, u).walm(bx, bz, b + 11, t + 11, u + h - 1, 7, 0.62, 1);
    }
    s.stoff(ZIEGELGRAU, 9).giebel(0, -4, 24, 16, 80, 11, 2.5);
    s.stoff(GOLDSTOFF).ballen(-14, 92, -4, 1.8, 3.4, 3, 0.05, 7).ballen(14, 92, -4, 1.8, 3.4, 4, 0.05, 7);
    for (const q of [-1, 1]) {
      s.stoff(PUTZ).kasten(q * 34, 16, 17, 15, 12, 28);
      s.stoff(ZIEGELGRAU, q).walm(q * 34, 16, 24, 22, 27, 9, 0.12, 1);
      s.stoff(LICHT).kasten(q * 34, 23.6, 3, 0.9, 16, 21);
    }
    s.stoff(PUTZ).kasten(0, 26, 52, 2.6, 6, 16);
    s.stoff(ZIEGELGRAU).giebel(0, 26, 52, 4, 16, 3, 1);
  });
}

const KALK: Stoff = ([x, y, z], _n, keim) => {
  const lage = 3.1, reihe = Math.floor(y / lage), fuge = ((y / lage) % 1) < 0.16 ? 0.5 : 0, block = fbm(Math.floor((x + z) / 6 + (reihe % 2) * 0.5) * 3.3, reihe * 4.7, 1, 6);
  return { f: mix3(hex('#f0cf92'), hex('#a87c4a'), klemme(fuge + (block - 0.4) * 0.7 + (fbm(x / 13 + keim, y / 13 + z / 13, 2, 3) - 0.5) * 0.4)) };
};
const SANDSTEIN = mauerstoff('#e6c590', '#a07848', 3), BUNT: Stoff = ([, y]) => ({ f: Math.floor(y / 1.8) % 2 ? hex('#2f6f9c') : hex('#e8b84c') });

/** Stufig verwitterte Pyramide mit goldener Spitze. */
export function pyramide(s: Szene, x: number, y: number, z: number, b: number, h: number): void {
  s.mit({ x, y, z, dreh: 0.62 }, () => {
    s.stoff(KALK, x).walm(0, 0, b, b, -4, h * 0.86 + 4, 0.14);
    s.stoff(GOLDSTOFF).walm(0, 0, b * 0.15, b * 0.15, h * 0.86, h * 0.14, 0.02);
  });
}

/** Tempel mit Pylonen, Säulenhof und sitzenden Königen. */
export function tempel(s: Szene, x: number, y: number, z: number, g = 1): void {
  s.mit({ x, y, z, s: g }, () => {
    s.stoff(SANDSTEIN, 1).kasten(0, -22, 62, 50, -10, 3).kasten(0, -36, 50, 20, 3, 21);
    for (const q of [-1, 1]) {
      s.stoff(SANDSTEIN, q).kasten(q * 19, 6, 25, 9, -10, 33, 2.2);
      s.stoff(BUNT).kasten(q * 19, 6, 22.6, 6.6, 33, 36.6);
      s.stoff(SANDSTEIN, 4);
      for (let i = 0; i < 4; i++) s.rund(q * 21, -4 - i * 7, [[3, 2.3], [18, 2.1], [20, 3.2], [22, 3.2]], 10);
      s.kasten(q * 21, -14, 5.4, 26, 22, 25);
      s.kasten(q * 15, 15, 7, 7, -8, 7).kasten(q * 15, 13.4, 6, 4, 7, 16).ballen(q * 15, 19, 14, 2.8, 3.2, 5, 0.05, 8);
      s.stoff(BUNT).kasten(q * 15, 12.8, 5.6, 2.6, 17, 21.4);
      s.stoff(ROT).stab([q * 8, 0, 12], [q * 8, 45, 11], 0.6).flaeche(5, 1, (u, v) => [q * 8 + u * 9, 44 - v * 5 * (1 - u * 0.7) - u, 11 + Math.sin(u * 6)]);
    }
    s.stoff(LICHT).kasten(0, 5.6, 7, 6, -4, 15);
  });
}

export function obelisk(s: Szene, x: number, y: number, z: number, h: number): void {
  s.stoff(SANDSTEIN, x).kasten(x, z, 7, 7, y - 5, y + 2).kasten(x, z, 4.4, 4.4, y + 2, y + h, 0.9);
  s.stoff(GOLDSTOFF).mit({ x, y: y + h, z }, () => { s.walm(0, 0, 2.8, 2.8, 0, 4, 0.05); });
}

const FINDLING: Stoff = ([x, y, z], n, keim) => ({ f: mix3(hex('#5f6066'), hex('#b5b0a4'), klemme(fbm(x / 5 + keim, (y + z) / 7, 3, 8) * 1.2 - 0.1 + n[1] * 0.2)) });

/** Steinkreis mit Decksteinen und Altarstein. */
export function steinkreis(s: Szene, x: number, y: number, z: number, r: number, n = 12): void {
  s.mit({ x, y, z }, () => {
    for (let i = 0; i < n; i++) {
      const w = (i / n) * 6.28318, da = i % 5 !== 3;
      s.mit({ x: Math.cos(w) * r, z: Math.sin(w) * r, dreh: -w + Math.PI / 2, kipp: da ? 0 : 0.12 }, () => { s.stoff(FINDLING, i).kasten(0, 0, 7.4, 4.4, -5, da ? 21 : 15, 0.5); });
      if (da && (i + 1) % 5 !== 3) { const v = ((i + 0.5) / n) * 6.28318; s.mit({ x: Math.cos(v) * r * 0.97, z: Math.sin(v) * r * 0.97, dreh: -v + Math.PI / 2 }, () => { s.stoff(FINDLING, i + 40).kasten(0, 0, (6.28318 * r) / n + 3, 5, 21, 25, 0.5); }); }
    }
    for (const q of [-1, 1]) s.stoff(FINDLING, q + 70).kasten(q * 6, -r * 0.25, 5.4, 4.6, -5, 26, 0.5);
    s.kasten(0, -r * 0.25, 20, 5.4, 26, 30, 0.5).kasten(0, r * 0.35, 12, 5, -3, 3.4, 0.5);
    s.stoff(LICHT).ballen(0, 5, r * 0.35, 2.2, 3, 6, 0.1, 7);
  });
}

/** Alter Rundturm aus Feldstein, oben offen, daneben Heidehütten. */
export function rundturm(s: Szene, x: number, y: number, z: number, g = 1): void {
  s.mit({ x, y, z, s: g }, () => {
    s.stoff(BASALT, 3).rund(0, 0, [[-8, 17], [4, 15.6], [20, 12.4], [34, 12]], 18).rund(0, 0, [[34, 12], [35, 9], [22, 9]], 18);
    s.stoff(TUER).kasten(0, 14.6, 4, 3, -2, 7);
    s.stoff(LICHT).kasten(-6, 11, 1.8, 2, 17, 20).kasten(5, 11.6, 1.8, 2, 23, 26);
    s.stoff(WEISSTUCH).stab([4, 30, -4], [4, 50, -4], 0.6).stoff(ROT).flaeche(6, 1, (u, v) => [4 + u * 13, 49 - v * 6 * (1 - u * 0.6) - u, -4 + Math.sin(u * 6)]);
  });
}
