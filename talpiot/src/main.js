import './style.css';
import { failToLoad } from '../../pilot-path/shared/stage.js';
import { startHomeScreening } from '../../pilot-path/shared/home-screening.js';
import { HANDLERS, STEPS } from './flow.js';

startHomeScreening({
  id: 'talpiot',
  name: 'מיון תלפיות',
  hook: '__talpiot',
  sign: ['תכנית תלפיות', 'מיון · כיתה י״ב'],
  posters: [
    ['צו ראשון', ['✓ עשיתי', 'פרופיל 72 ומעלה'], '#4b5320'],
    ['תלפיות', ['מתמטיקה · פיזיקה', 'סדנה · ועדה'], '#1f3b73'],
  ],
  screenTitle: 'מיון תלפיות · מדור המיון',
  handlers: HANDLERS,
  steps: STEPS,
}).catch(failToLoad);
