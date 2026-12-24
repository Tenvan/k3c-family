// Die neun Schriftzeichen der Sengoku-Welt (data/worlds/sengoku.json), mit derselben Feder geschrieben: Licht, Schwert, Burg,
// Schatten, Meer, Feuer, Himmel, Weg, Wind. Strichfolgen auf einem Raster von 100 × 100 (y nach unten).

import type { Stroke } from '../nib';
import type { Sign } from './signs';

/** Rasterpunkt → Entwurfseinheiten: Zeichen stehen zwischen Unterlänge und Oberlänge. */
const UNIT = 8;
const TOP = 742;

/** Züge auf dem Raster; dichte Zeichen bekommen eine schmalere Feder. */
function written(w: number, ...paths: string[]): Sign {
  const ink = paths.map((p): Stroke => {
    let i = 0;
    return { d: p.replace(/\d+/g, (n) => String(i++ % 2 ? TOP - Number(n) * UNIT : Number(n) * UNIT)), w, a: 26 };
  });
  return { ink: () => ink, side: [46, 46] };
}

export const KANJI: Record<string, Sign> = {
  光: written(
    0.66, 'M 50 6 L 50 38', 'M 24 14 L 34 31', 'M 78 12 L 66 31', 'M 9 40 L 91 40', 'M 38 42 C 37 62 30 80 9 92',
    'M 60 42 L 60 80 C 60 90 67 90 76 90 C 88 90 90 84 91 72',
  ),
  火: written(0.72, 'M 20 30 L 27 50', 'M 82 26 L 68 48', 'M 50 7 L 50 36 C 49 62 36 82 9 94', 'M 51 44 C 58 64 72 82 93 92'),
  空: written(
    0.6, 'M 50 3 L 50 18', 'M 13 20 L 11 35', 'M 13 20 L 89 20 L 82 34', 'M 38 26 C 36 38 28 46 13 51',
    'M 61 26 L 61 38 C 61 44 66 44 85 43', 'M 23 61 L 79 61', 'M 50 61 L 50 92', 'M 9 93 L 93 93',
  ),
  海: written(
    0.52, 'M 8 13 L 20 22', 'M 4 37 L 16 46', 'M 4 93 C 12 80 18 68 23 56', 'M 43 4 C 39 17 34 26 27 33', 'M 38 17 L 92 17',
    'M 43 34 L 36 81 L 86 81', 'M 43 34 L 85 34 L 80 82 C 79 94 74 95 64 91', 'M 25 57 L 97 57', 'M 63 36 L 58 80',
  ),
  城: written(
    0.54, 'M 5 34 L 35 34', 'M 20 11 L 20 74', 'M 3 79 L 37 67', 'M 43 28 L 94 28', 'M 44 28 C 45 60 42 80 33 95',
    'M 46 50 L 62 50 L 60 74 C 59 81 56 81 51 78', 'M 67 5 C 68 48 76 80 91 91 L 95 76', 'M 87 42 C 81 64 67 84 50 95', 'M 79 9 L 88 20',
  ),
  道: written(
    0.48, 'M 44 3 L 51 14', 'M 77 3 L 68 14', 'M 30 18 L 95 18', 'M 62 18 L 56 30', 'M 42 30 L 42 77', 'M 42 30 L 83 30 L 83 77',
    'M 42 45 L 83 45', 'M 42 60 L 83 60', 'M 42 76 L 83 76', 'M 9 11 L 20 22', 'M 5 38 L 22 38 L 11 57 C 23 60 23 70 19 79',
    'M 3 86 C 16 73 28 85 40 90 C 56 95 76 95 97 94',
  ),
  風: written(
    0.5, 'M 19 9 C 19 50 17 74 5 93', 'M 19 9 L 79 9 C 79 50 80 77 90 89 L 95 75', 'M 65 19 L 34 27', 'M 32 38 L 32 60',
    'M 32 38 L 67 38 L 67 60', 'M 32 60 L 67 60', 'M 49 27 L 49 84', 'M 27 87 L 69 80', 'M 62 70 L 74 87',
  ),
  剣: written(
    0.48, 'M 32 3 C 26 18 16 28 3 36', 'M 32 5 C 38 16 48 26 60 32', 'M 19 33 L 47 33', 'M 11 44 L 11 63', 'M 11 44 L 53 44 L 53 63',
    'M 11 62 L 53 62', 'M 32 33 L 32 62 C 30 78 18 88 3 95', 'M 34 67 C 40 78 48 86 57 92', 'M 71 17 L 71 67',
    'M 91 5 L 91 84 C 91 95 84 94 76 88',
  ),
  影: written(
    0.42, 'M 15 5 L 15 31', 'M 15 5 L 53 5 L 53 31', 'M 15 18 L 53 18', 'M 15 30 L 53 30', 'M 34 31 L 34 42', 'M 3 42 L 64 42',
    'M 15 52 L 15 69', 'M 15 52 L 53 52 L 53 69', 'M 15 68 L 53 68', 'M 34 68 L 34 90 C 34 96 28 95 23 91', 'M 17 77 L 7 89', 'M 49 77 L 60 88',
    'M 91 4 C 85 15 77 24 66 31', 'M 93 33 C 87 46 79 54 67 61', 'M 96 62 C 89 78 79 88 62 96',
  ),
};
