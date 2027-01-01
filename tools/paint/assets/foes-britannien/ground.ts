// Boden: Was eine Klinge in die Erde treibt, ist darunter nicht mehr zu sehen.
import { klemme, type Ebenen } from '../../core';

/** Blendet alles aus, was tiefer als `tief` Punkte unter dem Boden liegt. Vor dem Staub aufrufen. */
export function versenkt(e: Ebenen, tief = 1): void {
  const { w, h } = e.farbe;
  for (let y = Math.max(0, Math.floor(e.fy + tief)); y < h; y++) {
    const k = klemme(e.fy + tief + 1 - y);
    for (const b of [e.farbe, e.normal, e.glut]) if (b) for (let i = y * w * 4; i < (y + 1) * w * 4; i++) b.d[i] *= k;
  }
}
