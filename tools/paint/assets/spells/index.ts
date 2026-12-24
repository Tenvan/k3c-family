// Zauber der Klassen (Vertrag: Kennung `zauber/<id>`): Zauberer, Tank, Heiler, Dieb. Farbbild = was deckt, Glut = was leuchtet.
import type { Stueck } from '../../core';
import { stuecke as heiler } from './lightHealer';
import { stuecke as dieb } from './lightThief';
import { stuecke as zauberer } from './mage';
import { stuecke as tank } from './tank';

export const stuecke: Stueck[] = [...zauberer, ...tank, ...heiler, ...dieb];
