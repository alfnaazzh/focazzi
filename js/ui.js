function formatTime(totalSeconds) {
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function updateDocumentTitle() {
    if (stopwatchState.taskId !== null) {
        document.title = `${formatStopwatch(getStopwatchElapsed())} | Stopwatch - Focazzi`;
        return;
    }

    const time = formatTime(timerState.secondsRemaining);

    const modeName = {
        focus: "Focus",
        shortBreak: "Short Break",
        longBreak: "Long Break",
    };

    document.title = `${time} | ${modeName[timerState.mode]} - Focazzi`;
}

function renderTimer() {
    const timerDisplayEl = document.querySelector(".timer-display span");
    const stopwatchOn = stopwatchState.taskId !== null;

    // Stopwatch jalan: kartu menampilkan hitung maju, bukan hitung mundur Pomodoro
    timerDisplayEl.textContent = stopwatchOn
        ? formatStopwatch(getStopwatchElapsed())
        : formatTime(timerState.secondsRemaining);

    // Format jam (1:02:05) 
    document.querySelector(".timer-display").classList.toggle("is-long", timerDisplayEl.textContent.length > 5);

    renderSessionTracker();

    updateDocumentTitle();
    updateModeLabel();
}

function getFocusMinutesToday() {
    const entry = statsState.history[getTodayString()];
    return dayFocusSeconds(entry) / 60;
}

function formatFocusMinutes(totalMinutes) {
    if (totalMinutes > 0 && totalMinutes < 1) return Math.round(totalMinutes * 60) + "s";
    totalMinutes = Math.floor(totalMinutes);
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    if (hours === 0) return minutes + "m";
    return hours + "h " + minutes + "m";
}

function renderFocusToday() {
    const textEl = document.getElementById("focus-today-text");
    if (!textEl) return;

    const text = formatFocusMinutes(getFocusMinutesToday());
    if (textEl.textContent !== text) textEl.textContent = text;
    const count = document.getElementById("focus-streak-count");
    const streak = String(getStreak());
    if (count.textContent !== streak) count.textContent = streak;
}

function showView(name) {
    document.getElementById("focus-brand").hidden = name !== "focus";
    if (name === "cycle") openCycle();
    document.querySelectorAll(".view").forEach(function (view) {
        view.hidden = view.id !== "view-" + name;
    });

    document.querySelectorAll(".nav-item").forEach(function (button) {
        const active = button.dataset.view === name;
        button.classList.toggle("active", active);
        if (active) {
            button.setAttribute("aria-current", "page");
        } else {
            button.removeAttribute("aria-current");
        }
    });

    if (name === "stats") setStatsRange(1);
    if (name === "prayer") {
        prayerViewDate = getTodayString();
        renderPrayer();
    }
}

let statsRange = 1;
let selectedStatsDay = "";
let selectedHour = null;
const statsDaySelect = document.getElementById("stats-day");
const statsMonthInput = document.getElementById("stats-month");
const statsMonthToggle = document.getElementById("stats-month-toggle");
const statsMonthPanel = document.getElementById("stats-picker");
const statsDayLabel = new Intl.DateTimeFormat("en-US", { weekday: "long", month: "short", day: "numeric" });
let selectedStatsMonth = "";

function setStatsRange(range) {
    statsRange = range;
    selectedStatsMonth = "";
    setMonthPickerOpen(false);
    selectStatsDay("");
}

function selectStatsDay(date) {
    selectedStatsDay = date;
    selectedHour = null;
    renderStats();
}

function getRangeDays() {
    if (!selectedStatsMonth) return getLastDays(statsRange);
    const start = parseDateString(selectedStatsMonth + "-01");
    const length = new Date(start.getFullYear(), start.getMonth() + 1, 0).getDate();
    return daysFrom(start, length);
}

function setMonthPickerOpen(open) {
    statsMonthPanel.hidden = !open;
    statsMonthToggle.setAttribute("aria-expanded", String(open));
}

statsMonthToggle.addEventListener("click", () => {
    setMonthPickerOpen(statsMonthPanel.hidden);
    if (!statsMonthPanel.hidden) statsMonthInput.focus();
});

function selectStatsMonth(month) {
    selectedStatsMonth = month;
    setMonthPickerOpen(false);
    selectStatsDay("");
    statsMonthToggle.focus();
}

statsMonthInput.addEventListener("change", () => {
    const month = statsMonthInput.value;
    if (!month || (/^\d{4}-(0[1-9]|1[0-2])$/.test(month) && month <= statsMonthInput.max)) {
        selectStatsMonth(month);
    } else {
        statsMonthInput.value = selectedStatsMonth;
    }
});
document.getElementById("stats-rolling").addEventListener("click", () => selectStatsMonth(""));
statsDaySelect.addEventListener("change", () => selectStatsDay(statsDaySelect.value));

function renderDaySelect(days) {
    const options = [new Option("All 7 days", "")];
    for (const day of [...days].reverse()) {
        options.push(new Option(statsDayLabel.format(parseDateString(day.date)), day.date));
    }
    statsDaySelect.replaceChildren(...options);
    statsDaySelect.value = selectedStatsDay;
}

function renderStats() {
    const days = getRangeDays();
    if (selectedStatsDay && !days.some(day => day.date === selectedStatsDay)) {
        selectedStatsDay = "";
        selectedHour = null;
    }
    const dayKey = statsRange === 1 ? getTodayString() : selectedStatsDay;
    const visibleDays = dayKey ? [getStatsDay(dayKey)] : days;
    const summary = getStatsSummary(visibleDays);
    const streak = getStreak();
    let label = "Last " + statsRange + " days";
    if (dayKey) label = statsRange === 1 ? "Today" : longDate(dayKey);
    else if (selectedStatsMonth) label = parseDateString(selectedStatsMonth + "-01")
        .toLocaleDateString("en-US", { month: "long", year: "numeric" });

    for (const button of document.querySelectorAll(".stats-range button")) {
        const active = button.dataset.range === String(statsRange);
        button.classList.toggle("active", active);
        button.setAttribute("aria-pressed", String(active));
    }
    document.getElementById("stats-chart-tools").hidden = statsRange === 1;
    document.getElementById("stats-day-picker").hidden = statsRange !== 7;
    if (statsRange === 7) renderDaySelect(days);
    statsMonthToggle.hidden = statsRange !== 30;
    if (statsRange === 30) {
        statsMonthInput.max = getTodayString().slice(0, 7);
        statsMonthInput.value = selectedStatsMonth;
        document.getElementById("stats-month-label").textContent = selectedStatsMonth
            ? parseDateString(selectedStatsMonth + "-01").toLocaleDateString("en-US", { month: "long", year: "numeric" })
            : "Choose month";
        document.getElementById("stats-rolling").hidden = !selectedStatsMonth;
    }
    document.getElementById("stats-total-sessions").textContent = summary.totalSessions;
    document.getElementById("stats-total-time").textContent = formatFocusMinutes(summary.totalMinutes);
    document.getElementById("stats-average").textContent = formatFocusMinutes(summary.averageMinutes);
    document.getElementById("stats-streak").textContent = streak + (streak === 1 ? " day" : " days");
    document.getElementById("stats-average-row").hidden = Boolean(dayKey);
    document.getElementById("stats-empty").hidden = Boolean(dayKey) || summary.totalSessions > 0 || summary.totalMinutes > 0;
    const emptyPeriod = statsRange === 30 && days.every(day => !day.sessions && !day.focusMinutes);
    document.getElementById("stats-chart-section").hidden = statsRange === 1 || emptyPeriod;
    document.getElementById("stats-chart-caption").hidden = emptyPeriod;
    if (statsRange !== 1) renderStatsChart(days);
    document.getElementById("hourly-section").hidden = !dayKey;
    document.getElementById("hourly-title").hidden = statsRange === 1;
    document.getElementById("day-drilldown").hidden = !dayKey;
    document.getElementById("stats-overview").hidden = !selectedStatsDay;
    if (dayKey) {
        document.getElementById("hourly-date").textContent = longDate(dayKey);
        renderHourlyChart(dayKey);
    }
    renderAllocation(visibleDays, label);
}

function makeChartBar(label, description, seconds, peak, selected) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "stats-bar-col";
    button.title = description;
    button.setAttribute("aria-label", description);
    button.setAttribute("aria-pressed", String(selected));
    const wrap = document.createElement("span");
    wrap.className = "stats-bar-wrap";
    const bar = document.createElement("span");
    bar.className = seconds ? "stats-bar" : "stats-bar empty";
    bar.style.height = (peak ? seconds / peak * 100 : 0) + "%";
    wrap.append(bar);
    const caption = document.createElement("span");
    caption.className = "stats-bar-label";
    caption.textContent = label;
    button.append(wrap, caption);
    return button;
}

function renderStatsChart(days) {
    const chart = document.getElementById("stats-chart");
    const peak = Math.max(0, ...days.map(day => day.focusMinutes));
    const compact = statsRange === 7;
    const bars = document.createDocumentFragment();
    for (const [index, day] of days.entries()) {
        const date = parseDateString(day.date);
        let label = "";
        if (compact) label = date.toLocaleDateString("en-US", { weekday: "short" });
        else if ((days.length - 1 - index) % 5 === 0) label = date.getDate();
        const description = longDate(day.date) + " · " + formatFocusMinutes(day.focusMinutes);
        const button = makeChartBar(label, description, day.focusMinutes, peak, day.date === selectedStatsDay);
        button.dataset.date = day.date;
        if (day.date === getTodayString()) button.setAttribute("aria-current", "date");
        bars.append(button);
    }
    chart.classList.toggle("dense", !compact);
    chart.replaceChildren(bars);
    document.getElementById("stats-chart-caption").textContent = peak
        ? "Focus time per day · peak " + formatFocusMinutes(peak) : "Focus time per day";
}

function clockLabel(seconds, withSeconds = false) {
    const n = Math.floor(seconds);
    const parts = [Math.floor(n / 3600), Math.floor(n / 60) % 60];
    if (withSeconds) parts.push(n % 60);
    return parts.map(part => String(part).padStart(2, "0")).join(".");
}

function durationLabel(seconds) {
    const minutes = Math.floor(seconds / 60);
    const rest = seconds % 60;
    if (!minutes) return seconds + "s";
    return minutes + "m" + (rest ? " " + rest + "s" : "");
}

function renderHourlyChart(date) {
    const day = statsState.history[date];
    const hours = Array.from({ length: 24 }, () => ({ seconds: 0, ranges: [] }));
    let recorded = 0;
    for (const span of day?.intervals || []) {
        const bucket = hours[span.hour];
        bucket.seconds += span.seconds;
        bucket.ranges.push(span);
        recorded += span.seconds;
    }
    const peak = Math.max(...hours.map(bucket => bucket.seconds));
    const bars = document.createDocumentFragment();
    const active = [];
    hours.forEach((bucket, hour) => {
        const clock = clockLabel(hour * 3600);
        const description = clock + "–" + clockLabel((hour + 1) * 3600) + " · " + durationLabel(bucket.seconds);
        const button = makeChartBar(clock.slice(0, 2), description, bucket.seconds, peak, hour === selectedHour);
        button.dataset.hour = hour;
        button.disabled = !bucket.seconds;
        bars.append(button);
        if (bucket.seconds) active.push(clock);
    });
    document.getElementById("hourly-chart").replaceChildren(bars);
    const unknown = Math.max(0, Math.round(dayFocusSeconds(day) - recorded));
    const summary = [];
    if (active.length && statsRange !== 1) summary.push("Focus hours · " + active.join(", ") + ". Select a bar for exact times.");
    if (unknown) summary.push(durationLabel(unknown) + " from earlier records has no time of day.");
    if (!recorded && !unknown) summary.push("No focus recorded for this day.");
    document.getElementById("hourly-summary").textContent = summary.join(" ");
    const detail = document.getElementById("hourly-detail");
    detail.replaceChildren();
    const bucket = hours[selectedHour];
    if (!bucket?.seconds) return;
    const title = document.createElement("strong");
    title.textContent = clockLabel(selectedHour * 3600) + "–" + clockLabel((selectedHour + 1) * 3600) + " · " + durationLabel(bucket.seconds);
    const list = document.createElement("ul");
    for (const span of bucket.ranges.sort((a, b) => a.from - b.from)) {
        const row = document.createElement("li");
        const showSeconds = Math.floor(span.from) % 60 !== 0 || Math.floor(span.to) % 60 !== 0;
        row.textContent = clockLabel(span.from, showSeconds) + "–" + clockLabel(span.to, showSeconds)
            + " · " + span.name + " · " + durationLabel(span.seconds);
        list.append(row);
    }
    detail.append(title, list);
}

const dayChart = document.getElementById("stats-chart");
dayChart.addEventListener("click", event => {
    const button = event.target.closest("button[data-date]");
    if (!button) return;
    selectStatsDay(button.dataset.date);
    dayChart.querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
});
const hourChart = document.getElementById("hourly-chart");
hourChart.addEventListener("click", event => {
    const button = event.target.closest("button[data-hour]");
    if (!button || button.disabled) return;
    selectedHour = Number(button.dataset.hour);
    renderHourlyChart(statsRange === 1 ? getTodayString() : selectedStatsDay);
    hourChart.querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
});
document.getElementById("stats-overview").addEventListener("click", () => {
    const oldDay = selectedStatsDay;
    selectStatsDay("");
    dayChart.querySelector('[data-date="' + oldDay + '"]')?.focus();
});

let prayerViewDate = "";

const PRAYER_CHECK_ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5L20 7"/></svg>';

function shiftPrayerDate(delta) {
    const date = parseDateString(prayerViewDate);
    date.setDate(date.getDate() + delta);

    const next = getDateString(date);
    if (next > getTodayString()) return;

    prayerViewDate = next;
    renderPrayer();
}

function renderPrayer() {
    const today = getTodayString();
    if (!prayerViewDate) prayerViewDate = today;

    const viewDate = parseDateString(prayerViewDate);
    const yesterday = parseDateString(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const done = getPrayersDone(prayerViewDate);
    const period = Boolean(periodOn(prayerViewDate));

    let title = viewDate.toLocaleDateString("en-US", { weekday: "long" });
    if (prayerViewDate === today) title = "Today";
    if (prayerViewDate === getDateString(yesterday)) title = "Yesterday";

    document.getElementById("prayer-date-title").textContent = title;
    document.getElementById("prayer-date-sub").textContent =
        viewDate.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
    document.getElementById("prayer-next").disabled = prayerViewDate >= today;

    document.getElementById("prayer-progress-text").textContent = period
        ? "Period day · prayer tracking paused" : done.length + " / " + PRAYERS.length + " prayers";
    document.querySelector(".prayer-progress-track").hidden = period;
    document.getElementById("prayer-progress-fill").style.width = (done.length / PRAYERS.length * 100) + "%";

    const listEl = document.getElementById("prayer-list");
    listEl.innerHTML = "";
    PRAYERS.forEach(function (prayer) {
        const isDone = done.indexOf(prayer.id) !== -1;

        const item = document.createElement("button");
        item.type = "button";
        item.className = "prayer-item" + (isDone ? " done" : "");
        item.dataset.prayer = prayer.id;
        item.setAttribute("aria-pressed", String(!period && isDone));
        item.disabled = period;
        item.classList.toggle("period-day", period);

        const name = document.createElement("span");
        name.textContent = prayer.name;

        const check = document.createElement("span");
        check.className = "prayer-check";
        if (period) {
            check.className = "period-label";
            check.textContent = "Period";
        } else {
            check.innerHTML = PRAYER_CHECK_ICON;
        }

        item.appendChild(name);
        item.appendChild(check);
        listEl.appendChild(item);
    });

    renderPrayerWeek();
    renderWorship(prayerViewDate);
}

function renderPrayerWeek() {
    const week = getPrayerWeek();
    const weekEl = document.getElementById("prayer-week");
    const today = getTodayString();
    let total = 0;

    weekEl.innerHTML = "";
    weekEl.appendChild(document.createElement("div"));

    week.forEach(function (day) {
        const label = document.createElement("div");
        label.className = "prayer-week-day" + (day.date === today ? " today" : "");
        label.textContent = parseDateString(day.date).toLocaleDateString("en-US", { weekday: "short" });
        weekEl.appendChild(label);
        if (!day.period) total += day.done.length;
    });

    PRAYERS.forEach(function (prayer) {
        const name = document.createElement("div");
        name.className = "prayer-week-name";
        name.textContent = prayer.name;
        weekEl.appendChild(name);

        week.forEach(function (day) {
            const dot = document.createElement("div");
            dot.className = "prayer-dot" + (day.done.indexOf(prayer.id) !== -1 ? " done" : "");
            dot.title = prayer.name + ", " + parseDateString(day.date)
                .toLocaleDateString("en-US", { weekday: "short", day: "numeric", month: "short" });
            if (day.period) {
                dot.classList.add("period-day");
                dot.title += " · Period";
            }
            dot.setAttribute("role", "img");
            dot.setAttribute("aria-label", dot.title + (day.period ? "" : day.done.includes(prayer.id) ? " · Done" : " · Unmarked"));
            weekEl.appendChild(dot);
        });
    });

    document.getElementById("prayer-week-total").textContent = total + " / " + (PRAYERS.length * week.filter(day => !day.period).length);
}

// Baris kecil di bawah tombol kontrol: titik progres siklus + total sesi hari ini
let sessionTrackerKey = "";

function renderSessionTracker() {
    const trackerEl = document.getElementById("session-tracker");
    const dotsEl = document.getElementById("session-dots");
    const countEl = document.getElementById("session-count");
    if (!trackerEl || !dotsEl || !countEl) return;

    const total = timerState.pomodoroInterval;
    const filled = getCycleProgress();
    const today = getSessionsToday();

    // renderTimer dipanggil tiap detik; bangun ulang hanya kalau ada yang berubah
    const key = [total, filled, today].join("/");
    if (key === sessionTrackerKey) return;
    sessionTrackerKey = key;

    dotsEl.innerHTML = "";
    for (let i = 0; i < total; i++) {
        const dot = document.createElement("span");
        dot.className = i < filled ? "session-dot is-filled" : "session-dot";
        dotsEl.appendChild(dot);
    }

    countEl.textContent = today + (today === 1 ? " focus session today" : " focus sessions today");
    trackerEl.setAttribute("aria-label", filled + " of " + total + " sessions in this cycle, " + today + " today");
}

const primaryIcons = {
    start: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
        <path d="M20.494,7.968l-9.54-7A5,5,0,0,0,3,5V19a5,5,0,0,0,7.957,4.031l9.54-7a5,5,0,0,0,0-8.064Zm-1.184,6.45-9.54,7A3,3,0,0,1,5,19V5A2.948,2.948,0,0,1,6.641,2.328,3.018,3.018,0,0,1,8.006,2a2.97,2.97,0,0,1,1.764.589l9.54,7a3,3,0,0,1,0,4.836Z" fill="currentColor"/>
    </svg>`,
    pause: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
        <rect x="5" y="3" width="5" height="18" rx="2" fill="none" stroke="currentColor" stroke-width="2"/>
        <rect x="14" y="3" width="5" height="18" rx="2" fill="none" stroke="currentColor" stroke-width="2"/>
    </svg>`,
    skip: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
        <path d="M5 5.5v13a1.5 1.5 0 0 0 2.3 1.27l9.7-6.5a1.5 1.5 0 0 0 0-2.54L7.3 4.23A1.5 1.5 0 0 0 5 5.5Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
        <line x1="20" y1="4" x2="20" y2="20" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
    </svg>`,
};

function updatePrimaryButton() {
    const iconEl = document.querySelector("#primary-control-icon");
    const textEl = document.querySelector("#primary-control-text");

    let state;
    if (stopwatchState.taskId !== null) {
        // Sesi stopwatch: tombol kartu = Pause / Resume (Stop ada di tombol tugas)
        if (isStopwatchRunning()) {
            state = "pause";
            textEl.textContent = "Pause";
        } else {
            state = "start";
            textEl.textContent = "Resume";
        }
    } else if (!timerState.isRunning) {
        state = "start";
        textEl.textContent = "Start";
    } else if (timerState.mode === "focus") {
        state = "pause";
        textEl.textContent = "Pause";
    } else {
        state = "skip";
        textEl.textContent = "Skip Break";
    }

    // Ganti ikon hanya kalau berubah (fungsi ini dipanggil tiap detik)
    if (iconEl.dataset.icon !== state) {
        iconEl.innerHTML = primaryIcons[state];
        iconEl.dataset.icon = state;
    }

    updateTaskButtons();
    updateModeButtons();
}

// Label tombol di tiap tugas mengikuti keadaan timer:
//   sedang fokus di tugas ini  -> "Focusing…"
//   dijeda di tengah sesi      -> "Resume"
//   selain itu                 -> "Start Focus"
function getStartFocusLabel(taskId) {
    const isThisTask = taskId === timerState.activeTaskId && timerState.mode === "focus";

    if (isThisTask && timerState.isRunning) return "Focusing…";
    if (isThisTask && timerState.sessionElapsed > 0) return "Resume";
    return "Start Focus";
}

function updateTaskButtons() {
    document.querySelectorAll(".task-item").forEach(function (li) {
        li.classList.toggle("is-active", li.dataset.id === timerState.activeTaskId);
        // Tombol Start Focus (Pomodoro)
        const button = li.querySelector(".start-focus-btn");
        const text = li.querySelector(".start-focus-text");
        if (button && text) {
            const label = getStartFocusLabel(li.dataset.id);
            text.textContent = label;
            button.classList.toggle("is-running", label === "Focusing…");
        }

        // Tombol stopwatch: kosong saat mati, "mm:ss" yang berjalan saat hidup
        const swButton = li.querySelector(".stopwatch-btn");
        const swText = li.querySelector(".stopwatch-text");
        if (swButton && swText) {
            const running = stopwatchState.taskId === li.dataset.id;
            const swLabel = running ? "Stop stopwatch and save time" : "Start stopwatch";

            swText.textContent = running ? "Stop" : ""; // waktunya dilihat di kartu timer
            swButton.classList.toggle("is-running", running);
            swButton.setAttribute("aria-label", swLabel);
            swButton.title = swLabel;
        }
    });
}

function updateModeButtons() {
    const modeButtons = document.querySelectorAll("[data-mode]");

    const busy = timerState.isRunning || stopwatchState.taskId !== null;

    modeButtons.forEach((button) => {
        button.classList.toggle("active", !busy && button.dataset.mode === timerState.mode);
    });
}

function updateModeLabel() {
    const modeLabelEl = document.querySelector("#timer-mode-label");

    const modeNames = {
        focus: "Focus",
        shortBreak: "Short Break",
        longBreak: "Long Break",
    };

    let label = modeNames[timerState.mode];

    if (stopwatchState.taskId !== null) {
        const swTask = todoList.find(function (t) {
            return t.id === stopwatchState.taskId;
        });
        modeLabelEl.textContent = "Stopwatch" + (swTask ? " · " + swTask.text : "");
        return;
    }

    if (timerState.mode === "focus" && timerState.activeTaskId) {
        const activeTask = todoList.find(function (t) {
            return t.id === timerState.activeTaskId;
        });
        if (activeTask) {
            label += " · " + activeTask.text;
        }
    }

    modeLabelEl.textContent = label;
}

const priorityIcons = {
  High: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path d="M13,6H11A2,2,0,0,0,9,8V24h6V8A2,2,0,0,0,13,6Z" fill="currentColor"/>
            <path d="M22,0H20a2,2,0,0,0-2,2V24h6V2A2,2,0,0,0,22,0Z" fill="currentColor"/>
            <path d="M4,12H2a2,2,0,0,0-2,2V24H6V14A2,2,0,0,0,4,12Z" fill="currentColor"/>
         </svg>`,
  Medium: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path d="M13,6H11A2,2,0,0,0,9,8V24h6V8A2,2,0,0,0,13,6Z" fill="currentColor"/>
            <path d="M22,0H20a2,2,0,0,0-2,2V24h6V2A2,2,0,0,0,22,0Zm0,22H20V2h2Z" fill="currentColor"/>
            <path d="M4,12H2a2,2,0,0,0-2,2V24H6V14A2,2,0,0,0,4,12Z" fill="currentColor"/>
           </svg>`,
  Low: `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path d="M13,6H11A2,2,0,0,0,9,8V24h6V8A2,2,0,0,0,13,6Zm0,16H11V8h2Z"/>
            <path d="M22,0H20a2,2,0,0,0-2,2V24h6V2A2,2,0,0,0,22,0Zm0,22H20V2h2Z"/>
            <path d="M4,12H2a2,2,0,0,0-2,2V24H6V14A2,2,0,0,0,4,12Z"/>
        </svg>`
};

function renderTodo() {
  const taskList = document.getElementById("task-list");
  const emptyState = document.getElementById("empty-state");

  taskList.innerHTML = ""; 

  const visibleTodos = getFilteredTodos();

  if (visibleTodos.length === 0) {
    emptyState.hidden = false;
    if (todoList.length === 0) {
      emptyState.textContent = "No tasks yet — add new one to stay focused.";
    } else if (countActiveFilters() === 0) {
      emptyState.textContent = "No active tasks — finished ones are under the Completed filter.";
    } else {
      emptyState.textContent = "No tasks match your filters.";
    }
  } else {
    emptyState.hidden = true;
  }

  const sortedList = [...visibleTodos].sort(function (a, b) {
    return a.completed - b.completed;
  });
  
  sortedList.forEach(function (task) {
    const li = document.createElement("li");
    li.className = "task-item";
    if (task.completed) li.classList.add("completed");
    if (task.id === timerState.activeTaskId) li.classList.add("is-active");
    li.dataset.id = task.id; 

    const priorityClass = "priority-" + task.priority.toLowerCase(); 

    li.innerHTML = `
      <input type="checkbox" class="task-checkbox" ${task.completed ? "checked" : ""} aria-label="Mark task done">
      <div class="task-info">
        <h3 class="task-title">${escapeHtml(task.text)}</h3>
        <p class="task-meta">
          <strong>Deadline:</strong> <span class="task-deadline">${formatDeadline(task.deadline)}</span>
          <strong>Focused:</strong> <span class="task-time-spent">${formatTimeSpent(task.timeSpent)}</span>
        </p>
      </div>

      <span class="priority-badge ${priorityClass}">
        ${priorityIcons[task.priority]}
        ${task.priority}
      </span>

      <button type="button" class="start-focus-btn" ${task.completed ? "disabled" : ""}>
        <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <path d="M20.494,7.968l-9.54-7A5,5,0,0,0,3,5V19a5,5,0,0,0,7.957,4.031l9.54-7a5,5,0,0,0,0-8.064Zm-1.184,6.45-9.54,7A3,3,0,0,1,5,19V5A2.948,2.948,0,0,1,6.641,2.328,3.018,3.018,0,0,1,8.006,2a2.97,2.97,0,0,1,1.764.589l9.54,7a3,3,0,0,1,0,4.836Z" fill="currentColor"/>
        </svg>
        <span class="start-focus-text">Start Focus</span>
      </button>

      <button type="button" class="stopwatch-btn" ${task.completed ? "disabled" : ""}>
        <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="14" r="7.5"/>
          <path d="M12 14V10.5"/>
          <path d="M12 6.5V2.5"/>
          <path d="M9.5 2.5h5"/>
          <path d="M18.5 8l1.5-1.5"/>
        </svg>
        <span class="stopwatch-text"></span>
      </button>

      <button type="button" class="edit-task-btn">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24">
          <path d="M22.987,5.452c-.028-.177-.312-1.767-1.464-2.928-1.157-1.132-2.753-1.412-2.931-1.44-.237-.039-.479,.011-.682,.137-.071,.044-1.114,.697-3.173,2.438,1.059,.374,2.428,1.023,3.538,2.109,1.114,1.09,1.78,2.431,2.162,3.471,1.72-2.01,2.367-3.028,2.41-3.098,.128-.205,.178-.45,.14-.689Z"/>
          <path d="M12.95,5.223c-1.073,.968-2.322,2.144-3.752,3.564C3.135,14.807,1.545,17.214,1.48,17.313c-.091,.14-.146,.301-.159,.467l-.319,4.071c-.022,.292,.083,.578,.29,.785,.188,.188,.443,.293,.708,.293,.025,0,.051,0,.077-.003l4.101-.316c.165-.013,.324-.066,.463-.155,.1-.064,2.523-1.643,8.585-7.662,1.462-1.452,2.668-2.716,3.655-3.797-.151-.649-.678-2.501-2.005-3.798-1.346-1.317-3.283-1.833-3.927-1.975Z"/>
        </svg>
      </button>

      <button type="button" class="delete-task-btn">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
          <g>
            <path d="M490.667,96c0-17.673-14.327-32-32-32h-80.555C364.632,25.757,328.549,0.13,288,0h-64   c-40.549,0.13-76.632,25.757-90.112,64H53.333c-17.673,0-32,14.327-32,32l0,0c0,17.673,14.327,32,32,32H64v266.667   C64,459.468,116.532,512,181.333,512h149.333C395.468,512,448,459.468,448,394.667V128h10.667   C476.34,128,490.667,113.673,490.667,96z M384,394.667C384,424.122,360.122,448,330.667,448H181.333   C151.878,448,128,424.122,128,394.667V128h256V394.667z" fill="currentColor"/>
            <path d="M202.667,384c17.673,0,32-14.327,32-32V224c0-17.673-14.327-32-32-32s-32,14.327-32,32v128   C170.667,369.673,184.994,384,202.667,384z" fill="currentColor"/>
            <path d="M309.333,384c17.673,0,32-14.327,32-32V224c0-17.673-14.327-32-32-32s-32,14.327-32,32v128   C277.333,369.673,291.66,384,309.333,384z" fill="currentColor"/>
          </g>
        </svg>
      </button>
    `;

    taskList.appendChild(li);
  });

  updateTaskButtons();
}

// ---------- Notifikasi sesi selesai ----------

const notificationSound = new Audio("assets/sounds/done.mp3");

const notificationCheckIcon = `<svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
    <path d="M12,0A12,12,0,1,0,24,12,12.013,12.013,0,0,0,12,0Zm6.93,8.2-6.85,9.29a1,1,0,0,1-.72.4h-.08a1,1,0,0,1-.7-.29L5.73,12.76a1,1,0,0,1,1.41-1.41l4.07,4.06,6.17-8.37a1,1,0,0,1,1.55,1.17Z" fill="currentColor"/>
</svg>`;

let notificationTimeoutId = null;

function playNotificationSound() {
  notificationSound.currentTime = 0;
  notificationSound.play().catch(function (error) {
    console.warn("Suara notifikasi tidak bisa diputar:", error);
  });
}

function closeNotification() {
  document.getElementById("notification-popup").hidden = true;
  clearTimeout(notificationTimeoutId);
}

function showNotification(endedMode) {
  const title = endedMode === "focus"
    ? "Session done.<br>Keep the good work!"
    : "Break is over.<br>Time to focus!";

  document.getElementById("notification-icon").innerHTML = notificationCheckIcon;
  document.getElementById("notification-title").innerHTML = title;
  document.getElementById("notification-popup").hidden = false;

  clearTimeout(notificationTimeoutId);
  notificationTimeoutId = setTimeout(closeNotification, 10000); // hilang sendiri setelah 10 detik
}

function renderFilters() {
  const count = countActiveFilters();

  const badge = document.getElementById("filter-count");
  badge.textContent = count;
  badge.hidden = count === 0;

  document.getElementById("active-filters").hidden = count === 0;

  document.querySelectorAll(".filter-chip").forEach(function (chip) {
    const type = chip.dataset.filterType;
    const value = chip.dataset.value;

    // Chip "All" menyala kalau tidak ada filter status yang dipilih
    const pressed = (type === "status" && value === "all")
      ? filterState.status.length === 0
      : filterState[type].includes(value);

    chip.setAttribute("aria-pressed", String(pressed));
  });
}

function showModalElements() {
  document.getElementById("add-task-modal").hidden = false;
  document.getElementById("add-task-backdrop").hidden = false;
}

function openAddTaskModal() {
  document.getElementById("modal-title").textContent = "New Task";
  document.getElementById("submit-add-task").textContent = "Add Task";
  showModalElements();
}

function openEditTaskModal(task) {
  document.getElementById("task-title").value = task.text;
  document.getElementById("task-deadline").value = task.deadline;

  const prioritySelect = document.getElementById("priority-select");
  const prioritySelectedText = document.getElementById("priority-selected-text");

  prioritySelect.dataset.selected = task.priority.toLowerCase();
  prioritySelectedText.innerHTML = priorityIcons[task.priority] + " " + task.priority;
  prioritySelectedText.classList.remove("placeholder");

  document.getElementById("add-task-form").dataset.editingId = task.id;

  document.getElementById("modal-title").textContent = "Edit Task";
  document.getElementById("submit-add-task").textContent = "Save Task";

  showModalElements();
}

function closeAddTaskModal() {
  const modal = document.getElementById("add-task-modal");
  const backdrop = document.getElementById("add-task-backdrop");
  modal.hidden = true;
  backdrop.hidden = true;
}

function escapeHtml(text) {
    return String(text)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}

function formatDeadline(dateString) {
    if (!dateString) return "No deadline";

    const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

    const parts = dateString.split("-");
    const year = parts[0];
    const month = Number(parts[1]) - 1;
    const day = String(Number(parts[2])).padStart(2, "0");

    return `${day} ${monthNames[month]} ${year}`;
}

// 75 detik -> "01:15", 3725 detik -> "1:02:05"
function formatStopwatch(totalSeconds) {
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    const mm = String(minutes).padStart(2, "0");
    const ss = String(seconds).padStart(2, "0");

    return hours > 0 ? hours + ":" + mm + ":" + ss : mm + ":" + ss;
}

function formatTimeSpent(seconds) {
    // Di bawah satu menit tampilkan detik, supaya stopwatch singkat tetap terlihat tersimpan
    if (seconds > 0 && seconds < 60) return `${seconds}s`;

    const hours = Math.floor(seconds / 3600);
    const minutes= Math.floor((seconds % 3600) / 60);
    return `${hours}h ${minutes}m`;
}

function capitalize(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}