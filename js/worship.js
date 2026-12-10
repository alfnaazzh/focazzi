// Per local calendar date: optional worship checkmarks and a Qur'an bookmark.
const worshipChoices = ["Dhuha", "Tahajjud", "Witr", "Dhikr", "Sadaqah"];
const worshipOptions = document.getElementById("worship-options");
const surahField = document.getElementById("quran-surah");
const ayahField = document.getElementById("quran-ayah");
let worshipDate = "";

function updateWorshipDay(update) {
    const date = prayerViewDate;
    const days = readStorage(STORAGE_KEYS.worship, {});
    const day = days[date] || {};
    update(day);
    delete day.read; // Obsolete manual checkmark from earlier releases.
    if (day.bookmark || day.checked?.length) days[date] = day;
    else delete days[date];
    writeStorage(STORAGE_KEYS.worship, days);
    return days;
}

function renderWorshipChecks(checked) {
    for (const button of worshipOptions.children) {
        button.setAttribute("aria-pressed", String(checked.includes(button.value)));
    }
}

for (const name of worshipChoices) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "choice-chip";
    button.value = name;
    button.textContent = name;
    button.addEventListener("click", () => {
        const days = updateWorshipDay(day => {
            const selected = new Set(day.checked);
            if (selected.has(name)) selected.delete(name);
            else selected.add(name);
            day.checked = [...selected];
        });
        renderWorshipChecks(days[prayerViewDate]?.checked || []);
    });
    worshipOptions.append(button);
}

SURAHS.forEach((surah, index) => {
    surahField.add(new Option((index + 1) + ". " + surah.name, String(index + 1)));
});

function updateAyahLimit() {
    ayahField.max = SURAHS[Number(surahField.value) - 1].verses;
    ayahField.placeholder = "1–" + ayahField.max;
}

surahField.addEventListener("change", () => {
    updateAyahLimit();
    ayahField.value = "";
    document.getElementById("quran-feedback").textContent = "";
});

function renderBookmark(days, date) {
    const bookmarkDate = Object.keys(days).filter(key => key <= date && days[key]?.bookmark).sort().pop();
    const bookmark = days[bookmarkDate]?.bookmark;
    document.getElementById("reading-date").textContent = longDate(date);
    const summary = document.getElementById("quran-bookmark");
    if (bookmark) {
        const name = SURAHS[bookmark.surah - 1].name;
        const when = parseDateString(bookmarkDate).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
        summary.textContent = "Last bookmark · " + name + ", ayah " + bookmark.ayah + " · " + when;
    } else {
        summary.textContent = "Record the last ayah you read.";
    }
    surahField.value = bookmark?.surah || 1;
    updateAyahLimit();
    ayahField.value = bookmarkDate === date ? bookmark.ayah : "";
    document.getElementById("quran-clear").hidden = bookmarkDate !== date;
}

document.getElementById("quran-form").addEventListener("submit", event => {
    event.preventDefault();
    const bookmark = { surah: Number(surahField.value), ayah: Number(ayahField.value) };
    const days = updateWorshipDay(day => {
        day.bookmark = bookmark;
    });
    showReadingWindow(prayerViewDate, days);
    renderBookmark(days, prayerViewDate);
    document.getElementById("quran-feedback").textContent = "Bookmark saved.";
});

document.getElementById("quran-clear").addEventListener("click", () => {
    const days = updateWorshipDay(day => {
        delete day.bookmark;
    });
    renderReadingGrid(days);
    renderBookmark(days, prayerViewDate);
    document.getElementById("quran-feedback").textContent = "Bookmark cleared.";
});

function renderWorship(date, refresh = false) {
    const days = readStorage(STORAGE_KEYS.worship, {});
    renderWorshipChecks(days[date]?.checked || []);
    if (worshipDate === date && !refresh) return;
    if (worshipDate !== date) showReadingWindow(date, days);
    else renderReadingGrid(days);
    worshipDate = date;
    // ISO date at UTC midnight is only used to get a consecutive day number.
    const dayNumber = Math.floor(Date.parse(date + "T00:00:00Z") / 86400000);
    const verse = REMINDER_VERSES[((dayNumber % REMINDER_VERSES.length) + REMINDER_VERSES.length) % REMINDER_VERSES.length];
    document.getElementById("verse-arabic").textContent = verse.arabic;
    document.getElementById("verse-translation").textContent = verse.translation;
    document.getElementById("verse-english").textContent = verse.english;
    const reference = document.getElementById("verse-reference");
    reference.textContent = "QS. " + SURAHS[verse.surah - 1].name + " " + verse.surah + ":" + verse.ayah;
    reference.href = "https://quran.kemenag.go.id/quran/per-ayat/surah/" + verse.surah + "?from=" + verse.ayah + "&to=" + verse.ayah;
    renderBookmark(days, date);
    document.getElementById("quran-feedback").textContent = "";
}
