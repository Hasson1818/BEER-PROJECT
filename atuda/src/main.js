import './style.css';
import { failToLoad } from '../../pilot-path/shared/stage.js';
import { startHomeScreening } from '../../pilot-path/shared/home-screening.js';
import { HANDLERS, STEPS } from './flow.js';

startHomeScreening({
  id: 'atuda',
  name: 'העתודה: בוחרים תוכנית',
  hook: '__atuda',
  sign: ['שאלון העתודה', 'נסגר ב־28.2'],
  posters: [
    ['עתודה', ['קודם תואר', 'אחר כך שירות'], '#1f4d5c'],
    ['י״ב', ['פברואר: שאלון', 'אביב: מיונים'], '#7a3b22'],
  ],
  screenTitle: 'עתודה · לוח הדלתות',
  handlers: HANDLERS,
  steps: STEPS,
}).catch(failToLoad);
