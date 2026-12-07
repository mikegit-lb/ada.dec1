/* storage.js — resilient key/value storage.
 * Prefers localStorage (fast, synchronous). If it is unavailable or full
 * (private mode, file:// restrictions, quota), falls back to an in-memory
 * store so the course still runs, just without saving across reloads.
 */
const LunaStore = (() => {
  let backend = null;
  try {
    const probe = '__luna_probe__';
    localStorage.setItem(probe, '1');
    localStorage.removeItem(probe);
    backend = localStorage;
  } catch (err) {
    backend = null;
  }

  const memory = new Map();

  return {
    persistent: Boolean(backend),
    get(key, fallback) {
      try {
        const raw = backend ? backend.getItem(key) : (memory.has(key) ? memory.get(key) : null);
        if (raw == null) return fallback;
        return JSON.parse(raw);
      } catch (err) {
        return fallback;
      }
    },
    set(key, value) {
      const raw = JSON.stringify(value);
      if (backend) {
        try {
          backend.setItem(key, raw);
          return true;
        } catch (err) {
          /* quota or privacy error — keep going in memory */
        }
      }
      memory.set(key, raw);
      return false;
    }
  };
})();
