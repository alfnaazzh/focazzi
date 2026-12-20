// state
const timerState = {
    mode: "focus",
    secondsRemaining: 25 * 60,
    isRunning: false,
    focusSpans: [],

    // Timer per task
    activeTaskId: null,   // tugas yang sedang difokuskan (null = fokus umum)
    sessionElapsed: 0,    // detik fokus yang sudah berjalan di sesi ini

    focusDuration: 25,
    shortBreakDuration: 5,
    longBreakDuration: 15,
    pomodoroInterval: 4,

    autoStartFocus: true,
    autoStartBreak: true,
    soundNotification: true,
};

let intervalId = null; //Untuk menyimpan ID dari setInterval

const timerCallbacks = {
    onFocusComplete: null, // dipanggil dengan (taskId, seconds)
    onSessionEnd: null,    // dipanggil dengan (endedMode) saat sesi habis sendiri
};

let pendingCompletion = null;
let runStartedAt = 0;
let runStartRemaining = 0;
let runStartElapsed = 0;

function discardSessionTime() {
    pendingCompletion = null;
    timerState.sessionElapsed = 0;
    timerState.focusSpans = [];
    if (timerState.isRunning) {
        runStartedAt = Date.now();
        runStartRemaining = timerState.secondsRemaining;
        runStartElapsed = 0;
    }
}

function syncRunClock() {
    if (!timerState.isRunning) return;
    const elapsed = Math.min(runStartRemaining, Math.max(0, Math.floor((Date.now() - runStartedAt) / 1000)));
    timerState.secondsRemaining = runStartRemaining - elapsed;
    if (timerState.mode === "focus") timerState.sessionElapsed = runStartElapsed + elapsed;
}

function focusSpansNow() {
    const spans = timerState.focusSpans.slice();
    if (timerState.isRunning && timerState.mode === "focus") {
        const seconds = runStartRemaining - timerState.secondsRemaining;
        if (seconds > 0) spans.push([runStartedAt, runStartedAt + seconds * 1000]);
    }
    return spans;
}

function startTimer() {
    if (timerState.isRunning || pendingCompletion) return;
    if (timerState.mode === "focus" && getCycleProgress() === timerState.pomodoroInterval) {
        startNextCycle();
    }
    runStartedAt = Date.now();
    runStartRemaining = timerState.secondsRemaining;
    runStartElapsed = timerState.sessionElapsed;
    timerState.isRunning = true;
    intervalId = setInterval(() => {
        syncRunClock();
        if (timerState.secondsRemaining === 0) {
            handleSessionEnd();
        } else {
            renderTimer();
            updatePrimaryButton();
        }
    }, 1000);
}

function pauseTimer() {
    syncRunClock();
    timerState.focusSpans = focusSpansNow();
    timerState.isRunning = false;
    clearInterval(intervalId);
}

function resetTimer() {
    pauseTimer();
    discardSessionTime();

    timerState.mode = "focus";
    timerState.secondsRemaining = timerState.focusDuration * 60;
    timerState.activeTaskId = null;
    renderTimer();
    updatePrimaryButton();
    console.log("Timer reset:", timerState);
}

function restartTimer() {
    pauseTimer();
    discardSessionTime();

    if (timerState.mode === "focus") {
        timerState.secondsRemaining = timerState.focusDuration * 60;
    } else if (timerState.mode === "shortBreak") {
        timerState.secondsRemaining = timerState.shortBreakDuration * 60;
    } else if (timerState.mode === "longBreak") {
        timerState.secondsRemaining = timerState.longBreakDuration * 60;
    }
    renderTimer();
    updatePrimaryButton();
}

// naturalEnd = true kalau waktu habis sendiri, false kalau di-skip pengguna
async function handleSessionEnd(naturalEnd = true) {
    if (pendingCompletion) return;
    const endedMode = timerState.mode;
    pauseTimer();

    if (timerState.mode === "focus") {
        const token = {};
        pendingCompletion = token;
        let progress;
        let stillCurrent;
        try {
            progress = await timerCallbacks.onFocusComplete(timerState.activeTaskId, timerState.sessionElapsed, timerState.focusSpans);
        } finally {
            stillCurrent = pendingCompletion === token;
            if (stillCurrent) pendingCompletion = null;
        }
        // A reset or mode switch during the save supersedes the automatic break.
        if (!stillCurrent) return;
        discardSessionTime();

        if (progress === timerState.pomodoroInterval) {
            timerState.mode = "longBreak";
            timerState.secondsRemaining = timerState.longBreakDuration * 60;
        } else {
            timerState.mode = "shortBreak";
            timerState.secondsRemaining = timerState.shortBreakDuration * 60;
        }

        if (timerState.autoStartBreak) {
            startTimer();
        }
    } else {
        timerState.mode = "focus";
        timerState.secondsRemaining = timerState.focusDuration * 60;
    
        if (timerState.autoStartFocus) {
            startTimer();
        } else {
            timerState.activeTaskId = null;
        }
    }
    renderTimer();
    updatePrimaryButton();
    updateModeButtons();

    if (naturalEnd && timerCallbacks.onSessionEnd) {
        timerCallbacks.onSessionEnd(endedMode);
    }

    console.log("Session ended, new state:", timerState);
}

function skipBreak() {
    if (timerState.mode !== "focus") {
        handleSessionEnd(false); // di-skip: tanpa suara dan popup
    }
}

function switchMode(mode) {
    console.log("Mode dipilih:", mode);
    timerState.mode = mode;
    timerState.isRunning = false;

    clearInterval(intervalId);
    intervalId = null;
    discardSessionTime();

    if (mode === "focus") {
        timerState.secondsRemaining = timerState.focusDuration * 60;
    } else if (mode === "shortBreak") {
        timerState.secondsRemaining = timerState.shortBreakDuration * 60;
    } else if (mode === "longBreak") {
        timerState.secondsRemaining = timerState.longBreakDuration * 60;
    }

    console.log("Timer state setelah switch:", timerState);

    renderTimer();
    updatePrimaryButton();
    updateModeButtons();
}

const stopwatchState = {
    taskId: null,        // tugas yang sedang dihitung (null = tidak ada sesi)
    spans: [],
    accumulatedMs: 0,    // waktu yang sudah terkumpul sebelum jeda terakhir
    startedAt: null,     // Date.now() saat mulai/dilanjutkan (null = sedang dijeda)
};

let stopwatchIntervalId = null;

function isStopwatchRunning() {
    return stopwatchState.startedAt !== null;
}

function getStopwatchElapsed() {
    let totalMs = stopwatchState.accumulatedMs;
    if (isStopwatchRunning()) {
        totalMs += Date.now() - stopwatchState.startedAt;
    }
    return Math.floor(totalMs / 1000);
}

// Interval hanya untuk menyegarkan tampilan; nilainya selalu dihitung dari jam
function startStopwatchTicking() {
    clearInterval(stopwatchIntervalId);
    stopwatchIntervalId = setInterval(function () {
        renderTimer();
        updatePrimaryButton();
    }, 1000);
}

function startStopwatch(taskId) {
    stopwatchState.spans = [];
    stopwatchState.taskId = taskId;
    stopwatchState.accumulatedMs = 0;
    stopwatchState.startedAt = Date.now();
    startStopwatchTicking();
}

function pauseStopwatch() {
    if (!isStopwatchRunning()) return;

    const end = Math.max(stopwatchState.startedAt, Date.now());
    stopwatchState.spans.push([stopwatchState.startedAt, end]);
    stopwatchState.accumulatedMs += end - stopwatchState.startedAt;
    stopwatchState.startedAt = null;
    clearInterval(stopwatchIntervalId);
    stopwatchIntervalId = null;
}

function resumeStopwatch() {
    if (stopwatchState.taskId === null || isStopwatchRunning()) return;

    stopwatchState.startedAt = Date.now();
    startStopwatchTicking();
}

// Mengembalikan { taskId, seconds }. Yang menyimpan waktunya adalah Controller.
function stopStopwatch() {
    pauseStopwatch();
    const result = {
        spans: stopwatchState.spans,
        taskId: stopwatchState.taskId,
        seconds: getStopwatchElapsed(),
    };

    clearInterval(stopwatchIntervalId);
    stopwatchIntervalId = null;
    stopwatchState.taskId = null;
    stopwatchState.spans = [];
    stopwatchState.accumulatedMs = 0;
    stopwatchState.startedAt = null;

    return result;
}

// ---------- Statistik sesi ----------
const statsState = {
    sessionsCompletedToday: 0,
    lastSessionDate: "",
    cycleSessions: 0,
    history: {},
};

function getSessionsToday() {
    return Number(statsState.history[getTodayString()]?.sessions) || 0;
}

function getCycleProgress() {
    const today = getSessionsToday();
    const total = timerState.pomodoroInterval;
    const filled = today % total;

    // Siklus penuh tetap terlihat selama istirahat, sampai startNextCycle() dipanggil.
    if (today > 0 && filled === 0 && statsState.cycleSessions > 0) return total;
    return filled;
}
