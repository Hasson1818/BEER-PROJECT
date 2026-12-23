import './style.css';
import { failToLoad } from '../../pilot-path/shared/stage.js';
import { startHomeScreening } from '../../pilot-path/shared/home-screening.js';
import { HANDLERS, STEPS } from './flow.js';

startHomeScreening({
  id: 'argaman',
  name: 'מיון פלגת ארגמן',
  hook: '__argaman',
  sign: ['מיזם ארגמן?', 'שיבוץ · בלי תפקיד'],
  posters: [
    ['יום המא״ה', ['✓ עשיתי', 'שאלון העדפות ✓'], '#4b5320'],
    ['ארגמן', ['מה זה בכלל?', 'כנס · שאלון · ריאיון'], '#6b1f4a'],
  ],
  screenTitle: 'מיזם ארגמן · זרוע היבשה',
  handlers: HANDLERS,
  steps: STEPS,
}).catch(failToLoad);
