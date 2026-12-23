import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

const page = (path) => fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  // Relative paths so the build also works from a sub-folder (e.g. GitHub Pages).
  base: './',
  // Listen on the local network too, so a phone on the same Wi-Fi can open the game.
  server: { host: true },
  build: {
    // Three.js alone is about 550 kB, so the default 500 kB warning always fires.
    chunkSizeWarningLimit: 800,
    rolldownOptions: {
      input: {
        index: page('./index.html'),
        mainScreen: page('./main-screen/index.html'),
        tzavRishon: page('./tzav-rishon/index.html'),
        yomHamaa: page('./yom-hamaa/index.html'),
        yomSayarot: page('./yom-sayarot/index.html'),
        gibbushTayis: page('./gibbush-tayis/index.html'),
        gibbushMatkal: page('./gibbush-matkal/index.html'),
        draft: page('./draft/index.html'),
        naval: page('./naval/index.html'),
        shayetet: page('./shayetet/index.html'),
        tzanhanim: page('./tzanhanim/index.html'),
        yechatiyot: page('./yechatiyot/index.html'),
        lochamot: page('./lochamot/index.html'),
        oketz: page('./oketz/index.html'),
        'klal-haman': page('./klal-haman/index.html'),
        tikshuv: page('./tikshuv/index.html'),
        dover: page('./dover/index.html'),
        madag: page('./madag/index.html'),
        yahalom: page('./yahalom/index.html'),
        madatz: page('./madatz/index.html'),
        'lochem-yami': page('./lochem-yami/index.html'),
        argaman: page('./argaman/index.html'),
        teufa: page('./teufa/index.html'),
        metzah: page('./metzah/index.html'),
        talpiot: page('./talpiot/index.html'),
        havatzalot: page('./havatzalot/index.html'),
        psagot: page('./psagot/index.html'),
        paramedics: page('./paramedics/index.html'),
        'kzuna-yeudit': page('./kzuna-yeudit/index.html'),
        'hevi-bidur': page('./hevi-bidur/index.html'),
        atuda: page('./atuda/index.html'),
        tzameret: page('./tzameret/index.html'),
        nayad: page('./nayad/index.html'),
        avchon: page('./avchon/index.html'),
        hasrata: page('./hasrata/index.html'),
        bakum: page('./bakum/index.html'),
        calculator: page('./calculator/index.html'),
        interviewWeek: page('./interview-week/index.html'),
        pilotPath: page('./pilot-path/index.html'),
        pilotHomeTest: page('./pilot-path/home-test/index.html'),
        pilotYarpaA: page('./pilot-path/yarpa-a/index.html'),
        pilotYarpaB: page('./pilot-path/yarpa-b/index.html'),
        pilotPsychologist: page('./pilot-path/psychologist/index.html'),
        irpaSim: page('./irpa-sim/index.html'),
        strikeSim: page('./strike-sim/index.html'),
      },
    },
  },
});
