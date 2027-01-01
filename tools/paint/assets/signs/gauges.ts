// Balken der Tafel am Gatter: Riemen auf Leder oder Gussrinne aus Eisen, je 160 Punkte lang und um die Mitte gemalt. Das Spiel streckt und
// beschneidet sie: matt bis zum eigenen Tier, was darüber hinausgeht, leuchtet.
import { glied, hex, klemme, mix3, type Bewegung, type Ebenen } from '../../core';
import { fleck, ton } from './kit';
import { stueckchen } from './light';
import { hufeisen } from './shoe';

const L = 80;
const rinne = (eisen: boolean): Ebenen => stueckchen(2 * L + 24, 14, 14, (b) => {
  b.form(glied([[-L, 0, 9.4], [L, 0, 9.4]]), { f: eisen ? hex('#17120f') : fleck(ton('#4a3324', '#26180f', '#6d5236'), 4, 9), rund: eisen ? 3 : 4, flach: eisen ? -1 : 1, ao: 0.6, aoR: 4, win: 0 });
  if (!eisen) for (const y of [-6.4, 6.4]) for (let x = 4 - L; x < L - 4; x += 8) b.strich([[x, y, 0.7], [x + 4.6, y, 0.7]], hex('#a58c64'));
});
const matt = (eisen: boolean): Ebenen => stueckchen(2 * L + 24, 14, 14, (b) => {
  b.form(glied([[2 - L, 0, 4.6], [L - 2, 0, 4.6]]), { f: eisen ? fleck(ton('#7b7f88', '#4b4e56', '#a9afba'), 6, 9) : fleck(ton('#a8977a', '#73664f', '#cdbd9c'), 5, 6), rund: 3.4, ao: 0.5, aoR: 3, glanz: eisen ? 0.6 : 0.2, win: 0.6 });
});
const hell = (): Ebenen => stueckchen(2 * L + 24, 14, 14, (b) => {
  b.form(glied([[2 - L, 0, 5.4], [L - 2, 0, 5.4]]), { f: (x, y) => mix3(hex('#ffb937'), hex('#fff4be'), klemme(0.5 + 0.5 * Math.sin((x + y * 1.4) * 1.1) - y * 0.08)), rund: 4, ao: 0.4, aoR: 3, glanz: 0.9, win: 0.6 });
});
const still = (male: () => Ebenen): Bewegung => ({ frames: 1, fps: 1, male });
export const balken = (eisen: boolean): Record<string, Bewegung> => ({
  rinne: still(() => rinne(eisen)), riemen: still(() => matt(eisen)), 'riemen-hell': still(hell),
  hufeisen: still(() => stueckchen(40, 20, 20, (b) => { hufeisen(b, 0, 0, 12); })),
});
