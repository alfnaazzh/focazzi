// state
const timerState = {
    mode: "focus",
    secondsRemaining: 25 * 60,
    isRunning: false,
    completedFocusSessions: 0,

    focusDuration: 25,
    shortBreakDuration: 5,
    longBreakDuration: 15,
    pomodoroInterval: 4,

    autoStartFocus: true,
    autoStartBreak: true,
    soundNotification: true,
};

let intervalId = null; //Untuk menyimpan ID dari setInterval

function startTimer() {
    if (timerState.isRunning) return;

    timerState.isRunning = true;
    console.log("Timer started:", timerState);

    intervalId = setInterval(() => {
        timerState.secondsRemaining -= 1;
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

    timerState.mode = "focus";
    timerState.secondsRemaining = timerState.focusDuration * 60;
    timerState.completedFocusSessions = 0;
    renderTimer();
    updatePrimaryButton();
    console.log("Timer reset:", timerState);
}

function restartTimer() {
    pauseTimer();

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

function handleSessionEnd() {
    pauseTimer();

    if (timerState.mode === "focus") {
        timerState.completedFocusSessions += 1;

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

    console.log("Session ended, new state:", timerState);
}

function skipBreak() {
    if (timerState.mode !== "focus") {
        handleSessionEnd();
    }
}

function switchMode(mode) {
    console.log("Mode dipilih:", mode);
    timerState.mode = mode;
    timerState.isRunning = false;

    clearInterval(intervalId);
    intervalId = null;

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

