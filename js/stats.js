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

function getStatsDay(date) {
    const entry = statsState.history[date];
    return { date, sessions: Number(entry?.sessions) || 0, focusMinutes: dayFocusSeconds(entry) / 60 };
}

function daysFrom(start, count) {
    const date = new Date(start);
    const days = [];
    while (days.length < count && getDateString(date) <= getTodayString()) {
        days.push(getStatsDay(getDateString(date)));
        date.setDate(date.getDate() + 1);
    }
    return days;
}

function getLastDays(count) {
    const start = parseDateString(getTodayString());
    start.setDate(start.getDate() - count + 1);
    return daysFrom(start, count);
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
    return Number(entry?.sessions) || 0;
}
// Old records only know the daily total in minutes.
function dayFocusSeconds(entry) {
    return entry ? entry.focusSeconds ?? (Number(entry.focusMinutes) || 0) * 60 : 0;
}

// Split active stretches before storage, using the clock and calendar at recording time.
// Millisecond carry keeps the total equal to the elapsed stopwatch seconds across pauses.
function splitFocusSpans(spans) {
    const pieces = [];
    let carry = 0;
    for (const [start, stop] of spans) {
        let at = start;
        while (at < stop) {
            const when = new Date(at);
            const hour = when.getHours();
            const within = (when.getMinutes() * 60 + when.getSeconds()) * 1000 + when.getMilliseconds();
            const end = Math.min(stop, at + 3600000 - within);
            const length = end - at;
            const seconds = Math.floor((carry + length) / 1000);
            carry = (carry + length) % 1000;
            if (seconds) {
                const from = hour * 3600 + within / 1000;
                pieces.push({ date: getDateString(when), hour, from, to: from + length / 1000, seconds });
            }
            at = end;
        }
    }
    return pieces;
}

function recordFocusTime(taskId, spans, completedSession = false) {
    const pieces = splitFocusSpans(spans);
    if (!pieces.length && !completedSession) return;
    const taskName = todoList.find(item => item.id === taskId)?.text || "Study";
    const last = spans[spans.length - 1];
    const finishDate = last ? getDateString(new Date(last[1])) : getTodayString();

    function apply(stats) {
        function entryFor(date) {
            return stats.history[date] ??= { sessions: 0, focusMinutes: 0 };
        }
        for (const { date, hour, from, to, seconds } of pieces) {
            const day = entryFor(date);
            day.focusSeconds = dayFocusSeconds(day) + seconds;
            day.focusMinutes = day.focusSeconds / 60;
            (day.intervals ??= []).push({ hour, from, to, seconds, taskId, name: taskName });
            const allocations = day.allocations ??= [];
            let bucket = allocations.find(item => item.taskId === taskId);
            if (!bucket) {
                bucket = { taskId, seconds: 0 };
                allocations.push(bucket);
            }
            bucket.name = taskName;
            bucket.seconds += seconds;
        }
        if (completedSession) {
            const day = entryFor(finishDate);
            day.sessions = (Number(day.sessions) || 0) + 1;
            stats.cycleSessions++;
            if (!stats.lastSessionDate || finishDate >= stats.lastSessionDate) {
                stats.lastSessionDate = finishDate;
                stats.sessionsCompletedToday = day.sessions;
            }
        }
    }

    return withStorageLock(STORAGE_KEYS.stats, () => {
        const latest = loadStats();
        apply(latest);
        const saved = writeStorage(STORAGE_KEYS.stats, latest);
        Object.assign(statsState, latest);
        refreshFocusStats();
        document.getElementById("focus-storage-feedback").textContent = saved
            ? "" : "Focus time could not be saved. Check browser storage.";
        return getCycleProgress();
    });
}

// A full cycle stays visible through the long break and a reload. Starting
// the next focus clears only the completed cycle, keeping daily counts intact.
function startNextCycle() {
    const expected = statsState.cycleSessions;
    return withStorageLock(STORAGE_KEYS.stats, () => {
        const latest = loadStats();
        if (latest.cycleSessions !== expected) return;
        latest.cycleSessions = 0;
        if (writeStorage(STORAGE_KEYS.stats, latest)) {
            Object.assign(statsState, latest);
            renderSessionTracker();
        }
    });
}

function refreshFocusStats() {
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
        add("legacy", "Study", dayFocusSeconds(entry) - attributed);
    }
    return [...buckets.values()].sort((a, b) => b.seconds - a.seconds);
}

function renderAllocation(days, rangeLabel) {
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
    document.getElementById("allocation-range").textContent = rangeLabel;
    document.getElementById("allocation-empty").hidden = total > 0;
}
