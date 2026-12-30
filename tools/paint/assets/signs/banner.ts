// Teile der Tafel, die aus dem Schild aufklappt: Querholz mit Knauf, Rolle, Mast, Hülse, Zweig und Zinnen. Das Spiel setzt sie zusammen
// (`hud/board`), die Schrift schreibt es selbst. Maße in Punkten bei 1080p. Querholz und
// Rolle gibt es einmal: In der flachen Fassung staucht das Spiel ihre Mitte (`hud/drawboard.rs`, `Wide`).
import { fbm, glied, hash2, hex, kurve, type Bewegung, type Ebenen, type Gl, type Stueck } from '../../core';
import { EISEN, GOLD, HOLZ, KRISTALL, KUPFER, STEIN, stimme, type Ton } from '../shared/build/materials';
import { behang } from './cloth';
import { balken } from './gauges';
import { fleck, niete, Schildblatt, ton } from './kit';
import { backen, blatt, DICHTE, stueckchen } from './light';

/** Tuch der vollen Fassung (ein Bild) und der flachen für die halbe Bildhöhe. */
const VOLL = [928, 226] as const, FLACH = [846, 139] as const;

/** Querholz der Standarte mit geschnitzten Enden und Wicklungen, Mitte (0, 0). Der Mast greift irgendwo an, darum liegt sein Knauf in einem eigenen Bild. */
function querholz(W: number): Ebenen {
  const b = blatt(W, 30, 60, 20), w = W / 2 + 14;
  b.form(glied([[-w, 0, 6.2], [-w * 0.4, 0.8, 7], [w * 0.5, -0.5, 6.8], [w, 0, 6.2]]), { f: (x, y) => stimme(HOLZ, (fbm(x / 40, y / 2.6, 3, 6) - 0.5) * 2.2), rund: 6, ao: 0.5, aoR: 5, win: 0 });
  for (const s of [-1, 1]) {
    b.form(kurve([[s * w, -7, 1], [s * (w + 8), -9.4], [s * (w + 20), -3], [s * (w + 27), 0, 1], [s * (w + 20), 3.6], [s * (w + 8), 9.4], [s * w, 7, 1]]), { f: fleck(GOLD, 4, 5), rund: 6, glanz: 0.9, ao: 0.4, aoR: 3 });
    for (const q of [0, 6, 12]) b.wulst(glied([[s * (w + 3 + q), -8 + q * 0.3, 0.7], [s * (w + 7 + q), 0, 0.9], [s * (w + 3 + q), 8 - q * 0.3, 0.7]]), -1, 1, -0.4);
    b.form(glied([[s * (w - 3), -7.6, 2.2], [s * (w - 2), 0, 2.6], [s * (w - 3), 7.6, 2.2]]), { f: stimme(GOLD, -0.1), rund: 2, glanz: 0.8, ao: 0.5, aoR: 2 });
  }
  for (let i = 0; i < Math.round(W / 74); i++) { const x = -W / 2 + 37 + i * 74; b.strich([[x - 2, -7.6, 1.8], [x + 1.4, 0, 2.3], [x - 2, 8, 1.8]], hex('#d8b56a'), { ao: 0.5, aoR: 2, rund: 1.8 }); b.strich([[x + 3, -7.2, 1.6], [x + 6, 0, 2], [x + 3, 8, 1.6]], hex('#a9853f'), { ao: 0.5, aoR: 2, rund: 1.6 }); }
  return backen(b);
}
/** Knauf über dem Mast, Ursprung = Achse des Querholzes; nur in der vollen Fassung. Die Kordeln spannt das Spiel. */
const knauf = (): Ebenen => stueckchen(30, 40, 4, (b) => {
  b.form(kurve([[-7, -9, 1], [-5, -21, 1], [5, -21, 1], [7, -9, 1]]), { f: (x, y) => stimme(HOLZ, (fbm(x / 2.6, y / 30, 3, 9) - 0.5) * 2), rund: 4, ao: 0.4 });
  b.form(kurve([[-8, -20, 1], [-6, -27], [0, -37, 1], [6, -27], [8, -20, 1]]), { f: fleck(GOLD, 7, 4), rund: 5, glanz: 1, ao: 0.4 });
});
/** Schlaufe, mit der eine Kordel am Querholz endet. */
const schlinge = (): Ebenen => stueckchen(16, 12, 12, (b) => { b.strich([[-2.6, -7.4, 1.8], [1, 0, 2.2], [-2.6, 8, 1.8]], hex('#e0bd72'), { ao: 0.5, aoR: 2, rund: 1.8 }); });
/** Rolle am unteren Ende, solange das Tuch noch nicht ganz hängt; das Spiel staucht sie auf ihre Dicke. */
function wickel(W: number, r: number): Ebenen {
  const b = blatt(W, 40, 40, 10), w = W / 2;
  b.form(glied([[-w - 4, 0, r], [0, 0.6, r * 1.03], [w + 4, 0, r]]), { f: fleck(ton('#cdb88e', '#8a7350', '#f0e2bf'), 4, 12), rund: r * 0.95, ao: 0.6, aoR: 8, win: 0 });
  b.wulst(glied([[-w, -r * 0.3, 0.8], [w, -r * 0.35, 0.8]]), -0.8, 1.2, -0.3);
  for (const s of [-1, 1]) niete(b, s * (w + 5), 0, r * 0.55, GOLD.g, 0.9);
  return backen(b);
}
/** Mast von der Standarte hinunter zum Schild, Ursprung = Achse des Querholzes; das Spiel zeigt davon nur so viel, wie herausgefahren ist. */
function mast(h: number): Ebenen {
  const b = new Schildblatt(40, 10, h + 10, 2.4 * DICHTE);
  b.form(glied([[0, -4, 3.8], [0.8, h / 2, 4], [0, h + 4, 4.2]]), { f: (x, y) => stimme(HOLZ, (fbm(x / 2.6 + 3, y / 34, 3, 3) - 0.5) * 2.1), rund: 3.4, ao: 0, win: 1.57 });
  for (let i = 0; i * 5 < h - 10; i++) if (i % 9 < 3) b.strich([[-4.2, 8 + i * 5, 1.3], [0, 10 + i * 5, 1.6], [4.2, 7 + i * 5, 1.3]], hex('#c9a45c'), { ao: 0.4, aoR: 2 });
  return backen(b);
}
/** Gestickter Zweig als Trennung zwischen heute und danach; er wächst nach oben. */
function zweig(h: number): Ebenen {
  return stueckchen(60, h + 14, 8, (b) => {
    const st: Gl[] = []; for (let i = 0; i <= 8; i++) { const u = i / 8; st.push([Math.sin(u * 7.2) * 2.6, -h * u, 1.9 - 1.1 * u]); }
    b.form(glied(st, 3), { f: stimme(GOLD, -0.35), rund: 1.3, glanz: 0.5, ao: 0.4, aoR: 2 });
    const n = Math.round(h / 13);
    for (let i = 0; i < n; i++) {
      const u = (i + 0.7) / (n + 0.4), x = Math.sin(u * 7.2) * 2.6, y = -h * u, s = i % 2 ? 1 : -1, l = (17 - 7 * u) * (0.9 + 0.2 * hash2(i, 4)), w = 0.62 + 0.2 * hash2(i, 9), c = Math.cos(w) * s, q = -Math.sin(w), d = l * 0.27;
      b.form(kurve([[x, y, 1], [x + c * l * 0.45 - q * d * s, y + q * l * 0.45 + c * d * s], [x + c * l, y + q * l, 1], [x + c * l * 0.5 + q * d * s, y + q * l * 0.5 - c * d * s]]), { f: stimme(GOLD, 0.35 - 0.5 * hash2(i, 2)), rund: 1.6, glanz: 0.6, ao: 0.4, aoR: 2 });
    }
    b.form(kurve([[-3.2, -h + 2, 1], [-2.4, -h - 5], [0, -h - 10, 1], [2.4, -h - 5], [3.2, -h + 2, 1]]), { f: stimme(GOLD, 0.5), rund: 1.6, glanz: 0.8, ao: 0.3, aoR: 2 });
  });
}
/** Hülse am Fuß des Masts: Aus ihr fährt er aus dem Schild heraus. Mitte (0, 0) = Oberkante des Schilds. */
const huelse = (): Ebenen => stueckchen(40, 26, 16, (b) => {
  b.form([[-6, -10], [6, -10], [6.8, 5], [-6.8, 5]], { f: fleck(HOLZ, 5, 4), rund: 3, ao: 0.6, aoR: 4 });
  for (const y of [-7.4, -3.6, 0.2]) b.strich([[-7.4, y, 1.8], [0, y + 1.4, 2.1], [7.4, y - 0.4, 1.8]], hex('#d8b56a'), { ao: 0.5, aoR: 2, rund: 1.6 });
});

/** Baustoffe der fünf Stufen: Holz, Stein, Kupfer, Eisen, Kristall. */
const STOFFE: Ton[] = [ton('#a57a4c', '#6b4a2e', '#cfa36c'), STEIN, KUPFER, EISEN, KRISTALL];
const UMRISS: [number, number][] = [[-15, 2], [-15, -17], [-11, -17], [-11, -27], [11, -27], [11, -17], [15, -17], [15, 2]];
/** Zinne einer erreichten Stufe aus deren Baustoff, Fuß bei (0, 0). */
const zinne = (stufe: number): Ebenen => stueckchen(44, 36, 10, (b) => {
  b.form(UMRISS.map(([x, y]): [number, number] => [x * 1.12, y * 1.05 + 0.6]), { f: hex('#0a0d0d'), rund: 2, ao: 0.5, aoR: 4 });
  b.form(UMRISS, { f: fleck(STOFFE[stufe], 3 + stufe, 5), rund: 3, ao: 0, glanz: 0.3 });
  for (const y of [-17, -8]) b.wulst(glied([[-15, y, 0.7], [15, y, 0.7]]), -1, 1, -0.4);
  for (const [x, y] of [[-4, -12], [5, -4], [-6, 0], [1, -22]]) b.wulst(glied([[x, y - 4, 0.6], [x, y + 3, 0.6]]), -0.9, 0.8, -0.35);
});
/** Zinne einer Stufe, die noch fehlt: nur der Umriss. */
const zinneLeer = (): Ebenen => stueckchen(44, 36, 10, (b) => {
  b.form(UMRISS, { f: hex('#0d181b'), rund: 2, flach: -0.8, ao: 0 });
  const q: Gl[] = UMRISS.map(([x, y]) => [x, y, 1.05]);
  b.form(glied([...q, q[0]], 1), { f: hex('#7f9a94'), rund: 1, ao: 0 });
});

const still = (male: () => Ebenen): Bewegung => ({ frames: 1, fps: 1, male });
export const tafeln: Stueck[] = [{
  id: 'anzeige/tafel', masstab: DICHTE,
  bewegungen: {
    tuch: still(() => behang(...VOLL)), 'tuch-flach': still(() => behang(...FLACH, true)),
    holz: still(() => querholz(VOLL[0])), knauf: still(knauf), schlinge: still(schlinge),
    rolle: still(() => wickel(VOLL[0], 12)),
    mast: still(() => mast(560)), huelse: still(huelse),
    zweig: still(() => zweig(VOLL[1] - 56)), 'zweig-flach': still(() => zweig(FLACH[1] - 42)),
    ...Object.fromEntries(STOFFE.map((_t, i) => [`zinne-${i + 1}`, still(() => zinne(i))])), 'zinne-leer': still(zinneLeer), ...balken(false),
  },
}];
