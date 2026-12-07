import './style.css';
import { failToLoad } from '../../pilot-path/shared/stage.js';
import { startHomeScreening } from '../../pilot-path/shared/home-screening.js';
import { HANDLERS, STEPS } from './flow.js';

startHomeScreening({
  id: 'madag',
  name: 'מיון מדא״ג',
  hook: '__madag',
  sign: ['מדריכי כושר קרבי', 'וינגייט · יום ה׳'],
  posters: [
    ['יום המא״ה', ['✓ עשיתי', 'מדא״ג: רצון גבוה'], '#4b5320'],
    ['בה״ד 8', ['מבחן ביפים', 'ריאיון אישי'], '#1d5a3a'],
  ],
  screenTitle: 'מיון מדריכי כושר קרבי',
  handlers: HANDLERS,
  steps: STEPS,
}).catch(failToLoad);
