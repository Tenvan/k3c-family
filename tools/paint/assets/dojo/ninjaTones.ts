// Farben des Ninjas: dunkles Indigo, helle Wickel, zinnoberrote Schärpe; Augen und Knauf glimmen mondweiß.
import { hex, type RGB } from '../../core';
import type { Paar } from '../folk/cloth';

export const TUCH: Paar = [hex('#333e74'), hex('#161c3c')], TUCH_D: Paar = [hex('#272f58'), hex('#11162e')], HAUBE: Paar = [hex('#3a4684'), hex('#192044')];
export const WICKEL: Paar = [hex('#b4bcd2'), hex('#6a7392')], WICKEL_D: Paar = [hex('#878fa8'), hex('#4b526c')];
export const SAUM = hex('#5d6cae'), SCHAERPE: Paar = [hex('#c24a30'), hex('#6e2018')], LACK: Paar = [hex('#38344a'), hex('#14121e')], SOCKE = hex('#1b2036');
export const STAHL: Paar = [hex('#d4dee6'), hex('#8492a4')];
/** Licht der Augen und des Knaufs: kühles Mondweiß, damit es sich vom violetten Blick der Goblins abhebt. */
export const MOND: RGB = [0.62, 0.95, 1.1], KERN: RGB = [1.05, 1.2, 1.25];
