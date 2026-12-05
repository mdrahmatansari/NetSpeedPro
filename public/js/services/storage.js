const HISTORY_KEY = 'netspeedpro_test_history_v1';
const SETTINGS_KEY = 'netspeedpro_settings_v1';

export const DEFAULT_SETTINGS = {
  unit: 'Mbps',
  duration: 10,
  parallelStreams: 6,
  saveHistory: true,
  language: 'en',
  serverId: 'cloudflare-edge'
};

export const storageService = {
  getHistory() {
    try {
      const data = localStorage.getItem(HISTORY_KEY);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  },

  saveHistory(item) {
    try {
      const settings = this.getSettings();
      if (!settings.saveHistory) return this.getHistory();

      const history = this.getHistory();
      const newEntry = {
        id: 'test_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8),
        timestamp: new Date().toISOString(),
        formattedDate: new Intl.DateTimeFormat(undefined, {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        }).format(new Date()),
        ...item
      };

      const updated = [newEntry, ...history.slice(0, 49)];
      localStorage.setItem(HISTORY_KEY, JSON.stringify(updated));
      return updated;
    } catch {
      return [];
    }
  },

  deleteHistoryItem(id) {
    try {
      const history = this.getHistory().filter(item => item.id !== id);
      localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
      return history;
    } catch {
      return [];
    }
  },

  clearHistory() {
    try {
      localStorage.removeItem(HISTORY_KEY);
      return [];
    } catch {
      return [];
    }
  },

  getSettings() {
    try {
      const data = localStorage.getItem(SETTINGS_KEY);
      if (!data) return { ...DEFAULT_SETTINGS };
      const parsed = JSON.parse(data);
      return {
        unit: parsed.unit || DEFAULT_SETTINGS.unit,
        duration: Number(parsed.duration) || DEFAULT_SETTINGS.duration,
        parallelStreams: Number(parsed.parallelStreams) || DEFAULT_SETTINGS.parallelStreams,
        saveHistory: typeof parsed.saveHistory === 'boolean' ? parsed.saveHistory : DEFAULT_SETTINGS.saveHistory,
        language: parsed.language || DEFAULT_SETTINGS.language,
        serverId: parsed.serverId || DEFAULT_SETTINGS.serverId
      };
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  },

  saveSettings(partial) {
    try {
      const updated = { ...this.getSettings(), ...partial };
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(updated));
      return updated;
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  },

  formatSpeed(mbps, unit = 'Mbps') {
    const val = parseFloat(mbps) || 0;
    if (unit === 'MB/s') return (val / 8).toFixed(2);
    if (unit === 'Gbps') return (val / 1000).toFixed(3);
    return val >= 100 ? val.toFixed(1) : val.toFixed(2);
  },

  formatBytes(bytes) {
    if (!bytes || bytes <= 0) return '0 MB';
    const mb = bytes / (1024 * 1024);
    if (mb >= 1000) return (mb / 1024).toFixed(2) + ' GB';
    return mb.toFixed(1) + ' MB';
  }
};
