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
}

function deleteTodo(id) {
    todoList = todoList.filter(function (t) {
        return t.id !== id;
    });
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




