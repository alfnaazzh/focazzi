const primaryButton = document.querySelector("#primary-control-btn");
const resetButton = document.querySelectorAll(".control-buttons button")[1];
const restartButton = document.querySelectorAll(".control-buttons button")[2];

primaryButton.addEventListener("click", () => {
    if (stopwatchState.taskId !== null) {
        // Sesi stopwatch: tombol kartu hanya Pause / Resume (Stop ada di tombol tugas)
        if (isStopwatchRunning()) {
            pauseStopwatch();
        } else {
            resumeStopwatch();
        }
        renderTimer();
        updatePrimaryButton();
        return;
    }

    if (!timerState.isRunning) {
        finishStopwatch(); // satu pengukur waktu pada satu saat
        startTimer();
    } else if (timerState.mode === "focus") {
        syncRunClock();
        if (timerState.secondsRemaining === 0) handleSessionEnd();
        else pauseTimer();
    } else {
        skipBreak();
    }
    updatePrimaryButton();
});

resetButton.addEventListener("click", () => {
    if (stopwatchState.taskId !== null) {
        discardStopwatch(); // sama seperti Pomodoro: reset membuang waktu yang berjalan
        return;
    }

    resetTimer();
    updatePrimaryButton();
});

restartButton.addEventListener("click", () => {
    if (stopwatchState.taskId !== null) {
        const taskId = stopwatchState.taskId;
        stopStopwatch();       // buang waktu yang berjalan
        startStopwatch(taskId); // mulai lagi dari 00:00
        renderTimer();
        updatePrimaryButton();
        return;
    }

    restartTimer();
    updatePrimaryButton();
});

// ---------- Settings: state <-> storage <-> form ----------

function applySettingsToState(settings) {
    timerState.focusDuration = settings.focusDuration;
    timerState.shortBreakDuration = settings.shortBreakDuration;
    timerState.longBreakDuration = settings.longBreakDuration;
    timerState.pomodoroInterval = settings.pomodoroInterval;
    timerState.autoStartFocus = settings.autoStartFocus;
    timerState.autoStartBreak = settings.autoStartBreak;
    timerState.soundNotification = settings.soundNotification;
}

function getSettingsFromState() {
    return {
        focusDuration: timerState.focusDuration,
        shortBreakDuration: timerState.shortBreakDuration,
        longBreakDuration: timerState.longBreakDuration,
        pomodoroInterval: timerState.pomodoroInterval,
        autoStartFocus: timerState.autoStartFocus,
        autoStartBreak: timerState.autoStartBreak,
        soundNotification: timerState.soundNotification,
    };
}

function fillSettingsForm(settings) {
    document.querySelector("#focus-duration").value = settings.focusDuration;
    document.querySelector("#short-break-duration").value = settings.shortBreakDuration;
    document.querySelector("#long-break-duration").value = settings.longBreakDuration;
    document.querySelector("#pomodoro-interval").value = settings.pomodoroInterval;
    document.querySelector("#auto-start-focus").checked = settings.autoStartFocus;
    document.querySelector("#auto-start-break").checked = settings.autoStartBreak;
    document.querySelector("#sound-notification").checked = settings.soundNotification;
}

// Muat pengaturan tersimpan sebelum timer pertama kali digambar
applySettingsToState(loadSettings());
Object.assign(statsState, loadStats());
Object.assign(prayerState, loadPrayers());
timerState.secondsRemaining = timerState.focusDuration * 60;
fillSettingsForm(getSettingsFromState());

renderFocusToday();
renderTimer();
updatePrimaryButton();
updateModeButtons();

const settingsTrigger = document.querySelector("#settings-trigger");
const settingsBackdrop = document.querySelector("#settings-backdrop");
const settingsPanel = document.querySelector("#settings-panel");
const closeSettingsBtn = document.querySelector("#close-settings");

function openSettings() {
    fillSettingsForm(getSettingsFromState());
    settingsBackdrop.hidden = false;
    settingsPanel.hidden = false;
}

function closeSettings() {
    settingsBackdrop.hidden = true;
    settingsPanel.hidden = true;
}

settingsTrigger.addEventListener("click", openSettings);
closeSettingsBtn.addEventListener("click", closeSettings);

settingsBackdrop.addEventListener("click", closeSettings);

document.querySelectorAll(".stats-range button").forEach(function (button) {
    button.addEventListener("click", function () {
        setStatsRange(Number(button.dataset.range));
    });
});

const stepperConfig = {
    "focus-duration": {step: 5, min: 5, max: 300},
    "short-break-duration": {step: 5, min: 5, max: 30},
    "long-break-duration": {step: 5, min: 5, max: 60},
    "pomodoro-interval": {step: 1, min: 2, max: 10},
};

const steppers = document.querySelectorAll(".stepper");

steppers.forEach((stepper) => {
    const minusBtn = stepper.querySelector("button:first-child");
    const plusBtn = stepper.querySelector("button:last-child");
    const input = stepper.querySelector("input");
    const config = stepperConfig[input.id];
    
    minusBtn.addEventListener("click", () => {
        const currentValue = Number(input.value);
        const newValue = Math.max(config.min, currentValue - config.step);
        input.value = newValue;
    });

    plusBtn.addEventListener("click", () => {
        const currentValue = Number(input.value);
        const newValue = Math.min(config.max, currentValue + config.step);
        input.value = newValue;
    });
});

const resetSettingsBtn = document.querySelector("#reset-settings");

resetSettingsBtn.addEventListener("click", () => {
    fillSettingsForm(DEFAULT_SETTINGS);
});

const saveSettingsBtn = document.querySelector("#save-settings");

saveSettingsBtn.addEventListener("click", () => {
    timerState.focusDuration = Number(document.querySelector("#focus-duration").value);
    timerState.shortBreakDuration = Number(document.querySelector("#short-break-duration").value);
    timerState.longBreakDuration = Number(document.querySelector("#long-break-duration").value);
    timerState.pomodoroInterval = Number(document.querySelector("#pomodoro-interval").value);

    timerState.autoStartFocus = document.querySelector("#auto-start-focus").checked;
    timerState.autoStartBreak = document.querySelector("#auto-start-break").checked;
    timerState.soundNotification = document.querySelector("#sound-notification").checked;

    if (!timerState.isRunning) {
        if (timerState.mode === "focus") {
            timerState.secondsRemaining = timerState.focusDuration * 60;
        } else if (timerState.mode === "shortBreak") {
            timerState.secondsRemaining = timerState.shortBreakDuration * 60;
        } else if (timerState.mode === "longBreak") {
            timerState.secondsRemaining = timerState.longBreakDuration * 60;
        }
    }

    saveSettings(getSettingsFromState());

    closeSettings();
    renderTimer();
});

const addTaskTrigger = document.getElementById("add-task-trigger");
const closeAddTaskBtn = document.getElementById("close-add-task");
const addTaskBackdrop = document.getElementById("add-task-backdrop");

function resetAddTaskForm() {
  const form = document.getElementById("add-task-form");
  const prioritySelect = document.getElementById("priority-select");
  const prioritySelectedText = document.getElementById("priority-selected-text");

  form.reset();
  form.dataset.editingId = ""; // WAJIB, reset penanda mode edit

  prioritySelect.dataset.selected = "";
  prioritySelectedText.textContent = "";
  prioritySelectedText.classList.add("placeholder");

  document.querySelectorAll("#priority-option li").forEach(function (opt) {
    opt.classList.remove("is-selected");
  });
  document.getElementById("priority-option").hidden = true;
}

function cancelAddTask() {
  closeAddTaskModal();
  resetAddTaskForm(); // batal edit tidak boleh bocor ke "Add Task" berikutnya
}

addTaskTrigger.addEventListener("click", openAddTaskModal);
closeAddTaskBtn.addEventListener("click", cancelAddTask);

addTaskBackdrop.addEventListener("click", cancelAddTask);

const priorityTrigger = document.querySelector("#priority-select .custom-select-trigger");
const priorityOptionList = document.getElementById("priority-option");

function togglePriorityDropdown() {
  priorityOptionList.hidden = !priorityOptionList.hidden;
}

priorityTrigger.addEventListener("click", togglePriorityDropdown);


const priorityOptions = document.querySelectorAll("#priority-option li");

priorityOptions.forEach(function (option) {
  // Supaya bisa dipilih dengan keyboard (Tab, lalu Enter / Spasi)
  option.tabIndex = 0;
  option.setAttribute("role", "option");
  option.addEventListener("keydown", function (event) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      option.click();
    }
  });

  option.addEventListener("click", function () {
    const value = option.dataset.value; 
    const text = option.querySelector("span").textContent; 
    const iconHTML = option.querySelector("svg, img").outerHTML;

    document.getElementById("priority-select").dataset.selected = value;
    document.getElementById("priority-selected-text").innerHTML = iconHTML + " " + text;

    priorityOptions.forEach(function (opt) {
      opt.classList.remove("is-selected");
    });
    option.classList.add("is-selected");

    priorityOptionList.hidden = true; 
  });
});

const addTaskForm = document.getElementById("add-task-form");

addTaskForm.addEventListener("submit", function (event) {
  event.preventDefault();

  const titleInput = document.getElementById("task-title");
  const deadlineInput = document.getElementById("task-deadline");
  const prioritySelect = document.getElementById("priority-select");

  const titleValue = titleInput.value.trim();
  if (titleValue === "") return; // aturan bisnis: tugas kosong tidak boleh ditambahkan

  const deadlineValue = deadlineInput.value;
  const priorityValue = prioritySelect.dataset.selected || "medium";

  const editingId = addTaskForm.dataset.editingId;

  if (editingId) {
    editTodo(editingId, {
      text: titleValue,
      priority: capitalize(priorityValue),
      deadline: deadlineValue
    });
  } else {
    addTodo(titleValue, capitalize(priorityValue), deadlineValue);
  }

  saveTodos(todoList);
  renderTodo();
  renderTimer();
  closeAddTaskModal();
  resetAddTaskForm();
});

// Timer berhenti -> sesi fokus selesai penuh -> waktunya dicatat ke tugas
timerCallbacks.onFocusComplete = function (taskId, seconds, spans) {
  if (taskId && seconds > 0) {
    addTimeSpent(taskId, seconds);
    saveTodos(todoList);
    renderTodo();
  }
  return recordFocusTime(taskId, spans, true);
};

// Sesi habis sendiri -> bunyi (kalau diaktifkan) + popup
timerCallbacks.onSessionEnd = function (endedMode) {
  if (timerState.soundNotification) {
    playNotificationSound();
  }
  showNotification(endedMode);
};

document.getElementById("close-notification").addEventListener("click", closeNotification);

// ---------- Stopwatch ----------

// Hentikan stopwatch dan simpan waktunya ke tugas (kalau ada yang berjalan)
function finishStopwatch() {
  if (stopwatchState.taskId === null) return;

  const result = stopStopwatch();
  if (result.seconds > 0) {
    addTimeSpent(result.taskId, result.seconds);
    saveTodos(todoList);
    recordFocusTime(result.taskId, result.spans);
  }
  renderTodo();
  renderTimer();         // kartu kembali menampilkan timer Pomodoro
  updatePrimaryButton();
}

// Hentikan stopwatch TANPA menyimpan waktunya (reset / tugas dihapus)
function discardStopwatch() {
  if (stopwatchState.taskId === null) return;

  stopStopwatch();
  renderTodo();
  renderTimer();
  updatePrimaryButton();
}

function toggleStopwatchOnTask(taskId) {
  if (stopwatchState.taskId === taskId) {
    finishStopwatch(); // klik lagi = Stop + simpan
    return;
  }

  finishStopwatch(); // stopwatch di tugas lain disimpan dulu, tidak ada yang hilang

  if (timerState.isRunning) {
    pauseTimer(); // Pomodoro dijeda supaya waktu tidak terhitung dua kali
    updatePrimaryButton();
  }

  startStopwatch(taskId);
  renderTodo();
  renderTimer();         // kartu langsung berubah jadi hitung maju
  updatePrimaryButton(); // tombol utama jadi "Stop"
}

// Tab mau ditutup / di-refresh saat stopwatch jalan: waktunya belum tersimpan
window.addEventListener("beforeunload", function (event) {
  if (stopwatchState.taskId !== null) {
    event.preventDefault();
    event.returnValue = "";
  }
});

function startFocusOnTask(taskId) {
  const isSameTask = timerState.activeTaskId === taskId;

  if (!isSameTask) {
    if (timerState.sessionElapsed > 0) {
      const ok = confirm("Sesi fokus yang sedang berjalan akan dibuang. Lanjut?");
      if (!ok) return;
    }
    timerState.activeTaskId = taskId;
    switchMode("focus"); // sesi baru, waktu sesi lama dibuang
  } else if (timerState.mode !== "focus") {
    switchMode("focus");
  }

  finishStopwatch(); // satu pengukur waktu pada satu saat
  startTimer();
  updatePrimaryButton();
  renderTimer();
  renderTodo();
}

// Tugas selesai/dihapus: lepas dari timer, supaya tidak ada waktu masuk ke tugas yang sudah tidak aktif
function releaseTask(taskId) {
  if (timerState.activeTaskId === taskId) {
    timerState.activeTaskId = null;
    discardSessionTime();
    renderTimer();
  }
}

const taskList = document.getElementById("task-list");

taskList.addEventListener("click", function (event) {
  const li = event.target.closest(".task-item");
  if (!li) return; // klik di luar area task-item, abaikan

  const taskId = li.dataset.id;

  if (event.target.closest(".task-checkbox")) {
    toggleTodo(taskId);
    const toggled = todoList.find(function (t) { return t.id === taskId; });
    if (toggled && toggled.completed) {
      syncRunClock();
      if (timerState.activeTaskId === taskId && timerState.sessionElapsed > 0) {
        addTimeSpent(taskId, timerState.sessionElapsed);
        recordFocusTime(taskId, focusSpansNow());
      }
      releaseTask(taskId);
      if (stopwatchState.taskId === taskId) finishStopwatch(); // tugas selesai: waktunya tetap disimpan
    }
    saveTodos(todoList);
    renderTodo();
  }

  if (event.target.closest(".delete-task-btn")) {
    if (stopwatchState.taskId === taskId) discardStopwatch(); // tugas dihapus: waktunya dibuang
    deleteTodo(taskId);
    releaseTask(taskId);
    saveTodos(todoList);
    renderTodo();
  }

  if (event.target.closest(".start-focus-btn")) {
    startFocusOnTask(taskId);
  }

  if (event.target.closest(".stopwatch-btn")) {
    toggleStopwatchOnTask(taskId);
  }

  if (event.target.closest(".edit-task-btn")) {
    const task = todoList.find(function (t) {
        return t.id === taskId;
    });
    openEditTaskModal(task);
  }
});

todoList = loadTodos();
if (normalizeTodos()) saveTodos(todoList); // data lama: simpan completedAt-nya sekali
renderTodo();

// Kembali ke tab ini setelah lama: tugas yang sudah lewat 1 hari ikut disembunyikan
document.addEventListener("visibilitychange", function () {
  if (!document.hidden) renderTodo();
});

// ---------- Menu ----------

document.querySelectorAll(".nav-item").forEach(function (button) {
  button.addEventListener("click", function () {
    showView(button.dataset.view);
  });
});

document.getElementById("nav-toggle").addEventListener("click", function () {
  const expanded = document.getElementById("main-nav").classList.toggle("expanded");
  this.setAttribute("aria-expanded", String(expanded));
});

// ---------- Prayer tracker ----------

document.getElementById("prayer-list").addEventListener("click", function (event) {
  const item = event.target.closest(".prayer-item");
  if (!item) return;

  togglePrayer(prayerViewDate, item.dataset.prayer);
  renderPrayer();
});

document.getElementById("prayer-prev").addEventListener("click", function () {
  shiftPrayerDate(-1);
});

document.getElementById("prayer-next").addEventListener("click", function () {
  shiftPrayerDate(1);
});

// ---------- Filter ----------

const filterTrigger = document.getElementById("filter-trigger");
const filterPanel = document.getElementById("filter-panel");
const filterWrapper = document.querySelector(".filter-wrapper");

function closeFilterPanel() {
  filterPanel.hidden = true;
  filterTrigger.setAttribute("aria-expanded", "false");
}

filterTrigger.addEventListener("click", function () {
  filterPanel.hidden = !filterPanel.hidden;
  filterTrigger.setAttribute("aria-expanded", String(!filterPanel.hidden));
});

// Klik di luar panel / tekan Escape = tutup panel
document.addEventListener("click", function (event) {
  if (!filterWrapper.contains(event.target)) closeFilterPanel();
});

document.addEventListener("keydown", function (event) {
  if (event.key !== "Escape") return;

  closeFilterPanel();
  if (!settingsPanel.hidden) closeSettings();
  if (!document.getElementById("add-task-modal").hidden) cancelAddTask();
});

document.querySelectorAll(".filter-chip").forEach(function (chip) {
  chip.addEventListener("click", function () {
    toggleFilter(chip.dataset.filterType, chip.dataset.value);
    renderFilters();
    renderTodo();
  });
});

document.getElementById("clear-filters").addEventListener("click", function () {
  clearFilters();
  renderFilters();
  renderTodo();
});

renderFilters();

const modeButtons = document.querySelectorAll("[data-mode]");

modeButtons.forEach((button) => {
    button.addEventListener("click", () => {
        finishStopwatch(); // pindah mode = stopwatch berhenti dan tersimpan
        timerState.activeTaskId = null;
        switchMode(button.dataset.mode);
    });
});

// Follow the new local date when the user was viewing today.
let lastLocalDate = getTodayString();
function refreshLocalDate() {
    const today = getTodayString();
    if (today === lastLocalDate) return;
    if (!document.getElementById("view-prayer").hidden) {
        if (prayerViewDate === lastLocalDate) prayerViewDate = today;
        else renderReadingGrid(readStorage(STORAGE_KEYS.worship, {}));
        renderPrayer();
    }
    if (!document.getElementById("view-cycle").hidden) {
        openCycle(cycleDate === lastLocalDate ? today : cycleDate);
    }
    if (!document.getElementById("view-stats").hidden) renderStats();
    renderFocusToday();
    renderTimer();
    lastLocalDate = today;
}

function scheduleNextDay() {
    const now = new Date();
    const nextDay = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    setTimeout(() => {
        refreshLocalDate();
        scheduleNextDay();
    }, nextDay - now);
}

scheduleNextDay();
window.addEventListener("focus", refreshLocalDate);
window.addEventListener("storage", event => {
    if (event.key === STORAGE_KEYS.periods) {
        periodDays = loadPeriodDays();
        if (!document.getElementById("view-prayer").hidden) renderPrayer();
        if (!document.getElementById("view-cycle").hidden) openCycle(cycleDate);
    }
    if (event.key === STORAGE_KEYS.journal && !document.getElementById("view-cycle").hidden) {
        refreshJournal();
    }
    if (event.key === STORAGE_KEYS.worship) {
        if (document.getElementById("view-prayer").hidden) worshipDate = "";
        else renderWorship(prayerViewDate, true);
    }
    if (event.key === STORAGE_KEYS.stats) {
        Object.assign(statsState, loadStats());
        renderFocusToday();
        renderTimer();
        if (!document.getElementById("view-stats").hidden) renderStats();
    }
});
