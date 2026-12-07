import './style.css';
import { failToLoad } from '../../pilot-path/shared/stage.js';
import { startHomeScreening } from '../../pilot-path/shared/home-screening.js';
import { HANDLERS, STEPS } from './flow.js';

startHomeScreening({
  id: 'tikshuv',
  name: 'מיון מקצועות המחשב',
  hook: '__tikshuv',
  sign: ['מקצועות המחשב', 'יום ג׳ · 08:30'],
  posters: [
    ['יום המא״ה', ['✓ עשיתי', 'מחשבים: רצון גבוה'], '#4b5320'],
    ['תקשוב וסייבר', ['מיון מקוון', 'מצלמה פתוחה'], '#1f3b73'],
  ],
  screenTitle: 'מיון מקצועות המחשב · מקוון',
  handlers: HANDLERS,
  steps: STEPS,
}).catch(failToLoad);
