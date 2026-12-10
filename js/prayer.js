// ---------- Prayer tracker ----------

const PRAYERS = [
    { id: "fajr", name: "Fajr" },
    { id: "dhuhr", name: "Dhuhr" },
    { id: "asr", name: "Asr" },
    { id: "maghrib", name: "Maghrib" },
    { id: "isha", name: "Isha" },
];

// { "YYYY-MM-DD": ["fajr", "dhuhr", ...] }, hanya salat yang sudah ditandai
const prayerState = {};

function getPrayersDone(dateString) {
    const done = prayerState[dateString];
    if (!Array.isArray(done)) return [];

    return done.filter(function (id) {
        return PRAYERS.some(function (prayer) { return prayer.id === id; });
    });
}

// Tandai / batalkan salat di tanggal tertentu. Tanggal yang belum datang diabaikan.
function togglePrayer(dateString, prayerId) {
    if (dateString > getTodayString() || periodOn(dateString)) return;

    const done = getPrayersDone(dateString);
    const index = done.indexOf(prayerId);

    if (index === -1) {
        done.push(prayerId);
    } else {
        done.splice(index, 1);
    }

    if (done.length) {
        prayerState[dateString] = done;
    } else {
        delete prayerState[dateString];
    }

    savePrayers(prayerState);
}

// 7 hari terakhir (termasuk hari ini), urut dari yang terlama
function getPrayerWeek() {
    const now = new Date();
    const days = [];

    for (let i = 6; i >= 0; i--) {
        const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
        const key = getDateString(date);
        days.push({ date: key, done: getPrayersDone(key), period: Boolean(periodOn(key)) });
    }

    return days;
}
