import './style.css';
import { failToLoad } from '../../pilot-path/shared/stage.js';
import { startHomeScreening } from '../../pilot-path/shared/home-screening.js';
import { HANDLERS, STEPS } from './flow.js';

startHomeScreening({
  id: 'madatz',
  name: 'מיון מדריכי צניחה',
  hook: '__madatz',
  sign: ['מדריכי צניחה', 'מרום · 17:00'],
  posters: [
    ['דף מידע', ['17:00 צומת תל נוף', 'טופס מרופא המשפחה'], '#7a2a2a'],
    ['המגדל', ['12 מטר', 'קופצים בפקודה'], '#1d3a5a'],
  ],
  screenTitle: 'מיון מדריכי צניחה',
  handlers: HANDLERS,
  steps: STEPS,
}).catch(failToLoad);
