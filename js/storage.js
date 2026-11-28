// Storage layer: satu-satunya file yang boleh menyentuh localStorage.
// Model (timer.js, todo.js) dan View (ui.js) tidak boleh memanggil localStorage langsung.

const STORAGE_KEYS = {
    settings: "aziva_settings",
    todos: "aziva_todos",
    stats: "aziva_stats", // disiapkan untuk v2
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
    } catch (error) {
        console.warn("Gagal menyimpan " + key + ":", error);
    }
}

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
};

function loadStats() {
    const saved = readStorage(STORAGE_KEYS.stats, {});
    return {
        sessionsCompletedToday: Number(saved.sessionsCompletedToday) || 0,
        lastSessionDate: typeof saved.lastSessionDate === "string" ? saved.lastSessionDate : "",
    };
}

function saveStats(stats) {
    writeStorage(STORAGE_KEYS.stats, stats);
}