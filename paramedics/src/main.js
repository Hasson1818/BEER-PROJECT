import './style.css';
import { failToLoad } from '../../pilot-path/shared/stage.js';
import { startHomeScreening } from '../../pilot-path/shared/home-screening.js';
import { HANDLERS, STEPS } from './flow.js';

startHomeScreening({
  id: 'paramedics',
  name: 'מיון קפ״צ',
  hook: '__paramedics',
  sign: ['קורס פרמדיקים צבאיים', 'מבחן מקוון · יום מיון'],
  posters: [
    ['יום המא״ה', ['✓ עשיתי', 'קפ״צ: רצון גבוה'], '#4b5320'],
    ['קפ״צ', ['כימיה · מדעי הרפואה', 'קבוצה · ריאיון'], '#7a1f2b'],
  ],
  screenTitle: 'מיון קורס פרמדיקים צבאיים',
  handlers: HANDLERS,
  steps: STEPS,
}).catch(failToLoad);
