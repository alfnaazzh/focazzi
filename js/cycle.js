let periodDays = loadPeriodDays();
let cycleDate = "";
const cycleCalendar = document.getElementById("cycle-calendar");
const periodCheckbox = document.getElementById("period-today");
const journalFeedback = document.getElementById("journal-feedback");
const noteField = document.getElementById("cycle-note");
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
    renderCycleCalendar();
    document.getElementById("period-date").textContent = longDate(date);
    periodCheckbox.checked = periodOn(date);
    const entry = readStorage(STORAGE_KEYS.journal, {})[date];
    document.getElementById("journal-date").textContent = longDate(date);
    noteField.value = entry?.note || "";
    renderMoods(entry?.mood);
    journalFeedback.textContent = "";
}

function renderCycleCalendar() {
    const date = parseDateString(cycleDate);
    const year = date.getFullYear();
    const month = date.getMonth();
    const today = getTodayString();
    const entries = readStorage(STORAGE_KEYS.journal, {});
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

function updateJournal(edit) {
    const entries = readStorage(STORAGE_KEYS.journal, {});
    const entry = entries[cycleDate] || {};
    edit(entry);
    if (entry.mood || entry.note) entries[cycleDate] = entry;
    else delete entries[cycleDate];
    writeStorage(STORAGE_KEYS.journal, entries);
    const day = cycleCalendar.querySelector('[aria-pressed="true"]');
    if (day) {
        day.classList.toggle("has-journal", Boolean(entries[cycleDate]));
        day.setAttribute("aria-label", longDate(cycleDate) + (periodOn(cycleDate) ? ", period" : "") + (entries[cycleDate] ? ", journal entry" : ""));
    }
    journalFeedback.textContent = "Saved.";
    return entry;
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
    button.addEventListener("click", () => {
        const entry = updateJournal(day => { day.mood = day.mood === name ? "" : name; });
        renderMoods(entry.mood);
    });
    moodOptions.append(button);
}
noteField.addEventListener("input", () => { updateJournal(day => { day.note = noteField.value; }); });
