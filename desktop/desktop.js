/* DeskFlex desktop shell (Neutralino). Loaded before the main app script.
   - one instance only: a second start just brings the running one to the front
   - lives in the system tray; closing the window only hides it
   - pops the window up when a break is due, and hides it again afterwards
     if it was hidden before
   - "Start with Windows" (per-user HKCU\...\Run, no admin rights)
   - backs up settings/stats with Neutralino storage (in the user's app-data folder) */
(function () {
  if (typeof Neutralino === 'undefined') return;
  window.DF_DESKTOP = true;
  window.DF_NO_SW = true;
  window.DF_THREE_URL = 'js/three.min.js';
  Neutralino.init();

  const isWin = (window.NL_OS || '') === 'Windows';
  const hiddenStart = (window.NL_ARGS || []).includes('--hidden');
  const ready = new Promise((res) => Neutralino.events.on('ready', res));
  const quiet = (p) => (p && p.catch ? p.catch(() => {}) : p);

  /* ---------- settings backup ---------- */
  const KEYS = ['settings', 'stats', 'welcomed'];
  let persistT = 0;
  window.DF_PERSIST = () => {
    clearTimeout(persistT);
    persistT = setTimeout(() => {
      try {
        const d = {};
        for (const k of KEYS) d[k] = localStorage.getItem('df_' + k);
        quiet(Neutralino.storage.setData('deskflex', JSON.stringify(d)));
      } catch (e) {}
    }, 400);
  };
  async function restore() {
    try {
      if (localStorage.getItem('df_settings') || localStorage.getItem('df_welcomed')) return false;
      const d = JSON.parse(await Neutralino.storage.getData('deskflex'));
      let changed = false;
      for (const k of KEYS) if (d[k]) { localStorage.setItem('df_' + k, d[k]); changed = true; }
      return changed;
    } catch (e) { return false; }
  }

  /* ---------- single instance ----------
     The running instance writes a heartbeat every 2 s. A new instance that sees a fresh
     heartbeat asks the running one to show itself, then quits. */
  const ME = String(window.NL_PID || Math.random());
  async function readBeat() {
    try { return JSON.parse(await Neutralino.storage.getData('instance')); } catch (e) { return null; }
  }
  async function claimInstance() {
    const b = await readBeat();
    if (b && b.pid !== ME && Date.now() - b.t < 6000) {
      await quiet(Neutralino.storage.setData('showRequest', String(Date.now())));
      await quiet(Neutralino.app.exit());
      return false;
    }
    let lastShow = '';
    try { lastShow = await Neutralino.storage.getData('showRequest'); } catch (e) {}
    setInterval(async () => {
      quiet(Neutralino.storage.setData('instance', JSON.stringify({ pid: ME, t: Date.now() })));
      let req = '';
      try { req = await Neutralino.storage.getData('showRequest'); } catch (e) {}
      if (req && req !== lastShow) { lastShow = req; openWindow(); }
    }, 2000);
    await quiet(Neutralino.storage.setData('instance', JSON.stringify({ pid: ME, t: Date.now() })));
    return true;
  }

  /* ---------- window ---------- */
  let autoShown = false;
  async function openWindow() {
    await quiet(Neutralino.window.show());
    await quiet(Neutralino.window.unminimize && Neutralino.window.unminimize());
    await quiet(Neutralino.window.focus());
  }
  window.DF_NOTIFY = (title, body) => { quiet(Neutralino.os.showNotification(title, body)); };
  // A break is due: bring the window up, maximized and briefly on top.
  window.DF_SHOW = async () => {
    try {
      autoShown = !(await Neutralino.window.isVisible());
      await Neutralino.window.show();
      await Neutralino.window.maximize();
      await Neutralino.window.setAlwaysOnTop(true);
      await Neutralino.window.focus();
      setTimeout(() => quiet(Neutralino.window.setAlwaysOnTop(false)), 5000);
    } catch (e) {}
  };
  // The break screen closed: if we popped the window up from the tray, put it back there.
  window.DF_DONE = () => {
    if (!autoShown) return;
    autoShown = false;
    setTimeout(async () => { await quiet(Neutralino.window.unmaximize()); await quiet(Neutralino.window.hide()); }, 600);
  };

  /* ---------- start with Windows (HKCU, no admin) ---------- */
  if (isWin) {
    const KEY = 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run';
    const exePath = () => {
      let p = (window.NL_ARGS || [])[0] || '';
      if (!/^[a-zA-Z]:[\\/]/.test(p)) p = (window.NL_PATH || '') + '/' + p.replace(/^\.[\\/]/, '');
      return p.replace(/\//g, '\\');
    };
    window.DF_AUTOSTART = {
      async get() {
        await ready;
        try { return (await Neutralino.os.execCommand(`reg query "${KEY}" /v DeskFlex`)).exitCode === 0; } catch (e) { return false; }
      },
      async set(on) {
        await ready;
        try {
          if (on) await Neutralino.os.execCommand(`reg add "${KEY}" /v DeskFlex /t REG_SZ /d "\\"${exePath()}\\" --hidden" /f`);
          else await Neutralino.os.execCommand(`reg delete "${KEY}" /v DeskFlex /f`);
        } catch (e) {}
      },
    };
  }

  /* ---------- tray ---------- */
  let trayKey = '';
  function tray() {
    const D = window.DF;
    const status = D && D.status ? D.status() : '';
    const paused = D && D.paused();
    const key = status + paused;
    if (key === trayKey) return;
    trayKey = key;
    quiet(Neutralino.os.setTray({
      icon: '/resources/icons/tray.png',
      menuItems: [
        { id: 'status', text: status || 'DeskFlex', isDisabled: true },
        { text: '-' },
        { id: 'open', text: 'Open DeskFlex' },
        { id: 'break', text: 'Start a break now' },
        { id: 'pause', text: paused ? 'Resume reminders' : 'Pause reminders' },
        { text: '-' },
        { id: 'quit', text: 'Quit DeskFlex' },
      ],
    }));
  }

  let hintShown = false;
  Neutralino.events.on('ready', async () => {
    if (!(await claimInstance())) return;
    if (await restore()) { location.reload(); return; }
    if (hiddenStart) quiet(Neutralino.window.hide());
    tray();
    setInterval(tray, 15000);
    const tb = document.querySelector('#toggleBtn');
    if (tb) tb.addEventListener('click', () => setTimeout(tray, 50));
  });
  Neutralino.events.on('trayMenuItemClicked', async (ev) => {
    const id = ev.detail.id;
    if (id === 'open') openWindow();
    if (id === 'break') { await window.DF_SHOW(); autoShown = false; window.DF && window.DF.start(); }
    if (id === 'pause') { window.DF && window.DF.toggle(); tray(); }
    if (id === 'quit') { window.DF_PERSIST(); setTimeout(() => Neutralino.app.exit(), 450); }
  });
  Neutralino.events.on('windowClose', async () => {
    await quiet(Neutralino.window.hide());
    if (!hintShown) {
      hintShown = true;
      window.DF_NOTIFY('DeskFlex is still running', 'Blip is in the system tray and will tell you when it is time to move.');
    }
  });
})();
