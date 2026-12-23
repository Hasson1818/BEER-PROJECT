import './style.css';
import { failToLoad } from '../../pilot-path/shared/stage.js';
import { startHomeScreening } from '../../pilot-path/shared/home-screening.js';
import { HANDLERS, STEPS } from './flow.js';

startHomeScreening({
  id: 'hasrata',
  name: 'מיון הסרטה ותיעוד מבצעי',
  hook: '__hasrata',
  sign: ['תיק עבודות', 'להגיש עד 30.12'],
  posters: [
    ['העין', ['מה בפריים', 'ומה בחוץ'], '#7a2a1c'],
    ['למה ככה?', ['לא כי זה יפה', 'כי יש מטרה'], '#2c4a52'],
  ],
  screenTitle: 'התיק שלי · 12 עבודות',
  handlers: HANDLERS,
  steps: STEPS,
}).catch(failToLoad);
