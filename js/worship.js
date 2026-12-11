// Per local calendar date: optional worship checkmarks and a Qur'an bookmark.
const worshipChoices = ["Dhuha", "Tahajjud", "Witr", "Dhikr", "Sadaqah"];
const worshipOptions = document.getElementById("worship-options");
const surahField = document.getElementById("quran-surah");
const ayahField = document.getElementById("quran-ayah");
let worshipDate = "";
let bookmarkEdited = false;

function updateWorshipDay(date, update) {
    return withStorageLock(STORAGE_KEYS.worship, () => {
        const days = readStorage(STORAGE_KEYS.worship, {});
        const day = days[date] || {};
        update(day);
        delete day.read; // Obsolete manual checkmark from earlier releases.
        if (day.bookmark || day.checked?.length) days[date] = day;
        else delete days[date];
        return writeStorage(STORAGE_KEYS.worship, days) ? days : null;
    });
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
    button.addEventListener("click", async () => {
        const days = await updateWorshipDay(prayerViewDate, day => {
            const selected = new Set(day.checked);
            if (selected.has(name)) selected.delete(name);
            else selected.add(name);
            day.checked = [...selected];
        });
        if (days) renderWorshipChecks(days[prayerViewDate]?.checked || []);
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

ayahField.addEventListener("input", () => { bookmarkEdited = true; });
surahField.addEventListener("change", () => {
    bookmarkEdited = true;
    updateAyahLimit();
    ayahField.value = "";
    document.getElementById("quran-feedback").textContent = "";
});

function renderBookmark(days, date, keepDraft = false) {
    const bookmarkDate = Object.keys(days).filter(key => key <= date && days[key]?.bookmark).sort().pop();
    const bookmark = days[bookmarkDate]?.bookmark;
    document.getElementById("reading-date").textContent = longDate(date);
    const summary = document.getElementById("quran-bookmark");
    if (bookmark) {
        const name = SURAHS[bookmark.surah - 1].name;
        const when = parseDateString(bookmarkDate).toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" });
        summary.textContent = "Last bookmark · " + name + ", ayah " + bookmark.ayah + " · " + when;
    } else {
        summary.textContent = "Record the last ayah you read.";
    }
    if (!keepDraft || !bookmarkEdited) {
        surahField.value = bookmark?.surah || 1;
        updateAyahLimit();
        ayahField.value = bookmarkDate === date ? bookmark.ayah : "";
        bookmarkEdited = false;
    }
    document.getElementById("quran-clear").hidden = bookmarkDate !== date;
}

function readingsForDay(day) {
    const readings = Array.isArray(day?.readings) ? day.readings : (day?.bookmark ? [day.bookmark] : []);
    return identifiedEntries(readings);
}

const quranHistoryMonth = bindHistoryMonth("quran", () => {
    renderQuranHistory(readStorage(STORAGE_KEYS.worship, {}));
});

function renderQuranHistory(days) {
    const month = quranHistoryMonth();
    const list = document.getElementById("quran-history");
    const items = document.createDocumentFragment();
    for (const date of Object.keys(days).filter(key => key.startsWith(month + "-")).sort().reverse()) {
        const readings = readingsForDay(days[date]);
        if (!readings.length) continue;
        const row = document.createElement("li");
        const time = document.createElement("time");
        time.dateTime = date;
        time.textContent = historyDateFormat.format(parseDateString(date));
        row.append(time);
        for (const reading of [...readings].reverse()) {
            const line = document.createElement("p");
            line.className = "note-body";
            line.textContent = SURAHS[reading.surah - 1].name + " · ayah " + reading.ayah;
            const entry = document.createElement("div");
            entry.className = "history-entry";
            entry.append(line, historyActions("Options for " + line.textContent, () => deleteReading(date, reading.id)));
            row.append(entry);
        }
        items.append(row);
    }
    list.replaceChildren(items);
    document.getElementById("quran-history-empty").hidden = list.children.length > 0;
}

function updateReadings(date, update) {
    return updateWorshipDay(date, day => {
        const readings = readingsForDay(day);
        update(readings);
        if (readings.length) {
            day.readings = readings;
            day.bookmark = readings[readings.length - 1];
        } else {
            delete day.readings;
            delete day.bookmark;
        }
    });
}

async function deleteReading(date, id) {
    const days = await updateReadings(date, readings => {
        const index = readings.findIndex(reading => reading.id === id);
        if (index !== -1) readings.splice(index, 1);
    });
    if (!days) return false;
    renderQuranHistory(days);
    renderReadingGrid(days);
    renderBookmark(days, prayerViewDate, true);
    return true;
}

async function changeReading(update, message, button) {
    const date = prayerViewDate;
    button.disabled = true;
    try {
        const days = await updateReadings(date, update);
        if (!days) {
            document.getElementById("quran-feedback").textContent = "Couldn’t save. Check browser storage and try again.";
            return;
        }
        if (prayerViewDate === date) {
            quranHistoryMonth(date.slice(0, 7));
            showReadingWindow(date, days);
            renderBookmark(days, date);
            document.getElementById("quran-feedback").textContent = message;
        }
        renderQuranHistory(days);
    } finally {
        button.disabled = false;
    }
}

document.getElementById("quran-form").addEventListener("submit", event => {
    event.preventDefault();
    const button = event.currentTarget.querySelector('button[type="submit"]');
    if (button.disabled) return;
    const bookmark = { id: newHistoryId(), surah: Number(surahField.value), ayah: Number(ayahField.value) };
    changeReading(readings => readings.push(bookmark), "Bookmark saved.", button);
});

document.getElementById("quran-clear").addEventListener("click", event => {
    changeReading(readings => readings.pop(), "Last bookmark removed.", event.currentTarget);
});

function renderWorship(date, refresh = false) {
    const days = readStorage(STORAGE_KEYS.worship, {});
    renderWorshipChecks(days[date]?.checked || []);
    renderQuranHistory(days);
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
