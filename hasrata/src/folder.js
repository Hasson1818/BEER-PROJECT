import { screen, el, button, fx, sound, dev, foot, pencilRing, purposeNote, wait } from './kit.js';
import { workArt, workPicture } from './works.js';
import { WORKS, CAPTIONS, MAX_WORKS, MIN_WORKS, craftOf, workOf, captionText } from './content.js';

// The portfolio: a light table with a contact sheet of twelve works, and a folder that holds up to six of them, in order.
// Every work that goes in needs a caption that says what you really did in it.

const frameNumber = (k) => `${k + 1}${k % 2 ? 'A' : ''}`;

/** One work on the contact sheet. */
function contact(work, k) {
  const b = button('', 'hs-contact');
  b.dataset.id = work.id;
  b.setAttribute('aria-label', `${work.name}. ${work.back}`);
  const print = el('span', 'hs-contact-pic');
  print.innerHTML = `<svg viewBox="0 0 300 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${workArt(work.id)}</svg>`;
  if (work.length) print.append(el('i', 'hs-length', work.length));
  b.append(print, el('small', 'hs-contact-name', work.name), el('small', 'hs-frame-no', `${frameNumber(k)} ▸`));
  return b;
}

/**
 * The table. options: { craft, doc (both stills and video are needed), start: a folder to begin with }.
 * Resolves to the folder: [{ id, caption, cut }].
 */
export function portfolioTable(game, { craft, doc = false, start = [] }) {
  return screen(game, 'hs-table-screen', async (root, close, { onClose }) => {
    const c = craftOf(craft);
    let folder = start.map((i) => ({ ...i }));
    const page = el('div', 'hs-table');
    const top = el('div', 'hs-table-top');
    const title = el('div', '');
    title.append(el('h2', 'hs-title light', 'שולחן האור'), el('p', 'hs-sub', `לחצו על עבודה כדי להפוך אותה ולקרוא מה עשיתם בה. עד ${MAX_WORKS} נכנסות לתיק.`));
    top.append(title, purposeNote(doc ? 'התיק צריך להראות מה את/ה צילמת: גם תמונות, וגם וידאו.' : `התיק צריך להראות מה את/ה עשית ב${c.short ?? c.name}.`));
    const sheet = el('div', 'hs-sheet');
    const nodes = new Map();
    WORKS.forEach((w, k) => {
      const node = contact(w, k);
      nodes.set(w.id, node);
      sheet.append(node);
    });
    const side = el('div', 'hs-folder');
    const list = el('ol', 'hs-folder-list');
    const send = button('לשלוח את התיק', 'hs-btn');
    const say = el('p', 'hs-folder-say');
    side.append(el('b', 'hs-folder-tab', 'התיק שלי'), list, say, send);
    page.append(top, sheet, side, foot('רשמי (23.06.2025): רק תוצרים שהיה לך בהם תפקיד משמעותי במקצוע שבחרת. העבודות, המגבלה של 6 והניקוד של המשחק.'));
    root.append(page);

    function draw(added = null) {
      list.innerHTML = '';
      folder.forEach((item, k) => {
        const w = workOf(item.id);
        const li = el('li', `hs-slot${item.id === added ? ' new' : ''}`);
        li.dataset.id = item.id;
        const open = button('', 'hs-slot-open');
        open.append(workPicture(w.id, { cut: item.cut, className: 'hs-slot-pic' }));
        const text = el('span', 'hs-slot-text');
        text.append(el('b', '', w.name), el('small', '', `${captionText(item.caption)}${item.cut ? ' · מדקה 3:10' : ''}`));
        open.append(text);
        open.setAttribute('aria-label', `${w.name}: לפתוח`);
        open.addEventListener('click', () => (fx.click(), loupe(w.id)));
        const moves = el('span', 'hs-slot-moves');
        const move = (to, label, sign) => {
          const b = button(sign, 'hs-mini');
          b.setAttribute('aria-label', `${w.name}: ${label}`);
          b.disabled = to < 0 || to >= folder.length;
          b.addEventListener('click', () => {
            sound.paper();
            folder.splice(k, 1);
            folder.splice(to, 0, item);
            draw();
          });
          moves.append(b);
        };
        move(k - 1, 'להעלות', '▲');
        move(k + 1, 'להוריד', '▼');
        li.append(el('i', 'hs-slot-no', String(k + 1)), open, moves);
        list.append(li);
      });
      for (let k = folder.length; k < MAX_WORKS; k++) {
        const li = el('li', 'hs-slot empty');
        li.append(el('i', 'hs-slot-no', String(k + 1)), el('span', '', k === 0 ? 'הראשונה היא הפתיחה. שתהיה חזקה' : k < MIN_WORKS ? 'עוד עבודה' : 'לא חובה'));
        list.append(li);
      }
      for (const [id, node] of nodes) {
        const at = folder.findIndex((i) => i.id === id);
        node.classList.toggle('in', at >= 0);
        node.querySelector('.hs-ring')?.remove();
        if (at >= 0) node.querySelector('.hs-contact-pic').append(pencilRing({ x: 50, y: 50, w: 92, h: 92, label: String(at + 1) }));
      }
      send.disabled = folder.length < MIN_WORKS;
      say.textContent = folder.length < MIN_WORKS ? `צריך לפחות ${MIN_WORKS} עבודות כדי לשלוח (של המשחק).` : 'מעט וחזק עדיף על הרבה. אפשר לשנות את הסדר.';
    }

    /** The big print, its back, and the caption. */
    function loupe(id) {
      const w = workOf(id);
      const old = folder.find((i) => i.id === id);
      let caption = old?.caption ?? null;
      let cut = old?.cut ?? false;
      const layer = el('div', 'hs-loupe-layer');
      const card = el('div', 'hs-loupe');
      card.setAttribute('role', 'dialog');
      card.setAttribute('aria-label', w.name);
      const pic = el('div', 'hs-loupe-pic');
      const showPic = () => {
        pic.innerHTML = '';
        pic.append(workPicture(id, { cut, label: w.name }));
        if (w.length) pic.append(el('i', 'hs-length', cut ? 'מתחיל ב־3:10' : w.length));
      };
      showPic();
      const back = el('div', 'hs-back');
      back.append(el('small', '', 'מאחורי התמונה, בכתב היד שלך'), el('p', '', w.back));
      const chips = el('div', 'hs-chips');
      chips.setAttribute('role', 'radiogroup');
      const put = button(old ? 'לעדכן' : 'להכניס לתיק', 'hs-btn');
      const drawChips = () => {
        for (const b of chips.children) {
          b.classList.toggle('on', b.dataset.id === caption);
          b.setAttribute('aria-checked', String(b.dataset.id === caption));
        }
        put.disabled = !caption || (!old && folder.length >= MAX_WORKS);
      };
      CAPTIONS.forEach((cap) => {
        const b = button(cap.text, 'hs-chip');
        b.dataset.id = cap.id;
        b.setAttribute('role', 'radio');
        b.addEventListener('click', () => {
          fx.click();
          caption = cap.id;
          drawChips();
        });
        chips.append(b);
      });
      const body = el('div', 'hs-loupe-body');
      body.append(el('h3', '', w.name), back);
      if (w.long) {
        const trim = el('div', 'hs-trim');
        const bar = el('div', 'hs-trim-bar');
        bar.append(el('i', ''), el('span', '', '3:10'));
        const b = button(cut ? 'להחזיר את ההתחלה' : 'לפתוח בדקה 3:10', 'hs-btn small ghost');
        b.dataset.cut = '1';
        bar.classList.toggle('cut', cut);
        b.addEventListener('click', () => {
          fx.tick();
          cut = !cut;
          bar.classList.toggle('cut', cut);
          b.textContent = cut ? 'להחזיר את ההתחלה' : 'לפתוח בדקה 3:10';
          showPic();
        });
        trim.append(bar, b);
        body.append(trim);
      }
      body.append(el('b', 'hs-ask', 'איזה כיתוב לשים?'), chips);
      const row = el('div', 'hs-actions');
      row.append(put);
      if (old) {
        const out = button('להוציא מהתיק', 'hs-btn ghost');
        out.dataset.out = '1';
        out.addEventListener('click', () => {
          sound.paper();
          folder = folder.filter((i) => i !== old);
          shut();
          draw();
        });
        row.append(out);
      }
      const cancel = button('לסגור', 'hs-btn ghost');
      cancel.addEventListener('click', () => (fx.click(), shut()));
      row.append(cancel);
      body.append(row);
      if (!old && folder.length >= MAX_WORKS) body.append(el('p', 'hs-verdict bad', 'התיק מלא. צריך להוציא עבודה אחת קודם.'));
      card.append(pic, body);
      layer.append(card);
      root.append(layer);
      drawChips();
      const onKey = (e) => {
        if (e.key === 'Escape') shut();
        const n = Number(e.key);
        if (n >= 1 && n <= CAPTIONS.length) chips.children[n - 1].click();
      };
      function shut() {
        document.removeEventListener('keydown', onKey);
        layer.remove();
        nodes.get(id).focus({ preventScroll: true });
      }
      document.addEventListener('keydown', onKey);
      onClose(() => document.removeEventListener('keydown', onKey));
      layer.addEventListener('click', (e) => {
        if (e.target === layer) shut();
      });
      put.addEventListener('click', () => {
        sound.pencil();
        if (old) Object.assign(old, { caption, cut });
        else folder.push({ id, caption, cut });
        shut();
        draw(id);
      });
      (chips.querySelector('.on') ?? chips.firstChild).focus({ preventScroll: true });
      dev(w.truth[0] ?? null);
    }

    // Click opens the big print; dragging a print on to the folder does the same, and then only the caption is missing.
    for (const [id, node] of nodes) {
      let from = null;
      let ghost = null;
      let dragged = false;
      node.addEventListener('pointerdown', (e) => {
        if (e.pointerType === 'touch' || e.button) return; // a finger scrolls the sheet
        from = { x: e.clientX, y: e.clientY };
        dragged = false;
        node.setPointerCapture(e.pointerId);
      });
      node.addEventListener('pointermove', (e) => {
        if (!from) return;
        if (!ghost && Math.hypot(e.clientX - from.x, e.clientY - from.y) > 9) {
          ghost = workPicture(id, { className: 'hs-ghost' });
          root.append(ghost);
          dragged = true;
          side.classList.add('drop');
        }
        if (ghost) {
          ghost.style.left = `${e.clientX}px`;
          ghost.style.top = `${e.clientY}px`;
          const r = side.getBoundingClientRect();
          side.classList.toggle('over', e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom);
        }
      });
      const end = () => {
        if (ghost) {
          ghost.remove();
          ghost = null;
          if (side.classList.contains('over')) loupe(id);
        }
        side.classList.remove('drop', 'over');
        from = null;
      };
      node.addEventListener('pointerup', end);
      node.addEventListener('pointercancel', end);
      node.addEventListener('click', () => {
        if (dragged) return void (dragged = false);
        fx.click();
        loupe(id);
      });
    }

    draw();
    send.addEventListener('click', async () => {
      fx.done();
      send.disabled = true;
      page.classList.add('sent');
      await wait(650);
      close(folder);
    });
  });
}

/** The folder as a small strip, for the calendar, the form and the end card. */
export function folderStrip(folder, { now = -1 } = {}) {
  const strip = el('div', 'hs-strip');
  folder.slice(0, MAX_WORKS).forEach((item, k) => {
    const cell = el('span', k === now ? 'on' : '');
    cell.append(workPicture(item.id, { cut: item.cut, className: 'hs-strip-pic' }));
    strip.append(cell);
  });
  return strip;
}

