function formatTime(totalSeconds) {
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function updateDocumentTitle() {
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
    timerDisplayEl.textContent = formatTime(timerState.secondsRemaining);

    updateDocumentTitle();
    updateModeLabel();
}

function updatePrimaryButton() {
    const iconEl = document.querySelector("#primary-control-icon");
    const textEl = document.querySelector("#primary-control-text");

    if (!timerState.isRunning) {
        textEl.textContent = "Start";
    } else if (timerState.mode === "focus") {
        textEl.textContent = "Pause";
    } else {
        textEl.textContent = "Skip Break";
    }
}

function updateModeButtons() {
    const modeButtons = document.querySelectorAll("[data-mode]");

    modeButtons.forEach((button) => {
        button.classList.toggle("active", button.dataset.mode === timerState.mode);
    });
}

function updateModeLabel() {
    const modeLabelEl = document.querySelector("#timer-mode-label");

    const modeNames = {
        focus: "Focus",
        shortBreak: "Short Break",
        longBreak: "Long Break",
    };

    modeLabelEl.textContent = modeNames[timerState.mode];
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

  if (todoList.length === 0) {
    emptyState.hidden = false;
  } else {
    emptyState.hidden = true;
  }

  const sortedList = [...todoList].sort(function (a, b) {
    return a.completed - b.completed;
  });
  
  sortedList.forEach(function (task) {
    const li = document.createElement("li");
    li.className = task.completed ? "task-item completed" : "task-item";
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

      <button type="button" class="start-focus-btn">
        <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <path d="M20.494,7.968l-9.54-7A5,5,0,0,0,3,5V19a5,5,0,0,0,7.957,4.031l9.54-7a5,5,0,0,0,0-8.064Zm-1.184,6.45-9.54,7A3,3,0,0,1,5,19V5A2.948,2.948,0,0,1,6.641,2.328,3.018,3.018,0,0,1,8.006,2a2.97,2.97,0,0,1,1.764.589l9.54,7a3,3,0,0,1,0,4.836Z" fill="currentColor"/>
        </svg>
        Start Focus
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

function formatTimeSpent(seconds) {
    const hours = Math.floor(seconds / 3600);
    const minutes= Math.floor((seconds % 3600) / 60);
    return `${hours}h ${minutes}m`;
}

function capitalize(text) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

