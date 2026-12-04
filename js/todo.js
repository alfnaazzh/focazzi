let todoList = [];

function generateId() {
    return "t_" + Date.now() + "_" + Math.random().toString(36).slice(2, 8);
}

function addTodo(text, priority, deadline) {
    const newTask = {
        id: generateId(),
        text: text,
        priority: priority || "Medium",
        deadline: deadline || "",
        timeSpent: 0,
        completed: false,
        completedAt: null, // kapan dicentang selesai (ms), null kalau belum selesai
        createdAt: Date.now()
    };

    todoList.push(newTask);
    return newTask;
}

function toggleTodo(id) {
    const task = todoList.find(function (t) {
        return t.id === id;
    });

    if (!task) {
        console.warn("Task with id " + id + " not found.");
        return;
    }

    task.completed = !task.completed;
    task.completedAt = task.completed ? Date.now() : null;
}

// ---------- Tugas selesai: disembunyikan setelah 1 hari ----------
// Datanya TIDAK dihapus (waktu fokusnya tetap aman). Tugas selesai yang sudah
// lebih dari 1 hari hanya muncul kalau filter status "Completed" dipilih.

const COMPLETED_VISIBLE_MS = 24 * 60 * 60 * 1000;

function isHiddenCompleted(task) {
    return Boolean(task.completed && task.completedAt) &&
        Date.now() - task.completedAt > COMPLETED_VISIBLE_MS;
}

function normalizeTodos() {
    let changed = false;

    todoList.forEach(function (task) {
        if (task.completed && !task.completedAt) {
            task.completedAt = Date.now();
            changed = true;
        }
        if (!task.completed && task.completedAt) {
            task.completedAt = null;
            changed = true;
        }
    });

    return changed;
}

function deleteTodo(id) {
    todoList = todoList.filter(function (t) {
        return t.id !== id;
    });
}

function addTimeSpent(id, seconds) {
    const task = todoList.find(function (t) {
        return t.id === id;
    });

    if (!task) return;

    task.timeSpent += seconds;
}

function editTodo(id, updates) {
    const task = todoList.find(function (t) {
        return t.id === id;    
    });

    if (!task) {
    console.warn("Task with id " + id + " not found.");
    return;
    }

    Object.assign(task, updates);
}

// ---------- Filter ----------
// Aturan: dalam satu grup chip berlaku ATAU (High atau Medium),
// antar grup berlaku DAN (High DAN Overdue).
// Status hanya boleh satu pilihan; "all" berarti tanpa filter status.

const filterState = {
    priority: [],
    duedate: [],
    status: [],
};

function getTodayString() {
    const now = new Date();
    const month = String(now.getMonth() + 1).padStart(2, "0");
    const day = String(now.getDate()).padStart(2, "0");
    return now.getFullYear() + "-" + month + "-" + day;
}

function matchesDueDate(task, value) {
    if (!task.deadline) return false;

    const today = getTodayString();

    if (value === "today") return task.deadline === today;
    if (value === "scheduled") return task.deadline > today;
    if (value === "overdue") return task.deadline < today && !task.completed;
    return false;
}

function matchesFilter(task) {
    // Selesai > 1 hari: hanya terlihat lewat filter status "Completed"
    if (isHiddenCompleted(task) && filterState.status[0] !== "completed") return false;

    if (filterState.priority.length > 0) {
        if (!filterState.priority.includes(task.priority.toLowerCase())) return false;
    }

    if (filterState.duedate.length > 0) {
        const ok = filterState.duedate.some(function (value) {
            return matchesDueDate(task, value);
        });
        if (!ok) return false;
    }

    if (filterState.status.length > 0) {
        const status = filterState.status[0];
        if (status === "completed" && !task.completed) return false;
        if (status === "active" && task.completed) return false;
    }

    return true;
}

function getFilteredTodos() {
    return todoList.filter(matchesFilter);
}

function toggleFilter(type, value) {
    const list = filterState[type];

    if (type === "status") {
        // satu pilihan: klik lagi untuk melepas, "all" = tanpa filter status
        const alreadySelected = list[0] === value;
        filterState.status = (value === "all" || alreadySelected) ? [] : [value];
        return;
    }

    const index = list.indexOf(value);
    if (index === -1) {
        list.push(value);
    } else {
        list.splice(index, 1);
    }
}

function clearFilters() {
    filterState.priority = [];
    filterState.duedate = [];
    filterState.status = [];
}

function countActiveFilters() {
    return filterState.priority.length + filterState.duedate.length + filterState.status.length;
}