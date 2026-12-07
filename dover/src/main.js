import './style.css';
import { failToLoad } from '../../pilot-path/shared/stage.js';
import { startHomeScreening } from '../../pilot-path/shared/home-screening.js';
import { HANDLERS, STEPS } from './flow.js';

startHomeScreening({
  id: 'dover',
  name: 'מיוני דובר צה״ל',
  hook: '__dover',
  sign: ['דוברות ומידע', 'כנס חשיפה · 20:00'],
  posters: [
    ['יום המא״ה', ['✓ עשיתי', 'דוברות: רצון גבוה'], '#4b5320'],
    ['דובר צה״ל', ['שאלון מקוון', 'יום מיון'], '#7a2a3a'],
  ],
  screenTitle: 'מערך הדוברות והמידע',
  handlers: HANDLERS,
  steps: STEPS,
}).catch(failToLoad);
