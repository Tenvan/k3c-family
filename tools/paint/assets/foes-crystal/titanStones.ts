// Splitter-Titan: der Schliff seiner Steine, jeder in den eigenen Achsen.
import { brocken, platte, prisma, type Stein } from './bossCut';
import type { Teil } from './titanPose';

/** Dornen wachsen nach oben: Fuß bei 0, Spitze bei -länge. */
const dorn = (lang: number, r: number, seed: number): Stein => prisma({ von: -lang * 0.42, bis: 34, r0: [r, r * 0.86], r1: [r * 0.66, r * 0.6], spitze: [lang * 0.58, 20], seed, versatz: 0.3 });
export const STEINE: Record<Teil, Stein> = {
  kern: prisma({ von: -34, bis: 34, r0: [58, 48], r1: [58, 48], spitze: [96, 104], seed: 3, n: 6, versatz: 0.2 }),
  brustN: platte({ umriss: [[-140, -150], [10, -222], [112, -150], [96, 40], [6, 206], [-116, 130], [-176, -10]], grat: [-20, -40, 128], kuppe: 0.2, seed: 11 }),
  brustF: platte({ umriss: [[-84, -176], [60, -166], [128, -50], [100, 92], [-26, 186], [-74, 60]], grat: [26, -34, 100], kuppe: 0.2, seed: 12 }),
  ruecken: brocken([246, 196, 170], 17, 13), nacken: prisma({ von: -90, bis: 90, r0: [96, 84], r1: [70, 66], spitze: [0, 0], seed: 14 }),
  dorn1: dorn(330, 66, 15), dorn2: dorn(440, 78, 16), dorn3: dorn(300, 60, 17),
  schulterN: platte({ umriss: [[-226, 30], [-196, -110], [-40, -196], [126, -150], [196, -6], [110, 116], [-96, 140]], grat: [-66, -78, 168], kuppe: 0.34, seed: 18 }),
  schulterF: brocken([152, 134, 120], 14, 19),
  oberarmN: prisma({ von: -96, bis: 96, r0: [74, 66], r1: [58, 54], spitze: [36, 0], seed: 20 }), oberarmF: prisma({ von: -96, bis: 96, r0: [66, 60], r1: [52, 50], spitze: [30, 0], seed: 21 }),
  unterarmN: prisma({ von: -120, bis: 104, r0: [62, 58], r1: [112, 96], spitze: [54, 0], seed: 22 }), unterarmF: prisma({ von: -120, bis: 100, r0: [56, 52], r1: [98, 86], spitze: [50, 0], seed: 23 }),
  handN: brocken([98, 66, 72], 13, 24), handF: brocken([88, 60, 66], 13, 25),
  schaedel: platte({ umriss: [[-128, 26], [-116, -66], [-30, -122], [84, -96], [168, -22], [184, 18], [92, 66], [-60, 80]], grat: [20, -26, 104], kuppe: 0.15, seed: 26, achse: [1, 0.15, 0] }),
  braue: platte({ umriss: [[-150, 6], [-60, -34], [72, -30], [156, 14], [60, 26], [-60, 28]], grat: [0, -6, 70], seed: 27, achse: [1, 0.2, 0] }),
  kiefer: platte({ umriss: [[-104, -18], [50, -26], [122, -4], [70, 38], [-46, 46]], grat: [0, 4, 74], seed: 28, achse: [1, 0, 0] }),
  horn1: dorn(190, 34, 29), horn2: dorn(250, 40, 30), horn3: dorn(210, 36, 31),
  zapfen1: prisma({ von: -92, bis: 84, r0: [138, 112], r1: [104, 90], spitze: [44, 24], seed: 32, n: 7 }), zapfen2: prisma({ von: -78, bis: 70, r0: [92, 80], r1: [66, 60], spitze: [22, 26], seed: 33 }), zapfen3: prisma({ von: -92, bis: -40, r0: [44, 40], r1: [58, 52], spitze: [20, 196], seed: 34, versatz: 0.2 }),
};
export const SPLITTERSTEIN = prisma({ von: -52, bis: 20, r0: [24, 22], r1: [34, 30], spitze: [84, 46], seed: 40, versatz: 0.2 });
/** Der gesammelte Wurfsplitter, Spitze nach unten in der eigenen Achse. */
export const WURF = prisma({ von: -90, bis: 60, r0: [38, 34], r1: [58, 50], spitze: [76, 190], seed: 41, versatz: 0.15 });
export const KLAUE = prisma({ von: -30, bis: 30, r0: [21, 20], r1: [26, 24], spitze: [16, 74], seed: 42, versatz: 0.2 });
