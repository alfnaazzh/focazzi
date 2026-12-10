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
            focusMinutes: entry ? entry.focusMinutes : 0,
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