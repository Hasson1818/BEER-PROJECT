import './style.css';
import { failToLoad } from '../../pilot-path/shared/stage.js';
import { startHomeScreening } from '../../pilot-path/shared/home-screening.js';
import { HANDLERS, STEPS } from './flow.js';

startHomeScreening({
  id: 'kzuna-yeudit',
  name: 'מיון לקצונה ייעודית',
  hook: '__kzuna',
  sign: ['קצונה ייעודית', 'מיון לפני הגיוס'],
  posters: [
    ['קצונה', ['שאלון', 'דירוג', 'ואולי סימולציה'], '#2f4a3a'],
    ['העדפות', ['דירגתי', 'גבוה'], '#5a4420'],
  ],
  screenTitle: 'שאלון מקוון · קצונה ייעודית',
  handlers: HANDLERS,
  steps: STEPS,
}).catch(failToLoad);
