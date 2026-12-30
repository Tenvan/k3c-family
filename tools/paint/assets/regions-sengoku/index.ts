// Drei Gegenden der Oberfläche in Sengoku neben dem Kirschhain (B-1393): Bambustal zwischen Nadelfelsen, roter Ahorn vor dem Vulkan, Reisterrassen.
import type { Stueck } from '../../core';
import { verkleinere } from '../shared/shrink';
import { bambustal } from './bambooValley';
import { sengokuzeichen } from './landmarks';
import { reisterrassen } from './riceTerraces';
import { ahorn } from './volcano';

export const stuecke: Stueck[] = verkleinere([...bambustal, ...ahorn, ...reisterrassen, ...sengokuzeichen], /-fern$/, 0.7);
