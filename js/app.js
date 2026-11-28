const primaryButton = document.querySelector("#primary-control-btn");
const resetButton = document.querySelectorAll(".control-buttons button")[1];
const restartButton = document.querySelectorAll(".control-buttons button")[2];

primaryButton.addEventListener("click", () => {
    if (!timerState.isRunning) {
        startTimer();
    } else if (timerState.mode === "focus") {
        pauseTimer();
    } else {
        skipBreak();
    }
    updatePrimaryButton();
});

resetButton.addEventListener("click", () => {
    resetTimer();
    updatePrimaryButton();
});

restartButton.addEventListener("click", () => {
    restartTimer();
    updatePrimaryButton();
});

renderTimer();
updatePrimaryButton();

const settingsTrigger = document.querySelector("#settings-trigger");
const settingsBackdrop = document.querySelector("#settings-backdrop");
const settingsPanel = document.querySelector("#settings-panel");
const closeSettingsBtn = document.querySelector("#close-settings");

function openSettings() {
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
    document.querySelector("#focus-duration").value = 25;
    document.querySelector("#short-break-duration").value = 5;
    document.querySelector("#long-break-duration").value = 15;
    document.querySelector("#pomodoro-interval").value = 4;
   
    document.querySelector("#auto-start-focus").checked = true;
    document.querySelector("#auto-start-break").checked = true;
    document.querySelector("#sound-notification").checked = true;
});

const saveSettingsBtn = document.querySelector("#save-settings");

saveSettingsBtn.addEventListener("click", () => {
    timerState.focusDuration = Number(document.querySelector("#focus-duration").value);
    timerState.shortBreakDuration = Number(document.querySelector("#short-break-duration").value);
    timerState.longBreakDuration = Number(document.querySelector("#long-break-duration").value);
    timerState.longBreakInterval = Number(document.querySelector("#pomodoro-interval").value);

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

    closeSettings();
    renderTimer();
});

const addTaskTrigger = document.getElementById("add-task-trigger");
const closeAddTaskBtn = document.getElementById("close-add-task");
const addTaskBackdrop = document.getElementById("add-task-backdrop");

addTaskTrigger.addEventListener("click", openAddTaskModal);
closeAddTaskBtn.addEventListener("click", closeAddTaskModal);

addTaskBackdrop.addEventListener("click", closeAddTaskModal);

const priorityTrigger = document.querySelector("#priority-select .custom-select-trigger");
const priorityOptionList = document.getElementById("priority-option");

function togglePriorityDropdown() {
  priorityOptionList.hidden = !priorityOptionList.hidden;
}

priorityTrigger.addEventListener("click", togglePriorityDropdown);


const priorityOptions = document.querySelectorAll("#priority-option li");

priorityOptions.forEach(function (option) {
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
  const prioritySelectedText = document.getElementById("priority-selected-text");

  const titleValue = titleInput.value;
  const deadlineValue = deadlineInput.value;
  const priorityValue = prioritySelect.dataset.selected;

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

  renderTodo();
  closeAddTaskModal();

  addTaskForm.reset();
  addTaskForm.dataset.editingId = ""; // WAJIB, reset penanda mode edit

  prioritySelect.dataset.selected = "";
  prioritySelectedText.textContent = "";
  prioritySelectedText.classList.add("placeholder");

  priorityOptions.forEach(function (opt) {
    opt.classList.remove("is-selected");
  });
});

const taskList = document.getElementById("task-list");

taskList.addEventListener("click", function (event) {
  const li = event.target.closest(".task-item");
  if (!li) return; // klik di luar area task-item, abaikan

  const taskId = li.dataset.id;

  if (event.target.closest(".task-checkbox")) {
    toggleTodo(taskId);
    renderTodo();
  }

  if (event.target.closest(".delete-task-btn")) {
    deleteTodo(taskId);
    renderTodo();
  }

  if (event.target.closest(".edit-task-btn")) {
    const task = todoList.find(function (t) {
        return t.id === taskId;
    });
    openEditTaskModal(task);
  }
});

renderTodo();