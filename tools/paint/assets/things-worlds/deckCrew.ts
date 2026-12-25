// Truppen an Deck des Schiffs: die vier Kämpferarten sitzen mit angezogenem Knie auf den Planken und atmen. Köpfe, Helme, Schild und Schwert
// kommen aus der Gruppe folk; gemalt wird in deren Vorbildmaßen (960 Einheiten = stehender Mensch), Fußpunkt ist die Decklinie.
import { type Blatt, glied, hex, kurve, type Gl, type RGB, type Stueck } from '../../core';
import { haube, helm, schild, schwert, STAHL, ZIER, KETTE, type Helm, type Schildart } from '../folk/armor';
import { type Farbe, falten, geflecht, HAUT, LEDER, type Paar, STIEFEL, stoff } from '../folk/cloth';
import { freiesBild, MENSCH } from '../folk/figure';
import { welle } from '../folk/gait';
import { gesicht, kapuze, kragen } from '../folk/head';
import { F, G, type Abb, type Gerippe } from '../folk/pose';

/** Etwas kleiner als am Boden: Auf 4,4 Units Deck sitzen bis zu zehn. */
const FAKTOR = MENSCH * 0.8;
const BILDER = 12;

interface Rock { leib: Farbe | Paar; schoss: Paar; aermel: Farbe | Paar; hose: Farbe | Paar; stiefel: RGB; band: RGB; glanz?: number }
interface Art {
  rock: Rock; umhang?: Paar; kapuze?: Paar; helm?: Omit<Helm, 'weh'>; schild?: Schildart; schwert?: RGB; bogen?: [Paar, RGB]; federn?: [RGB, RGB]; platte?: [Paar, RGB];
}
const mal = (f: Farbe | Paar, s: number, seed: number): Farbe => (typeof f === 'function' ? f : stoff(f, s, seed));

/** Bein mit Knie: Hüfte, Knie, Ferse in Blattmaßen. */
function bein(b: Blatt, r: Rock, [hx, hy]: [number, number], [kx, ky]: [number, number], [fx, fy]: [number, number], lk: number): void {
  b.form(glied([[hx, hy, 62], [(hx + kx) / 2, (hy + ky) / 2 - 8, 56], [kx, ky, 44], [(kx + fx) / 2 + 6, (ky + fy) / 2, 36], [fx, fy - 24, 28]]), { f: mal(r.hose, 44, 6), rund: 32, lk, ao: 0.5, win: 1.1, glanz: r.glanz ?? 0 });
  b.form(glied([[(kx + fx * 2) / 3 + 3, (ky + fy * 2) / 3, 37], [fx, fy - 30, 33]]), { f: r.stiefel, rund: 20, lk, ao: 0.3, win: 1.5, glanz: r.glanz ?? 0 });
  b.form(kurve([[fx - 34, fy - 56], [fx + 30, fy - 60], [fx + 44, fy - 32], [fx + 84, fy - 18], [fx + 92, fy, 1], [fx - 38, fy, 1]]), { f: r.stiefel, rund: 18, lk, ao: 0.25, win: 0.3, glanz: r.glanz ?? 0 });
}

function langbogen(b: Blatt, [holz, griff]: [Paar, RGB]): void {
  const p: Gl[] = [[60, -4, 4], [118, -90, 8], [150, -230, 11], [150, -400, 11], [116, -540, 8], [54, -640, 4]];
  b.strich([[60, -4, 2.4], [54, -640, 2.4]], hex('#d8cdb6'), { a: 0.9 });
  b.form(glied(p), { f: stoff(holz, 24, 4), rund: 9, ao: 0.4, win: 1.5, glanz: 0.3 });
  b.strich([[152, -290, 13], [152, -345, 13]], griff, { ao: 0.4, aoR: 6 });
}

/** Köcher auf dem Rücken mit Federn. */
function koecher(b: Blatt, R: Abb, federn: [RGB, RGB]): void {
  for (let i = 0; i < 5; i++) b.strich(G([[338 + i * 13, 300, 5], [312 + i * 15, 196 - (i % 2) * 16, 11], [306 + i * 15, 168 - (i % 2) * 16, 3]], R), federn[i % 2], { rund: 6, ao: 0.3, aoR: 5 });
  b.form(glied(G([[356, 286, 34], [396, 470, 27]], R)), { f: stoff([hex('#7a4f34'), hex('#3a2418')], 30, 3), rund: 22, ao: 0.5, win: 1.3 });
}

function rumpf(b: Blatt, a: Art, R: Abb): void {
  const r = a.rock;
  if (a.umhang) b.form(kurve([...F([[360, 262], [452, 256], [430, 420], [392, 560]], R), [-86, 0, 1], [-176, 0, 1], [-190, -110], ...F([[300, 420], [322, 320]], R)]), { f: stoff(a.umhang, 50, 8, R(380, 300)), rund: 44, ao: 0.5, win: 1.4 });
  if (a.umhang) falten(b, [[[370, 300, 8], [330, 460, 15], [312, 620, 15]], [[340, 330, 8], [300, 480, 13], [282, 630, 13]]], R, 0.9, 14);
  b.form(kurve([...F([[368, 270], [440, 250], [508, 276], [526, 370], [512, 480], [520, 566]], R), [60, -58], [-20, -24], [-110, -14], [-126, -70], ...F([[350, 470], [346, 350]], R)]), { f: mal(r.leib, 44, 4), rund: 52, ao: 0.5, win: 1.5, glanz: r.glanz ?? 0 });
  b.form(kurve([...F([[352, 500], [518, 494], [536, 570]], R), [96, -112], [40, -50], [-60, -4], [-134, -4], [-132, -80]]), { f: stoff(r.schoss, 46, 9, R(430, 540)), rund: 34, ao: 0.45, win: 1.2 });
  falten(b, [[[400, 540, 8], [390, 620, 13]], [[450, 540, 8], [470, 600, 12]], [[490, 535, 7], [530, 575, 10]]], R, 0.8, 11);
  b.strich(G([[350, 498, 12], [430, 510, 13], [520, 494, 12]], R), r.band, { ao: 0.4, aoR: 6, glanz: 0.3 });
  if (a.platte) b.form(kurve(F([[378, 286], [450, 268], [512, 296], [522, 372], [500, 446], [430, 458], [368, 430], [360, 350]], R)), { f: stoff(a.platte[0], 34, 7), rund: 40, ao: 0.4, win: 1.2, glanz: 0.6 }).strich(G([[366, 432, 7], [430, 459, 7], [500, 446, 7], [521, 376, 6]], R), a.platte[1], { glanz: 0.8 });
}

/** Naher Arm: Schulter, Ellbogen auf dem Oberschenkel, Hand vor dem Knie. */
function arm(b: Blatt, a: Art, R: Abb, hand: [number, number]): void {
  const s = R(428, 330), e: [number, number] = [s[0] + 34, s[1] + 128], r = a.rock;
  b.form(glied([[...s, 44], [(s[0] + e[0]) / 2 - 4, (s[1] + e[1]) / 2, 39], [...e, 32]]), { f: mal(r.aermel, 34, 7), rund: 26, ao: 0.6, win: 1.2, glanz: r.glanz ?? 0 });
  b.form(glied([[...e, 32], [hand[0] - 10, hand[1] + 4, 23]]), { f: mal(r.aermel, 34, 8), rund: 20, ao: 0.35, win: 0.1, glanz: r.glanz ?? 0 });
  b.form(glied([[hand[0] - 8, hand[1] + 2, 19], [hand[0] + 14, hand[1] + 6, 18], [hand[0] + 26, hand[1] + 14, 10]]), { f: HAUT, rund: 12, ao: 0.4 });
  if (a.platte) b.form(kurve([[s[0] - 52, s[1] + 26], [s[0] - 44, s[1] - 30], [s[0] + 6, s[1] - 52], [s[0] + 50, s[1] - 22], [s[0] + 48, s[1] + 30], [s[0], s[1] + 50]]), { f: stoff(a.platte[0], 26, 5), rund: 28, ao: 0.6, glanz: 0.6 }).strich([[s[0] - 52, s[1] + 30, 7], [s[0], s[1] + 52, 7], [s[0] + 48, s[1] + 32, 7]], a.platte[1], { glanz: 0.8 });
}

/** Ein Sitzender in Phase t: ein Atemzug je Umlauf, der Kopf folgt mit einem kleinen Nicken. */
function sitzt(b: Blatt, a: Art, t: number): void {
  const atem = welle(t, 1, 0.3), nick = 0.035 * welle(t, 1, 0.62), hebt = (y: number) => Math.max(0, Math.min(1, (560 - y) / 300));
  const R: Abb = (x, y) => [x - 492 + (560 - y) * 0.06 - 1.5 * atem * hebt(y), y - 640 - 6 * atem * hebt(y)];
  const [nx, ny] = R(440, 250), K: Abb = (x, y) => { const dx = x - 440, dy = y - 250, w = 0.05 + nick; return [nx + dx - dy * w, ny + dy + dx * w]; };
  if (a.federn) koecher(b, R, a.federn);
  bein(b, a.rock, [-40, -70], [128, -200], [196, 0], 0.55);
  if (a.schwert) schwert(b, [156, -330], 176, a.schwert, 0.9);
  if (a.bogen) langbogen(b, a.bogen);
  rumpf(b, a, R);
  bein(b, a.rock, [-56, -62], [84, -226], [118, 0], 1);
  const g = { kopf: K, rumpf: R, h: { weh: 2 * nick * 30 } } as unknown as Gerippe;
  if (a.kapuze) {
    kragen(b, R, a.kapuze);
    gesicht(b, K, { bart: 0.5 });
    if (!a.helm) kapuze(b, K, a.kapuze, 6 * atem);
  } else haube(b, g);
  if (a.helm) helm(b, K, { ...a.helm, weh: 6 * welle(t, 1, 0.1) });
  if (a.schild) schild(b, [176, -146], 0.1, a.schild);
  arm(b, a, R, a.schild ? [104, -262] : a.bogen ? [128, -316] : [96, -250]);
}

const KETTENHEMD = geflecht(KETTE), WEINROT: Paar = [hex('#a83a42'), hex('#4c1820')], TANNE: Paar = [hex('#2f7a4c'), hex('#153626')], GRUEN: Paar = [hex('#4f6a46'), hex('#26332c')], BLANK: Paar = [hex('#c6d0d8'), hex('#66727f')];
/** Kleidung wie bei den stehenden Truppen (folk/archer, warrior, elite). */
const ARTEN: Record<string, Art> = {
  archer: { rock: { leib: [hex('#6a4a36'), hex('#33231d')], schoss: [hex('#6a4a36'), hex('#33231d')], aermel: [hex('#6a4a36'), hex('#33231d')], hose: [hex('#5d4c3c'), hex('#352a25')], stiefel: hex('#3a261c'), band: hex('#2a1c17') }, umhang: GRUEN, kapuze: GRUEN, bogen: [[hex('#9a6c3e'), hex('#4c321f')], LEDER], federn: [hex('#a5483a'), hex('#d8cdb6')] },
  warrior: { rock: { leib: [hex('#34569c'), hex('#1b2d5c')], schoss: [hex('#34569c'), hex('#1b2d5c')], aermel: KETTENHEMD, hose: KETTENHEMD, stiefel: STIEFEL, band: hex('#6d5a3c'), glanz: 0.15 }, helm: { stahl: STAHL, band: hex('#6d5a3c') }, schild: { feld: [hex('#34569c'), hex('#d6c69f')], rand: [hex('#9aa4ae'), hex('#4c545f')], buckel: hex('#c89a45') }, schwert: hex('#b98f45') },
  eliteArcher: { rock: { leib: [hex('#2c5f42'), hex('#152c22')], schoss: [hex('#2c5f42'), hex('#152c22')], aermel: KETTENHEMD, hose: KETTENHEMD, stiefel: hex('#8b96a1'), band: ZIER, glanz: 0.25 }, umhang: TANNE, kapuze: TANNE, helm: { stahl: BLANK, band: ZIER }, bogen: [[hex('#7a3f2c'), hex('#3a1d18')], ZIER], federn: [hex('#e6dcc2'), hex('#2f7a4c')] },
  eliteWarrior: { rock: { leib: WEINROT, schoss: WEINROT, aermel: KETTENHEMD, hose: KETTENHEMD, stiefel: hex('#8b96a1'), band: ZIER, glanz: 0.3 }, umhang: WEINROT, helm: { stahl: BLANK, band: ZIER, busch: WEINROT }, platte: [BLANK, ZIER], schild: { feld: [WEINROT[0], hex('#e2d3a8')], rand: [hex('#e0b558'), hex('#8a6428')], buckel: hex('#f0cf7c'), krone: ZIER }, schwert: ZIER },
};

/** Eine Bewegung je Truppenart; der Name ist die Kennung aus data/troops.json (`CargoEntry::id`). */
export const decktruppen: Stueck = {
  id: 'objekte/fracht-truppe',
  bewegungen: Object.fromEntries(Object.entries(ARTEN).map(([name, a]) => [name, { frames: BILDER, fps: 6, male: (i: number, n: number) => freiesBild((b) => sitzt(b, a, i / n), { faktor: FAKTOR, feld: [-28, -76, 34, 6] }) }])),
};
