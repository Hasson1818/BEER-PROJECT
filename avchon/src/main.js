import { failToLoad } from '../../pilot-path/shared/stage.js';
import { startHomeScreening } from '../../pilot-path/shared/home-screening.js';
import { HANDLERS, STEPS } from './flow.js';
import './style.css';

startHomeScreening({
  id: 'avchon',
  name: 'מיון מאבחנים',
  hook: '__avchon',
  sign: ['המיון שלי', 'זום ב־09:00'],
  posters: [
    ['להקשיב', ['קודם לשאול', 'ואז לשתוק'], '#1f4e79'],
    ['שני כיסאות', ['אחד שואל', 'אחד עונה'], '#8a5a3c'],
  ],
  screenTitle: 'האזור האישי · מיון למערך הפסיכוטכני',
  handlers: HANDLERS,
  steps: STEPS,
}).catch(failToLoad);
