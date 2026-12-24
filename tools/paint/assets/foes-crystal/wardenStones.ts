// Kristallherz-Wächter: der Schliff seiner Steine, jeder in den eigenen Achsen.
import { brocken, platte, prisma, type Stein } from './bossCut';
import type { Teil } from './wardenPose';

/** Rückenturm: Fuß bei 0, Spitze bei -lang; am breitesten über der Wurzel, dann eine lange Spitze. */
const turm = (lang: number, r: number, seed: number, anteil = 0.36): Stein => prisma({ von: -lang * anteil, bis: 60, r0: [r, r * 0.86], r1: [r * 0.74, r * 0.66], spitze: [lang * (1 - anteil), 0], seed, versatz: 0.4 });
export const STEINE: Record<Teil, Stein> = {
  rumpf: brocken([392, 346, 250], 23, 71, [0.5, 1, 0]), becken: brocken([270, 158, 170], 15, 72), nacken: prisma({ von: -170, bis: 150, r0: [128, 110], r1: [150, 130], spitze: [0, 0], seed: 73 }),
  turm1: turm(660, 122, 74), turm2: turm(540, 104, 75), turm3: turm(390, 70, 106),
  herz: prisma({ von: -8, bis: 8, r0: [78, 62], r1: [78, 62], spitze: [164, 196], seed: 103, n: 5, versatz: 0.15 }),
  plO: platte({ umriss: [[-206, 6], [-120, -92], [70, -110], [196, -30], [150, 60], [20, 118], [-110, 86]], grat: [-10, -10, 96], kuppe: 0.2, seed: 78 }),
  plU: platte({ umriss: [[-190, -40], [-60, -76], [40, -110], [150, -44], [120, 70], [-10, 130], [-140, 70]], grat: [-40, 16, 92], kuppe: 0.2, seed: 79 }),
  plV: platte({ umriss: [[-82, -10], [-40, -150], [70, -150], [120, -10], [72, 140], [-30, 160]], grat: [26, -10, 96], kuppe: 0.25, seed: 80 }),
  plH: platte({ umriss: [[-236, -60], [-110, -170], [70, -140], [130, 0], [84, 150], [-90, 196], [-220, 90]], grat: [-70, -20, 128], kuppe: 0.2, seed: 81 }),
  schulterN: brocken([262, 214, 220], 17, 82, [1, 0.4, 0]), schulterF: brocken([170, 160, 140], 14, 83),
  oberarmN: prisma({ von: -150, bis: 150, r0: [122, 108], r1: [100, 92], spitze: [40, 0], seed: 84 }), oberarmF: prisma({ von: -190, bis: 190, r0: [124, 108], r1: [104, 94], spitze: [40, 0], seed: 85 }),
  unterarmN: prisma({ von: -160, bis: 140, r0: [96, 88], r1: [146, 126], spitze: [56, 0], seed: 86 }), unterarmF: prisma({ von: -250, bis: 230, r0: [98, 90], r1: [150, 130], spitze: [70, 0], seed: 87 }),
  faustN: brocken([156, 86, 126], 15, 88), faustF: brocken([170, 90, 132], 15, 89),
  schenkelN: prisma({ von: -150, bis: 150, r0: [150, 130], r1: [122, 110], spitze: [30, 0], seed: 90 }), schenkelF: prisma({ von: -150, bis: 150, r0: [140, 124], r1: [114, 104], spitze: [30, 0], seed: 91 }),
  wadeN: prisma({ von: -150, bis: 116, r0: [110, 100], r1: [148, 130], spitze: [52, 0], seed: 92 }), wadeF: prisma({ von: -150, bis: 98, r0: [104, 94], r1: [140, 124], spitze: [48, 0], seed: 93 }),
  fussN: platte({ umriss: [[-196, 50], [-150, -40], [40, -56], [186, 0], [214, 50]], grat: [10, 0, 110], kuppe: 0.2, seed: 94, achse: [1, 0, 0] }), fussF: platte({ umriss: [[-184, 50], [-146, -36], [36, -50], [170, 0], [196, 50]], grat: [6, 0, 100], kuppe: 0.2, seed: 95, achse: [1, 0, 0] }),
  schaedel: platte({ umriss: [[258, 60], [206, -34], [54, -136], [-112, -104], [-186, 24], [-96, 124], [120, 116]], grat: [16, -20, 150], kuppe: 0.18, seed: 96, achse: [1, 0.1, 0] }),
  braue: platte({ umriss: [[-190, -10], [-70, -52], [90, -44], [218, 22], [80, 34], [-80, 30]], grat: [0, -6, 90], seed: 97, achse: [1, 0.15, 0] }),
  kiefer: platte({ umriss: [[-150, -34], [80, -40], [186, -12], [104, 52], [-60, 74]], grat: [0, 4, 100], seed: 98, achse: [1, 0, 0] }),
  kamm1: turm(280, 48, 99), kamm2: turm(370, 56, 100), kamm3: turm(330, 48, 107),
};
/** Finger: Grundglied und Kralle, Achse zur Fingerspitze hin; der Daumen ist ein Grundglied für sich. */
export const FINGER = prisma({ von: -46, bis: 34, r0: [40, 38], r1: [36, 33], spitze: [16, 26], seed: 102, versatz: 0.2 });
export const KRALLE = prisma({ von: -26, bis: 14, r0: [31, 29], r1: [30, 27], spitze: [12, 62], seed: 108, versatz: 0.2 });
