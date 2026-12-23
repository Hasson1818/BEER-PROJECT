import './style.css';
import { failToLoad } from '../../pilot-path/shared/stage.js';
import { startHomeScreening } from '../../pilot-path/shared/home-screening.js';
import { HANDLERS, STEPS } from './flow.js';

startHomeScreening({
  id: 'nayad',
  name: 'גיבוש ניוד מבצעי',
  hook: '__nayad',
  sign: ['ניוד מבצעי · 444', 'גיבוש של יומיים'],
  posters: [
    ['טסט', ['✓ תאוריה', '✓ רישיון', 'ידני או אוטומט?'], '#7a5a22'],
    ['גיבוש', ['יומיים', 'ידיים · עיניים · צוות'], '#4b5320'],
  ],
  screenTitle: 'גיבוש ניוד מבצעי',
  handlers: HANDLERS,
  steps: STEPS,
}).catch(failToLoad);
