import { showScreen, browserWindow, el, button } from '../../pilot-path/shared/screens.js';
import { fx } from '../../pilot-path/shared/fx.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** The WhatsApp group of the cycle on the phone: the messages arrive one after the other. */
export function groupChat(game, { title, messages }) {
  return showScreen(game, 'tk-chat-screen', async (root, close) => {
    const phone = el('div', 'tk-phone');
    const head = el('div', 'tk-chat-head');
    head.append(el('b', '', title), el('small', '', `${messages.filter((m) => m.from).length + 40} משתתפים`));
    const list = el('div', 'tk-chat');
    phone.append(head, list);
    root.append(phone);
    for (const m of messages) {
      await wait(m.from === messages[0].from ? 650 : 900);
      const bubble = el('div', `tk-bubble${m.from === messages[0].from ? ' admin' : ''}`);
      bubble.append(el('small', '', m.from), el('p', '', m.text));
      list.append(bubble);
      list.scrollTop = list.scrollHeight;
      fx.click();
    }
    const ok = button('סגירת הקבוצה');
    phone.append(ok);
    ok.focus();
    await new Promise((r) => ok.addEventListener('click', () => (fx.click(), r())));
    close();
  });
}

/** The identity check on camera: hold the ID card up, wait, and stay in the frame. Resolves to true. */
export function identityCheck(game) {
  return showScreen(game, 'mt-screen', async (root, close) => {
    const { body } = browserWindow(root, 'https://meet.sorting.idf.il/computer-professions');
    const page = el('div', 'mt-login');
    page.append(el('h2', 'pp-title', 'אימות זהות'), el('p', 'pp-sub', 'הממיינת רואה אותך עכשיו. יש להחזיק את תעודת הזהות מול המצלמה.'));
    const cam = el('div', 'tk-cam');
    const face = el('div', 'tk-cam-face', '🙂');
    const card = el('div', 'tk-cam-id', '🪪');
    card.hidden = true;
    const rec = el('span', 'tk-cam-rec', '● REC');
    cam.append(face, card, rec);
    page.append(cam);
    const status = el('p', 'pp-sub', '');
    const hold = button('להרים את התעודה למצלמה');
    page.append(status, hold);
    body.append(page);
    hold.focus();
    await new Promise((r) => hold.addEventListener('click', () => (fx.click(), r())));
    hold.remove();
    card.hidden = false;
    status.textContent = 'רגע… מתמקדים…';
    await wait(1400);
    status.textContent = '"תודה. אפשר להוריד. נשארים מול המצלמה עד סוף היום, גם בהפסקות."';
    card.hidden = true;
    page.append(el('div', 'mt-logo good tk-ok', '✓'));
    const go = button('המשך');
    page.append(go);
    go.focus();
    await new Promise((r) => go.addEventListener('click', () => (fx.click(), r())));
    close(true);
  });
}

/**
 * The presentation of the roles: a card for each, opened one by one. Resolves to the ids in the order they were
 * opened (all of them, since the next step needs them).
 */
export function rolesTalk(game, roles) {
  return showScreen(game, 'mt-screen', async (root, close) => {
    const { body } = browserWindow(root, 'https://meet.sorting.idf.il/computer-professions');
    const page = el('div', 'tk-roles-page');
    page.append(el('h2', 'pp-title', 'הצגת התפקידים'), el('p', 'pp-sub', '"תקשיבו טוב. בסוף היום תדרגו את התפקידים." · לפתוח את כל הכרטיסים'));
    const grid = el('div', 'tk-roles');
    const seen = new Set();
    const go = button('הבנתי, ממשיכים למבחנים');
    go.disabled = true;
    for (const r of roles) {
      const cardEl = button('', 'tk-role bag-item');
      cardEl.append(el('span', 'tk-role-icon', r.icon), el('b', '', r.name), el('small', 'tk-role-hint', 'לפתוח'));
      cardEl.addEventListener('click', () => {
        if (seen.has(r.id)) return;
        fx.click();
        seen.add(r.id);
        cardEl.classList.add('open', 'packed');
        cardEl.querySelector('.tk-role-hint').remove();
        const list = el('ul', '');
        for (const line of r.lines) list.append(el('li', '', line));
        cardEl.append(list, el('small', 'tk-src', `מקור: ${r.src}`));
        go.disabled = seen.size < roles.length;
      });
      grid.append(cardEl);
    }
    page.append(grid, go);
    body.append(page);
    await new Promise((r) => go.addEventListener('click', () => (fx.click(), r())));
    close([...seen]);
  });
}

/** The ranking at the end of the day, in the same browser window look. */
export function rankingScreen(game, roles, rankList) {
  return showScreen(game, 'mt-screen', async (root, close) => {
    const { body } = browserWindow(root, 'https://sorting.idf.il/computer-professions/ranking');
    const holder = el('div', 'mt-stage');
    body.append(holder);
    const order = await rankList(holder, {
      title: 'דירוג התפקידים',
      note: 'לוחצים על התפקידים לפי הסדר: הראשון הוא הכי רוצה. אפשר לסדר מחדש.',
      items: roles.map((r) => ({ id: r.id, label: `${r.icon} ${r.name}`, sub: r.lines[r.lines.length - 1] })),
      confirm: 'שליחת הדירוג',
    });
    body.innerHTML = '';
    const end = el('div', 'mt-login');
    end.append(el('div', 'mt-logo good', '✓'), el('h2', 'pp-title', 'יום המיון הסתיים'), el('p', 'pp-sub', '"תודה לכולם. התשובות יגיעו בעוד כמה שבועות."'));
    body.append(end);
    await wait(1600);
    close(order);
  });
}
