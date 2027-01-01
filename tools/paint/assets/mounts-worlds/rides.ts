// Rappe und Kamel als Ritt: das Tier und der Raum, den es um den Fußpunkt braucht.
import { dromedar } from './camel';
import { ritt } from './mount';
import { rappe } from './stallion';

export const RITTE = { rappe: ritt(rappe), kamel: ritt(dromedar, { vorn: 146 }) };
