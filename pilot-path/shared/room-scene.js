import { showScreen, el, button } from './screens.js';
import { fx } from './fx.js';
import './room-scene.css';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// Illustrated rooms and faces live in shared/art/<name>.webp. A scene names them with `bg` and `who.art`
// (for example bg: 'kh-corridor', art: 'kh-noa'). Without a picture the person's emoji is shown.
const ART = import.meta.glob('../../shared/art/*.webp', { eager: true, query: '?url', import: 'default' });
const art = (name) => (name ? ART[`../../shared/art/${name}.webp`] : undefined);

/**
 * A full-screen scene in a room: a backdrop, a person and a dialogue box. First made for "מתקן רמות" in מיון כלל חמ״ן.
 * `script(api)` runs the scene; api.say(text), api.ask(text, choices) → index, api.setScene(place, who, bg).
 */
export function roomScene(game, { place, who, bg }, script) {
  return showScreen(game, 'kh-room-screen', async (root, close) => {
    const backdrop = el('div', 'kh-room');
    const placeTag = el('div', 'kh-place', place);
    const person = el('div', 'kh-person');
    const face = el('div', 'kh-face');
    const tag = el('div', 'kh-who');
    person.append(face, tag);
    const box = el('div', 'kh-dialogue');
    const speaker = el('div', 'kh-speaker', '');
    const text = el('p', 'kh-text', '');
    const choices = el('div', 'kh-choices');
    box.append(speaker, text, choices);
    backdrop.append(placeTag, person, box);
    root.append(backdrop);

    let current = who;
    let currentBg = bg;
    function show(nextWho, nextBg) {
      current = nextWho;
      currentBg = nextBg;
      const room = art(nextBg);
      backdrop.style.backgroundImage = room ? `linear-gradient(180deg, rgba(10, 16, 28, 0.05), rgba(10, 16, 28, 0.8)), url("${room}")` : '';
      person.hidden = !nextWho;
      if (nextWho) {
        const portrait = art(nextWho.art);
        face.classList.toggle('has-art', Boolean(portrait));
        face.style.backgroundImage = portrait ? `url("${portrait}")` : '';
        face.textContent = portrait ? '' : nextWho.icon ?? '🙂';
        tag.textContent = nextWho.title ? `${nextWho.name} · ${nextWho.title}` : nextWho.name;
      }
      // Replay the fade-in for every new scene.
      backdrop.classList.remove('kh-enter');
      void backdrop.offsetWidth;
      backdrop.classList.add('kh-enter');
    }
    show(who, bg);

    const api = {
      setScene(nextPlace, nextWho, nextBg = currentBg) {
        placeTag.textContent = nextPlace;
        show(nextWho, nextBg);
      },
      say(line, from = current?.name ?? '') {
        return api.ask(line, ['המשך ◂'], from).then(() => undefined);
      },
      ask(line, options, from = current?.name ?? '') {
        speaker.textContent = from;
        text.textContent = line;
        choices.innerHTML = '';
        return new Promise((resolve) => {
          const onKey = (e) => {
            const n = Number(e.key);
            if (n >= 1 && n <= options.length) buttons[n - 1].click();
            else if ((e.key === 'Enter' || e.key === ' ') && options.length === 1) buttons[0].click();
          };
          document.addEventListener('keydown', onKey);
          const buttons = options.map((label, k) => {
            const b = button('', options.length === 1 ? 'kh-next' : 'mt-choice kh-wide');
            if (options.length > 1) b.append(el('span', 'mt-key', String(k + 1)));
            b.append(el('span', 'mt-text', label));
            b.addEventListener('click', () => {
              fx.click();
              document.removeEventListener('keydown', onKey);
              resolve(k);
            });
            choices.append(b);
            return b;
          });
        });
      },
      wait,
    };
    const value = await script(api);
    close(value);
  });
}
