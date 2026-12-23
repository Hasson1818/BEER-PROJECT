import './style.css';
import { failToLoad } from '../../pilot-path/shared/stage.js';
import { startHomeScreening } from '../../pilot-path/shared/home-screening.js';
import { HANDLERS, STEPS } from './flow.js';

startHomeScreening({
  id: 'havatzalot',
  name: 'מיון חבצלות',
  hook: '__havatzalot',
  sign: ['חבצלות', 'שחקים · אוגוסט–אפריל'],
  posters: [
    ['צו ראשון', ['✓ עשיתי', 'דפ״ר ועברית'], '#4b5320'],
    ['חבצלות', ['יום שחקים', 'כנס · דינמיקה · ראיון'], '#3b2a6b'],
  ],
  screenTitle: 'מסלול שחקים · חבצלות',
  handlers: HANDLERS,
  steps: STEPS,
}).catch(failToLoad);
