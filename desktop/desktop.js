/* DeskFlex desktop shell (Neutralino). Runs before the main app script.
   - lives in the system tray, closing the window only hides it
   - pops the window up (maximized, on top) when a break is due
   - optional "Start with Windows" (per-user, no admin rights)
   - keeps settings/stats in a file next to the exe as backup for localStorage */
(function () {
  if (typeof Neutralino === 'undefined') return;
  window.DF_NO_SW = true;
  window.DF_THREE_URL = 'js/three.min.js';
  Neutralino.init();

  const isWin = (window.NL_OS || '') === 'Windows';
  const KEY = 'HKCU\\Software\\Microsoft\\Windows\\CurrentVersion\\Run';
  const hiddenStart = (window.NL_ARGS || []).includes('--hidden');

  /* ---------- persistence backup ---------- */
  window.DF_PERSIST = () => {
    try {
      const d = { settings: localStorage.getItem('df_settings'), stats: localStorage.getItem('df_stats'), as: localStorage.getItem('df_as') };
      Neutralino.storage.setData('deskflex', JSON.stringify(d)).catch(() => {});
    } catch (e) {}
  };
  async function restore() {
    try {
      if (localStorage.getItem('df_settings')) return false;
      const d = JSON.parse(await Neutralino.storage.getData('deskflex'));
      let changed = false;
      for (const k of ['settings', 'stats', 'as']) if (d[k]) { localStorage.setItem('df_' + k, d[k]); changed = true; }
      return changed;
    } catch (e) { return false; }
  }

  /* ---------- window + notifications ---------- */
  window.DF_NOTIFY = (title, body) => { Neutralino.os.showNotification(title, body).catch(() => {}); };
  window.DF_SHOW = async () => {
    try {
      await Neutralino.window.show();
      await Neutralino.window.maximize();
      await Neutralino.window.setAlwaysOnTop(true);
      await Neutralino.window.focus();
      setTimeout(() => Neutralino.window.setAlwaysOnTop(false).catch(() => {}), 5000);
    } catch (e) {}
  };

  /* ---------- tray ---------- */
  function tray() {
    const paused = window.DF && window.DF.paused();
    return Neutralino.os.setTray({
      icon: '/resources/icons/tray.png',
      menuItems: [
        { id: 'open', text: 'Open DeskFlex' },
        { id: 'break', text: 'Start break now' },
        { id: 'pause', text: paused ? 'Resume reminders' : 'Pause reminders' },
        { text: '-' },
        { id: 'quit', text: 'Quit DeskFlex' }
      ]
    }).catch(() => {});
  }

  /* ---------- start with Windows (HKCU, no admin) ---------- */
  function exePath() {
    let p = (window.NL_ARGS || [])[0] || '';
    if (!/^[a-zA-Z]:[\\/]/.test(p)) p = (window.NL_PATH || '') + '/' + p.replace(/^\.[\\/]/, '');
    return p.replace(/\//g, '\\');
  }
  async function autostartOn() {
    try { return (await Neutralino.os.execCommand(`reg query "${KEY}" /v DeskFlex`)).exitCode === 0; } catch (e) { return false; }
  }
  async function setAutostart(on) {
    try {
      if (on) await Neutralino.os.execCommand(`reg add "${KEY}" /v DeskFlex /t REG_SZ /d "\\"${exePath()}\\" --hidden" /f`);
      else await Neutralino.os.execCommand(`reg delete "${KEY}" /v DeskFlex /f`);
    } catch (e) {}
  }
  async function autostartUI() {
    const btn = document.querySelector('#notifBtn');
    if (!btn) return;
    const field = btn.closest('.field');
    field.innerHTML = '<small>Start with Windows</small><button class="rock" id="asSw"><span>ON</span><span>OFF</span></button>';
    const sw = field.querySelector('#asSw');
    if (!isWin) { field.style.display = 'none'; return; }
    if (!localStorage.getItem('df_as')) { await setAutostart(true); localStorage.setItem('df_as', '1'); window.DF_PERSIST(); }
    let on = await autostartOn();
    sw.classList.toggle('on', on);
    sw.onclick = async () => { on = !on; await setAutostart(on); on = await autostartOn(); sw.classList.toggle('on', on); window.DF && window.DF.toast(on ? 'Starts with Windows' : 'Autostart off'); };
  }

  let hintShown = false;
  Neutralino.events.on('ready', async () => {
    if (await restore()) { location.reload(); return; }
    tray();
    if (hiddenStart) Neutralino.window.hide().catch(() => {});
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', autostartUI); else autostartUI();
    const tb = document.querySelector('#toggleBtn');
    if (tb) tb.addEventListener('click', () => setTimeout(tray, 50));
  });
  Neutralino.events.on('trayMenuItemClicked', async (ev) => {
    const id = ev.detail.id;
    if (id === 'open') { await Neutralino.window.show(); await Neutralino.window.focus(); }
    if (id === 'break') { await window.DF_SHOW(); window.DF && window.DF.start(); }
    if (id === 'pause') { window.DF && window.DF.toggle(); tray(); }
    if (id === 'quit') { Neutralino.app.exit(); }
  });
  Neutralino.events.on('windowClose', async () => {
    await Neutralino.window.hide();
    if (!hintShown) { hintShown = true; window.DF_NOTIFY('DeskFlex is still running', 'It lives in the tray and will tell you when it is time to move.'); }
  });
})();
