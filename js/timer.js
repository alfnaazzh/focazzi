// state
const timerState = {
    mode: "focus",
    secondsRemaining: 25 * 60,
    isRunning: false,
    completedFocusSessions: 0,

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

// Model tidak boleh tahu soal todo/storage/DOM. Controller (app.js) mengisi
// fungsi ini supaya timer bisa "memberi kabar" saat sesi fokus selesai.
const timerCallbacks = {
    onFocusComplete: null, // dipanggil dengan (taskId, seconds)
    onSessionEnd: null,    // dipanggil dengan (endedMode) saat sesi habis sendiri
};

function discardSessionTime() {
    timerState.sessionElapsed = 0;
}

function startTimer() {
    if (timerState.isRunning) return;

    timerState.isRunning = true;
    console.log("Timer started:", timerState);

    intervalId = setInterval(() => {
        timerState.secondsRemaining -= 1;
        if (timerState.mode === "focus") {
            timerState.sessionElapsed += 1;
        }
        renderTimer();
        updatePrimaryButton();

        console.log("Seconds remaining:", timerState.secondsRemaining);

        if (timerState.secondsRemaining <= 0) {
            handleSessionEnd();
        }
    }, 1000);
}

function pauseTimer() {
    timerState.isRunning = false;
    clearInterval(intervalId);

    console.log("Timer paused:", timerState);
}

function resetTimer() {
    pauseTimer();
    discardSessionTime();

    timerState.mode = "focus";
    timerState.secondsRemaining = timerState.focusDuration * 60;
    timerState.completedFocusSessions = 0;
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
function handleSessionEnd(naturalEnd = true) {
    const endedMode = timerState.mode;
    pauseTimer();

    if (timerState.mode === "focus") {
        timerState.completedFocusSessions += 1;

        if (timerState.activeTaskId && timerState.sessionElapsed > 0 && timerCallbacks.onFocusComplete) {
            timerCallbacks.onFocusComplete(timerState.activeTaskId, timerState.sessionElapsed);
        }
        discardSessionTime();

        if (timerState.completedFocusSessions % timerState.pomodoroInterval === 0) {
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