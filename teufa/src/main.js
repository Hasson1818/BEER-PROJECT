import './style.css';
import { failToLoad } from '../../pilot-path/shared/stage.js';
import { startHomeScreening } from '../../pilot-path/shared/home-screening.js';
import { HANDLERS, STEPS } from './flow.js';

startHomeScreening({
  id: 'teufa',
  name: 'מיון אשכול תעופה',
  hook: '__teufa',
  sign: ['אשכול תעופה', 'מקוון · כ־4 שעות'],
  posters: [
    ['יום המא״ה', ['✓ עשיתי', 'תעופה: עדיפות גבוהה'], '#4b5320'],
    ['חיל האוויר', ['בקרה · פקחות', 'הדרכת סימולטור'], '#1f3b73'],
  ],
  screenTitle: 'מיון אשכול תעופה · מקוון',
  handlers: HANDLERS,
  steps: STEPS,
}).catch(failToLoad);
