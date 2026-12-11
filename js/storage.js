const STORAGE_KEYS = {
    settings: "focazzi_settings",
    todos: "focazzi_todos",
    stats: "focazzi_stats",
    prayers: "focazzi_prayers",
    worship: "focazzi_worship",
    periods: "focazzi_periods",
    journal: "focazzi_cycle_journal",
};

const LEGACY_STORAGE_KEYS = {
    settings: "aziva_settings",
    todos: "aziva_todos",
    stats: "aziva_stats",
};

const DEFAULT_SETTINGS = {
    focusDuration: 25,
    shortBreakDuration: 5,
    longBreakDuration: 15,
    pomodoroInterval: 4,
    autoStartFocus: true,
    autoStartBreak: true,
    soundNotification: true,
};

// ---------- Fungsi dasar ----------

function readStorage(key, fallback) {
    try {
        const raw = localStorage.getItem(key);
        if (raw === null) return fallback;
        return JSON.parse(raw);
    } catch (error) {
        // JSON rusak, atau localStorage diblokir (mode private, dsb.)
        console.warn("Gagal membaca " + key + ":", error);
        return fallback;
    }
}

function writeStorage(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value));
        return true;
    } catch (error) {
        console.warn("Gagal menyimpan " + key + ":", error);
        return false;
    }
}

function migrateLegacyKeys() {
    try {
        Object.keys(LEGACY_STORAGE_KEYS).forEach(function (name) {
            const oldValue = localStorage.getItem(LEGACY_STORAGE_KEYS[name]);
            if (oldValue !== null && localStorage.getItem(STORAGE_KEYS[name]) === null) {
                localStorage.setItem(STORAGE_KEYS[name], oldValue);
            }
        });
    } catch (error) {
        console.warn("Gagal memindahkan data lama:", error);
    }
}

migrateLegacyKeys();

// ---------- Settings ----------

function loadSettings() {
    const saved = readStorage(STORAGE_KEYS.settings, {});
    // Digabung dengan default, supaya kalau nanti ada setting baru
    // data lama tetap valid.
    return Object.assign({}, DEFAULT_SETTINGS, saved);
}

function saveSettings(settings) {
    writeStorage(STORAGE_KEYS.settings, settings);
}

// ---------- Todos ----------

function loadTodos() {
    const saved = readStorage(STORAGE_KEYS.todos, []);
    return Array.isArray(saved) ? saved : [];
}

function saveTodos(todos) {
    writeStorage(STORAGE_KEYS.todos, todos);
}

// ---------- Statistik ----------

const DEFAULT_STATS = {
    sessionsCompletedToday: 0,
    lastSessionDate: "", // YYYY-MM-DD, tanggal sesi fokus terakhir selesai
    history: {},         // { "YYYY-MM-DD": { sessions, focusMinutes } }
};

function loadStats() {
    const saved = readStorage(STORAGE_KEYS.stats, {});
    const history = saved.history;

    const stats = {
        sessionsCompletedToday: Number(saved.sessionsCompletedToday) || 0,
        lastSessionDate: typeof saved.lastSessionDate === "string" ? saved.lastSessionDate : "",
        history: history && typeof history === "object" && !Array.isArray(history) ? history : {},
    };

    if (stats.lastSessionDate && !stats.history[stats.lastSessionDate]) {
        stats.history[stats.lastSessionDate] = {
            sessions: stats.sessionsCompletedToday,
            focusMinutes: 0,
        };
    }

    const today = getTodayString();
    stats.cycleSessions = Number.isInteger(saved.cycleSessions)
        ? saved.cycleSessions : Number(stats.history[today]?.sessions) || 0;
    return stats;
}

function saveStats(stats) {
    writeStorage(STORAGE_KEYS.stats, stats);
}

// ---------- Prayer tracker ----------

function loadPrayers() {
    const saved = readStorage(STORAGE_KEYS.prayers, {});
    const prayers = {};

    if (saved && typeof saved === "object" && !Array.isArray(saved)) {
        Object.keys(saved).forEach(function (date) {
            if (Array.isArray(saved[date])) prayers[date] = saved[date];
        });
    }

    return prayers;
}

function savePrayers(prayers) {
    writeStorage(STORAGE_KEYS.prayers, prayers);
}
// A journal or stats update always reads the latest state inside the lock.
async function withStorageLock(key, commit) {
    try {
        if (navigator.locks) return await navigator.locks.request(key, commit);
    } catch (error) {
        if (error.name !== "SecurityError") throw error;
    }
    return commit();
}
