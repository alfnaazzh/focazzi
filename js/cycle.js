let periodDays = loadPeriodDays();
let cycleDate = "";
const cycleCalendar = document.getElementById("cycle-calendar");
const periodCheckbox = document.getElementById("period-today");
const journalFeedback = document.getElementById("journal-feedback");
const noteField = document.getElementById("cycle-note");
const saveNoteButton = document.getElementById("save-note");
const noteDrafts = new Map();
const pendingNotes = new Set();
const journalTimeFormat = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit" });
const moodOptions = document.getElementById("mood-options");
const moods = [["Happy", "😊"], ["Upset", "😔"], ["Angry", "😠"], ["Calm", "😌"]];

function loadPeriodDays() {
    const stored = readStorage(STORAGE_KEYS.periods, null);
    if (!Array.isArray(stored)) return new Set(stored?.days || []);

    // Earlier versions stored ranges. Freeze an open range on upgrade so only
    // explicitly checked dates are added from tomorrow onward.
    const days = new Set();
    const today = getTodayString();
    for (const period of stored) {
        if (!period?.start) continue;
        const last = period.end && period.end < today ? period.end : today;
        const date = parseDateString(period.start);
        for (let key = period.start; key <= last; key = getDateString(date)) {
            days.add(key);
            date.setDate(date.getDate() + 1);
        }
    }
    savePeriodDays(days);
    return days;
}

function savePeriodDays(days) {
    writeStorage(STORAGE_KEYS.periods, { days: [...days].sort() });
}

function periodOn(date) {
    return periodDays.has(date);
}

function longDate(date) {
    return parseDateString(date).toLocaleDateString("en-US", { weekday: "short", month: "long", day: "numeric", year: "numeric" });
}

function openCycle(date = getTodayString()) {
    cycleDate = date;
    periodDays = loadPeriodDays();
    document.getElementById("period-date").textContent = longDate(date);
    periodCheckbox.checked = periodOn(date);
    document.getElementById("journal-date").textContent = historyDateFormat.format(parseDateString(date));
    noteField.value = noteDrafts.get(date) || "";
    updateSaveButton();
    refreshJournal();
    journalFeedback.textContent = "";
}

function refreshJournal() {
    const entries = readStorage(STORAGE_KEYS.journal, {});
    renderMoods(entries[cycleDate]?.mood);
    renderCycleCalendar(entries);
    renderNoteHistory(entries);
}

function renderCycleCalendar(entries = readStorage(STORAGE_KEYS.journal, {})) {
    const date = parseDateString(cycleDate);
    const year = date.getFullYear();
    const month = date.getMonth();
    const today = getTodayString();
    document.getElementById("cycle-month").textContent = date.toLocaleDateString("en-US", { month: "long", year: "numeric" });
    document.getElementById("cycle-next").disabled = cycleDate.slice(0, 7) >= today.slice(0, 7);
    const cells = document.createDocumentFragment();
    for (const label of ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"]) {
        const heading = document.createElement("span");
        heading.className = "calendar-weekday";
        heading.textContent = label;
        cells.append(heading);
    }
    for (let day = 1; day <= new Date(year, month + 1, 0).getDate(); day++) {
        const current = new Date(year, month, day);
        const key = getDateString(current);
        const period = Boolean(periodOn(key));
        const button = document.createElement("button");
        button.type = "button";
        button.className = "calendar-day";
        button.classList.toggle("period-day", period);
        button.classList.toggle("has-journal", Boolean(entries[key]));
        button.disabled = key > today;
        button.dataset.date = key;
        button.setAttribute("aria-pressed", String(key === cycleDate));
        if (key === today) button.setAttribute("aria-current", "date");
        button.setAttribute("aria-label", longDate(key) + (period ? ", period" : "") + (entries[key] ? ", journal entry" : ""));
        if (day === 1) button.style.gridColumnStart = current.getDay() + 1;
        button.textContent = day;
        cells.append(button);
    }
    cycleCalendar.replaceChildren(cells);
}

cycleCalendar.addEventListener("click", event => {
    const day = event.target.closest("button[data-date]");
    if (!day) return;
    openCycle(day.dataset.date);
    cycleCalendar.querySelector('[aria-pressed="true"]').focus();
});

function changeCycleMonth(delta) {
    const date = parseDateString(cycleDate);
    openCycle(getDateString(new Date(date.getFullYear(), date.getMonth() + delta, 1)));
}

document.getElementById("cycle-prev").addEventListener("click", () => changeCycleMonth(-1));
document.getElementById("cycle-next").addEventListener("click", () => changeCycleMonth(1));

periodCheckbox.addEventListener("change", () => {
    periodDays = loadPeriodDays();
    if (periodCheckbox.checked) periodDays.add(cycleDate);
    else periodDays.delete(cycleDate);
    savePeriodDays(periodDays);
    renderCycleCalendar();
});

function renderMoods(selected) {
    for (const button of moodOptions.children) {
        button.setAttribute("aria-pressed", String(button.value === selected));
    }
}

const notesHistoryMonth = bindHistoryMonth("notes", () => {
    renderNoteHistory(readStorage(STORAGE_KEYS.journal, {}));
});

function renderNoteHistory(entries) {
    const month = notesHistoryMonth();
    const notes = [];
    for (const [date, entry] of Object.entries(entries)) {
        if (!date.startsWith(month + "-")) continue;
        // Older notes only have the selected journal date.
        if (entry.note?.trim()) {
            notes.push({ date, text: entry.note, mood: entry.mood, stamp: parseDateString(date) });
        }
        for (const note of identifiedEntries(entry.notes || [])) {
            notes.push({ ...note, date, stamp: new Date(note.createdAt) });
        }
    }
    notes.reverse().sort((a, b) => b.stamp - a.stamp);
    const items = document.createDocumentFragment();
    for (const note of notes) {
        const item = document.createElement("li");
        item.className = "history-entry";
        const content = document.createElement("div");
        if (note.createdAt) {
            const time = document.createElement("time");
            time.dateTime = note.createdAt;
            time.textContent = historyDateFormat.format(note.stamp) + " · " + journalTimeFormat.format(note.stamp);
            content.append(time);
        }
        if (note.mood) {
            const caption = document.createElement("p");
            caption.className = "card-caption";
            caption.textContent = note.mood;
            content.append(caption);
        }
        const body = document.createElement("p");
        body.className = "note-body";
        body.textContent = note.text;
        content.append(body);
        item.append(content, historyActions("Options for note: " + note.text.slice(0, 70), () => deleteNote(note)));
        items.append(item);
    }
    document.getElementById("notes-history").replaceChildren(items);
    document.getElementById("notes-empty").hidden = notes.length > 0;
}

function deleteNote(note) {
    return updateJournal(note.date, entry => {
        if (note.id) {
            entry.notes = identifiedEntries(entry.notes || []).filter(item => item.id !== note.id);
            if (!entry.notes.length) delete entry.notes;
        } else if (entry.note === note.text) {
            delete entry.note;
        }
    });
}

async function updateJournal(date, edit, showNoteMonth = false) {
    function commit() {
        const entries = readStorage(STORAGE_KEYS.journal, {});
        const entry = entries[date] || {};
        edit(entry);
        if (entry.mood || entry.note || entry.notes?.length) entries[date] = entry;
        else delete entries[date];
        return writeStorage(STORAGE_KEYS.journal, entries);
    }

    const saved = await withStorageLock(STORAGE_KEYS.journal, commit);
    if (saved) {
        if (showNoteMonth && cycleDate === date) notesHistoryMonth(date.slice(0, 7));
        refreshJournal();
    } else if (cycleDate === date) journalFeedback.textContent = "Couldn’t save. Check browser storage and try again.";
    return saved;
}

for (const [name, emoji] of moods) {
    const button = document.createElement("button");
    button.className = "mood-choice";
    button.type = "button";
    button.value = name;
    const face = document.createElement("span");
    face.textContent = emoji;
    face.setAttribute("aria-hidden", "true");
    button.append(face, name);
    button.addEventListener("click", async () => {
        const date = cycleDate;
        const saved = await updateJournal(date, day => { day.mood = day.mood === name ? "" : name; });
        if (saved && cycleDate === date) journalFeedback.textContent = "Mood saved.";
    });
    moodOptions.append(button);
}

function updateSaveButton() {
    saveNoteButton.disabled = !noteField.value.trim() || pendingNotes.has(cycleDate);
}

noteField.addEventListener("input", () => {
    if (noteField.value) noteDrafts.set(cycleDate, noteField.value);
    else noteDrafts.delete(cycleDate);
    journalFeedback.textContent = "";
    updateSaveButton();
});

document.getElementById("note-form").addEventListener("submit", async event => {
    event.preventDefault();
    const date = cycleDate;
    const draft = noteField.value;
    const text = draft.trim();
    if (!text || pendingNotes.has(date)) return;
    pendingNotes.add(date);
    updateSaveButton();
    try {
        const saved = await updateJournal(date, entry => {
            entry.notes ??= [];
            entry.notes.push({ id: newHistoryId(), text, mood: entry.mood || "", createdAt: new Date().toISOString() });
        }, true);
        if (saved && noteDrafts.get(date) === draft) {
            noteDrafts.delete(date);
            if (cycleDate === date) {
                noteField.value = "";
                journalFeedback.textContent = "Note saved.";
            }
        }
    } finally {
        pendingNotes.delete(date);
        updateSaveButton();
    }
});
