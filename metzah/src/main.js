import './style.css';
import { failToLoad } from '../../pilot-path/shared/stage.js';
import { startHomeScreening } from '../../pilot-path/shared/home-screening.js';
import { HANDLERS, STEPS } from './flow.js';

startHomeScreening({
  id: 'metzah',
  name: 'מיון חוקרי מצ״ח',
  hook: '__metzah',
  sign: ['משטרה צבאית חוקרת', 'יום מיון · אזור המרכז'],
  posters: [
    ['צו ראשון', ['פרופיל 64+', 'דפ״ר 50+'], '#2b3a5c'],
    ['מצ״ח', ['4 תחנות', 'כ־8 שעות'], '#1b2440'],
  ],
  screenTitle: 'מיון חוקרים פליליים · מצ״ח',
  handlers: HANDLERS,
  steps: STEPS,
}).catch(failToLoad);
