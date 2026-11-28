/* DeskFlex desktop shell (Neutralino). Loaded before the main app script.
   - one instance only: a second start just brings the running one to the front
   - lives in the system tray; closing the window only hides it
   - when a break is due and you are busy elsewhere, Flex peeks out of a small
     borderless window in the corner (Open / Snooze / Skip). It never takes focus,
     and it waits while the microphone is in use (Teams, Zoom … calls)
   - "Open" brings the window up; afterwards it hides again if it was hidden before
   - "Start with Windows" (per-user HKCU\...\Run, no admin rights)
   - backs up settings/stats with Neutralino storage (in the user's app-data folder) */
(function () {
  if (typeof Neutralino === 'undefined') return;
  window.DF_DESKTOP = true;
  window.DF_NO_SW = true;
  window.DF_THREE_URL = 'js/three.min.js';
  Neutralino.init();

  const isWin = (window.NL_OS || '') === 'Windows';
  const ARGS = window.NL_ARGS || [];
  const hiddenStart = ARGS.includes('--hidden');
  window.DF_HIDDEN = hiddenStart;
  const ready = new Promise((res) => Neutralino.events.on('ready', res));
  const quiet = (p) => (p && p.catch ? p.catch(() => {}) : p);
  const exePath = () => {
    let p = ARGS[0] || '';
    if (!/^([a-zA-Z]:)?[\\/]/.test(p)) p = (window.NL_PATH || '.') + '/' + p.replace(/^\.[\\/]/, '');
    return isWin ? p.replace(/\//g, '\\') : p;
  };

  /* ---------- the peek window (a second process of this exe, see DF_PEEK below) ---------- */
  if (/#peek/.test(location.href)) {
    window.DF_PEEKMODE = true;
    window.DF_PEEK_ACT = async (a) => {
      await quiet(Neutralino.storage.setData('peekAction', JSON.stringify({ a, t: Date.now() })));
      quiet(Neutralino.app.exit());
    };
    Neutralino.events.on('ready', async () => {
      try {   // bottom-right corner, above the taskbar
        const d = (await Neutralino.computer.getDisplays())[0];
        const sz = await Neutralino.window.getSize();
        const k = (d.dpi || 96) / 96;
        await Neutralino.window.move(Math.round(d.resolution.width - sz.width - 18 * k), Math.round(d.resolution.height - sz.height - 64 * k));
      } catch (e) {}
      quiet(Neutralino.window.show());
    });
    return;
  }

  /* ---------- settings backup ---------- */
  // Written right away on every change, with a time stamp. On start the newest copy wins,
  // so nothing is lost if the WebView didn't get to flush localStorage (crash, killed process).
  const KEYS = ['settings', 'stats', 'welcomed', 'recent', 't'];
  const localT0 = +(localStorage.getItem('df_t') || 0);   // read before the app script runs and saves anything
  let restored = false, pending = false;                  // don't overwrite the backup until restore() has run
  window.DF_PERSIST = () => {
    if (!restored) { pending = true; return; }
    try {
      const d = {};
      for (const k of KEYS) d[k] = localStorage.getItem('df_' + k);
      quiet(Neutralino.storage.setData('deskflex', JSON.stringify(d)));
    } catch (e) {}
  };
  async function restore() {
    try {
      const d = JSON.parse(await Neutralino.storage.getData('deskflex'));
      if (!d || +(d.t || 0) <= localT0) return false;
      for (const k of KEYS) if (d[k] != null) localStorage.setItem('df_' + k, d[k]);
      return true;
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
  // DF_HIDDEN tells the app to stop animating while the window sits in the tray.
  let autoShown = false;
  const hideWin = () => { window.DF_HIDDEN = true; return quiet(Neutralino.window.hide()); };
  window.DF_OPEN = (url) => quiet(Neutralino.os.open(url));   // mailto: and web links in the default app
  async function openWindow() {
    window.DF_HIDDEN = false;
    await quiet(Neutralino.window.show());
    await quiet(Neutralino.window.unminimize && Neutralino.window.unminimize());
    await quiet(Neutralino.window.focus());
  }
  window.DF_NOTIFY = (title, body) => { quiet(Neutralino.os.showNotification(title, body)); };
  // A break is due: bring the window up, maximized and briefly on top.
  window.DF_SHOW = async () => {
    try {
      autoShown = !(await Neutralino.window.isVisible());
      window.DF_HIDDEN = false;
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
    setTimeout(async () => { await quiet(Neutralino.window.unmaximize()); await hideWin(); }, 600);
  };

  /* ---------- start with Windows (HKCU, no admin) ---------- */
  if (isWin) {
    const KEY = 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run';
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

  /* ---------- Flex peeks out: discreet break reminder ---------- */
  // Is the microphone in use right now (a call or a meeting)? Windows records this per app.
  async function inCall() {
    if (!isWin) return false;
    try {
      const r = await Neutralino.os.execCommand('reg query "HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\CapabilityAccessManager\\ConsentStore\\microphone" /s /v LastUsedTimeStop');
      return /LastUsedTimeStop\s+REG_QWORD\s+0x0(?![0-9a-f])/i.test(r.stdOut || '');
    } catch (e) { return false; }
  }
  let peek = null, closingPeek = false;
  // Returns 'shown' | 'busy' (in a call, try later) | 'failed'
  window.DF_PEEK = async () => {
    if (peek) return 'shown';
    if (await inCall()) return 'busy';
    await quiet(Neutralino.storage.setData('peekAction', ''));
    try {
      peek = await Neutralino.os.spawnProcess(`"${exePath()}" --url=/index.html#peek-${(window.DF && window.DF.lang) || 'en'} --window-title=DeskFlex --window-width=400 --window-height=140 --window-min-width=300 --window-min-height=100 ` +
        '--window-borderless=true --window-skip-taskbar=true --window-always-on-top=true --window-resizable=false --window-hidden=true --window-center=false --window-use-saved-state=false');
      return 'shown';
    } catch (e) { peek = null; return 'failed'; }
  };
  window.DF_PEEK_CLOSE = () => { if (peek) { closingPeek = true; quiet(Neutralino.os.updateSpawnedProcess(peek.id, 'exit')); } };
  Neutralino.events.on('spawnedProcess', async (ev) => {
    if (!peek || ev.detail.id !== peek.id || ev.detail.action !== 'exit') return;
    peek = null;
    if (closingPeek) { closingPeek = false; return; }
    let a = 'gone';
    try { const r = JSON.parse(await Neutralino.storage.getData('peekAction')); if (r && r.a) a = r.a; } catch (e) {}
    if (window.DF && window.DF.peekAction) window.DF.peekAction(a);
  });

  /* ---------- tray ---------- */
  // Texts come from the app's dictionary (English or Swedish), with English fallbacks.
  const T = (k, en) => (window.DF && window.DF.t ? window.DF.t(k) : en);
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
        { id: 'open', text: T('trOpen', 'Open DeskFlex') },
        { id: 'break', text: T('trBreak', 'Start a break now') },
        { id: 'pulse', text: T('trPulse', 'Pulse break · 2 min') },
        { id: 'reset', text: T('trReset', 'Clear your head · 90 s') },
        { id: 'pause', text: paused ? T('trResume', 'Resume reminders') : T('trPause', 'Pause reminders') },
        { text: '-' },
        { id: 'quit', text: T('trQuit', 'Quit DeskFlex') },
      ],
    }));
  }

  let hintShown = false;
  Neutralino.events.on('ready', async () => {
    if (!(await claimInstance())) return;
    if (await restore()) { location.reload(); return; }
    restored = true;
    if (pending) window.DF_PERSIST();
    if (hiddenStart) hideWin();
    tray();
    setInterval(tray, 15000);
    const tb = document.querySelector('#toggleBtn');
    if (tb) tb.addEventListener('click', () => setTimeout(tray, 50));
    if (ARGS.includes('--test-peek')) setTimeout(() => window.DF && window.DF.dueNow && window.DF.dueNow(true), 1500);
  });
  Neutralino.events.on('trayMenuItemClicked', async (ev) => {
    const id = ev.detail.id;
    if (id === 'open') openWindow();
    if (id === 'break') { await window.DF_SHOW(); autoShown = false; window.DF && window.DF.start(); }
    if (id === 'reset') { await window.DF_SHOW(); autoShown = false; window.DF && window.DF.reset && window.DF.reset(); }
    if (id === 'pulse') { await window.DF_SHOW(); autoShown = false; window.DF && window.DF.pulse && window.DF.pulse(); }
    if (id === 'pause') { window.DF && window.DF.toggle(); tray(); }
    if (id === 'quit') { window.DF_PEEK_CLOSE(); window.DF_PERSIST(); setTimeout(() => Neutralino.app.exit(), 450); }
  });
  Neutralino.events.on('windowClose', async () => {
    await hideWin();
    if (!hintShown) {
      hintShown = true;
      window.DF_NOTIFY(T('stillTitle', 'DeskFlex is still running'), T('stillBody', 'Flex is in the system tray and will tell you when it is time to move.'));
    }
  });
})();
