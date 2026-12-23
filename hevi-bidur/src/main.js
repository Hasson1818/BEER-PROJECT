import './style.css';
import { failToLoad } from '../../pilot-path/shared/stage.js';
import { startHomeScreening } from '../../pilot-path/shared/home-screening.js';
import { HANDLERS, STEPS } from './flow.js';

startHomeScreening({
  id: 'hevi-bidur',
  name: 'אודישנים ללהקות ולתיאטרון',
  hook: '__heviBidur',
  sign: ['יום המיון', 'הרצליה · נובמבר'],
  posters: [
    ['אודישנים', ['הרשמה באוגוסט', 'בחינות: נוב׳–דצמ׳'], '#6a1f2e'],
    ['חזרה', ['קצב', 'גובה', 'נשימה'], '#3a2450'],
  ],
  screenTitle: 'האזור האישי · הרשמה למיון',
  handlers: HANDLERS,
  steps: STEPS,
}).catch(failToLoad);
