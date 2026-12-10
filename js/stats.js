// ---------- Productivity stats ----------

function getDateString(date) {
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return date.getFullYear() + "-" + month + "-" + day;
}

function parseDateString(dateString) {
    const parts = dateString.split("-").map(Number);
    return new Date(parts[0], parts[1] - 1, parts[2]);
}

// Data per hari untuk n hari terakhir (termasuk hari ini), urut dari yang terlama
function getLastDays(n) {
    const now = new Date();
    const days = [];

    for (let i = n - 1; i >= 0; i--) {
        const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
        const key = getDateString(date);
        const entry = statsState.history[key];

        days.push({
            date: key,
            sessions: entry ? entry.sessions : 0,
            focusMinutes: dayFocusSeconds(entry) / 60,
        });
    }

    return days;
}

// Total sesi, total menit, rata-rata menit per hari, dan jumlah hari aktif
function getStatsSummary(days) {
    const totalSessions = days.reduce(function (sum, day) { return sum + day.sessions; }, 0);
    const totalMinutes = days.reduce(function (sum, day) { return sum + day.focusMinutes; }, 0);
    const activeDays = days.filter(function (day) { return day.sessions > 0; }).length;

    return {
        totalSessions: totalSessions,
        totalMinutes: totalMinutes,
        averageMinutes: days.length ? Math.round(totalMinutes / days.length) : 0,
        activeDays: activeDays,
    };
}

// Jumlah hari berturut-turut dengan minimal satu sesi.
// Hari ini yang masih kosong tidak memutus streak.
function getStreak() {
    const now = new Date();
    let offset = 0;
    let streak = 0;

    if (getSessionsOnDate(getDateString(now)) === 0) offset = 1;

    while (true) {
        const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset);
        if (getSessionsOnDate(getDateString(date)) === 0) break;
        streak += 1;
        offset += 1;
    }

    return streak;
}

function getSessionsOnDate(dateString) {
    const entry = statsState.history[dateString];
    return entry ? entry.sessions : 0;
}
// Old records only know the daily total in minutes.
function dayFocusSeconds(entry) {
    return entry ? entry.focusSeconds ?? (Number(entry.focusMinutes) || 0) * 60 : 0;
}

function recordFocusTime(taskId, seconds, completedSession = false) {
    const today = getTodayString();
    Object.assign(statsState, loadStats());
    const entry = statsState.history[today] ??= { sessions: 0, focusMinutes: 0 };
    entry.focusSeconds = dayFocusSeconds(entry) + seconds;
    entry.focusMinutes = entry.focusSeconds / 60;
    if (seconds > 0) {
        const allocations = entry.allocations ??= [];
        const task = todoList.find(item => item.id === taskId);
        let bucket = allocations.find(item => item.taskId === taskId);
        if (!bucket) {
            bucket = { taskId, name: task?.text || "Study", seconds: 0 };
            allocations.push(bucket);
        }
        if (task) bucket.name = task.text;
        bucket.seconds += seconds;
    }
    if (completedSession) {
        statsState.sessionsCompletedToday = getSessionsToday() + 1;
        statsState.lastSessionDate = today;
        entry.sessions += 1;
    }
    saveStats(statsState);
    renderFocusToday();
    renderSessionTracker();
    if (!document.getElementById("view-stats").hidden) renderStats();
}

function getAllocation(days) {
    const buckets = new Map();
    function add(key, name, seconds) {
        if (seconds <= 0) return;
        const old = buckets.get(key);
        buckets.set(key, { key, name, seconds: seconds + (old?.seconds || 0) });
    }
    for (const day of days) {
        const entry = statsState.history[day.date];
        if (!entry) continue;
        let attributed = 0;
        for (const item of entry.allocations || []) {
            const task = todoList.find(task => task.id === item.taskId);
            add(item.taskId, task?.text || item.name, item.seconds);
            attributed += item.seconds;
        }
        add("legacy", "Earlier focus", dayFocusSeconds(entry) - attributed);
    }
    return [...buckets.values()].sort((a, b) => b.seconds - a.seconds);
}

function renderAllocation(days) {
    const buckets = getAllocation(days);
    const total = buckets.reduce((sum, item) => sum + item.seconds, 0);
    const colors = ["#484c7f", "#b27794", "#627d91", "#a38cb5", "#ab825e", "#70988b"];
    const ring = document.getElementById("allocation-ring");
    const legend = document.getElementById("allocation-legend");
    const stops = [];
    let elapsed = 0;
    legend.replaceChildren();
    buckets.forEach((item, index) => {
        const color = colors[index] || 'hsl(' + (index * 137.5 % 360) + ' 32% 55%)';
        const start = 100 * elapsed / total;
        elapsed += item.seconds;
        stops.push(color + " " + start + "% " + (100 * elapsed / total) + "%");
        const row = document.createElement("li");
        const dot = document.createElement("i");
        dot.style.background = color;
        const label = document.createElement("span");
        label.textContent = item.name;
        const amount = document.createElement("strong");
        const share = item.seconds / total * 100;
        amount.textContent = (share < 0.1 ? "<0.1" : Number(share.toFixed(1))) + "%";
        row.append(dot, label, amount);
        row.title = item.name + " · " + formatStopwatch(item.seconds);
        legend.append(row);
    });
    ring.style.background = stops.length ? "conic-gradient(" + stops.join(", ") + ")" : "";
    document.getElementById("allocation-total").textContent = formatFocusMinutes(total / 60);
    document.getElementById("allocation-range").textContent = statsRange === 1 ? "Today" : "Last " + statsRange + " days";
    document.getElementById("allocation-empty").hidden = total > 0;
}
