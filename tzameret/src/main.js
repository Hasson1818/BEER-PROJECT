import './style.css';
import { failToLoad } from '../../pilot-path/shared/stage.js';
import { startHomeScreening } from '../../pilot-path/shared/home-screening.js';
import { HANDLERS, STEPS } from './flow.js';

startHomeScreening({
  id: 'tzameret',
  name: 'מיון צמרת',
  hook: '__tzameret',
  sign: ['צמרת', 'רפואה צבאית'],
  posters: [
    ['שתי הרשמות', ['✓ שאלון העתודה', 'אוניברסיטה: אחרי האישור'], '#23566b'],
    ['מרק״ם', ['שאלון על החיים', 'שש תחנות'], '#8a4b2a'],
  ],
  screenTitle: 'מיון צמרת · רפואה צבאית',
  handlers: HANDLERS,
  steps: STEPS,
}).catch(failToLoad);
