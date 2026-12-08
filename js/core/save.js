// SOULSHARD — persistence (localStorage, versioned, with migration + corruption guard)
(function () {
  const SS = window.SS;
  const KEY = 'soulshard_save_v1';
  const SETTINGS_KEY = 'soulshard_settings_v1';

  SS.Save = {
    load() {
      try {
        const raw = localStorage.getItem(KEY);
        if (!raw) return null;
        const data = JSON.parse(raw);
        if (!data || typeof data !== 'object' || !data.version) return null;
        return data;
      } catch (e) {
        console.warn('Save corrupted, starting fresh', e);
        return null;
      }
    },
    write(data) {
      try {
        data.savedAt = Date.now();
        localStorage.setItem(KEY, JSON.stringify(data));
        return true;
      } catch (e) { console.warn('Save failed', e); return false; }
    },
    wipe() { localStorage.removeItem(KEY); },
    exists() { return !!localStorage.getItem(KEY); },
    loadSettings() {
      // autoBattle off = manual control (joystick / WASD + attack button); on = classic auto-battle
      const def = { music: 0.5, sfx: 0.7, shake: true, dmgNumbers: true, quality: 'high', flashes: true, showFps: false, autoBattle: false };
      try { return Object.assign(def, JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}')); } catch (e) { return def; }
    },
    saveSettings(s) { localStorage.setItem(SETTINGS_KEY, JSON.stringify(s)); },
  };
})();
