import './style.css';
import { failToLoad } from '../../pilot-path/shared/stage.js';
import { startHomeScreening } from '../../pilot-path/shared/home-screening.js';
import { HANDLERS, STEPS } from './flow.js';

startHomeScreening({
  id: 'psagot',
  name: 'מיון פסגות',
  hook: '__psagot',
  sign: ['פסגות · מפא״ת', 'דרך העתודה האקדמית'],
  posters: [
    ['פסיכומטרי', ['סף 675', 'מועד אחרון: אפריל'], '#1f3b73'],
    ['עתודה', ['רישום עד 28.2', 'פסגות בעדיפויות הראשונות'], '#4b5320'],
  ],
  screenTitle: 'עתודה אקדמית · אזור אישי',
  handlers: HANDLERS,
  steps: STEPS,
}).catch(failToLoad);
