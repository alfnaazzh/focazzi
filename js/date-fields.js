// Native date pickers can use the device language even on an English page.
// Keep ISO values for storage and forms, and render the calendar in English.
const englishMonths = Array.from({ length: 12 }, (_, index) =>
    new Intl.DateTimeFormat("en-US", { month: "long" }).format(new Date(2000, index, 1))
);
const dateFieldTriggers = new Map();

function syncDateField(input) {
    const trigger = dateFieldTriggers.get(input);
    const isMonth = input.getAttribute("type") === "month";
    trigger.textContent = input.value
        ? new Date(input.value + (isMonth ? "-01" : "") + "T12:00:00").toLocaleDateString("en-US",
            isMonth ? { month: "long", year: "numeric" } : { month: "short", day: "numeric", year: "numeric" })
        : (isMonth ? "Choose month" : "Choose date");
    trigger.setAttribute("aria-label", input.dataset.fieldLabel + ": " + trigger.textContent);
}

function installDateField(input) {
    const isMonth = input.getAttribute("type") === "month";
    const label = input.labels[0];
    const host = document.createElement("div");
    host.className = "english-date-field";
    const trigger = document.createElement("button");
    trigger.id = input.id + "-trigger";
    trigger.type = "button";
    trigger.className = "date-field-trigger";
    trigger.setAttribute("aria-expanded", "false");
    const panel = document.createElement("div");
    panel.className = "date-field-panel";
    panel.hidden = true;
    panel.id = input.id + "-calendar";
    trigger.setAttribute("aria-controls", panel.id);
    input.dataset.fieldLabel = label.textContent.trim();
    if (label.contains(input)) {
        label.before(host);
        host.append(input);
        label.remove();
    } else {
        input.before(host);
        host.append(input);
        label.htmlFor = trigger.id;
    }
    input.hidden = true;
    host.append(trigger, panel);
    dateFieldTriggers.set(input, trigger);
    syncDateField(input);
    input.addEventListener("change", () => syncDateField(input));
    let yearValue, monthValue;

    function close(returnFocus = false) {
        panel.hidden = true;
        trigger.setAttribute("aria-expanded", "false");
        if (returnFocus) trigger.focus({ preventScroll: true });
    }

    function select(value) {
        input.value = value;
        close(true);
        input.dispatchEvent(new Event("change", { bubbles: true }));
    }

    function choice(label, value, accessibleName) {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = label;
        button.dataset.value = value;
        button.setAttribute("aria-label", accessibleName);
        button.disabled = Boolean(input.max && value > input.max);
        button.setAttribute("aria-pressed", String(value === input.value));
        button.addEventListener("click", () => select(value));
        return button;
    }

    function render() {
        panel.replaceChildren();
        const header = document.createElement("div");
        header.className = "date-field-header";
        const year = document.createElement("input");
        year.type = "number";
        year.setAttribute("aria-label", "Year");
        year.min = "1";
        year.max = input.max ? input.max.slice(0, 4) : "9999";
        year.value = yearValue;
        year.addEventListener("input", () => {
            if (year.value && year.validity.valid) {
                yearValue = Number(year.value);
                renderGrid();
            }
        });
        year.addEventListener("change", () => { year.value = yearValue; });
        year.addEventListener("keydown", event => {
            if (event.key === "Enter") {
                event.preventDefault();
                grid.querySelector('button:not(:disabled)')?.focus();
            }
        });

        if (!isMonth) {
            const month = document.createElement("select");
            month.setAttribute("aria-label", "Month");
            englishMonths.forEach((name, index) => month.add(new Option(name, index)));
            month.value = monthValue;
            month.addEventListener("change", () => {
                monthValue = Number(month.value);
                renderGrid();
            });
            header.append(month);
        }
        header.append(year);
        const grid = document.createElement("div");
        grid.className = isMonth ? "date-month-grid" : "date-day-grid";
        function renderGrid() {
            grid.replaceChildren();
            const yearKey = String(yearValue).padStart(4, "0");
            if (isMonth) {
                englishMonths.forEach((name, index) => {
                    const key = yearKey + "-" + String(index + 1).padStart(2, "0");
                    grid.append(choice(name.slice(0, 3), key, name + " " + yearValue));
                });
            } else {
                for (const name of ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"]) {
                    const weekday = document.createElement("span");
                    weekday.textContent = name;
                    grid.append(weekday);
                }
                const prefix = yearKey + "-" + String(monthValue + 1).padStart(2, "0") + "-";
                const first = new Date(prefix + "01T12:00:00");
                const last = new Date(first);
                last.setMonth(last.getMonth() + 1, 0);
                for (let day = 1; day <= last.getDate(); day++) {
                    const key = prefix + String(day).padStart(2, "0");
                    const button = choice(day, key, englishMonths[monthValue] + " " + day + ", " + yearValue);
                    if (day === 1) button.style.gridColumnStart = first.getDay() + 1;
                    grid.append(button);
                }
            }
        }
        renderGrid();
        panel.append(header, grid);
        if (!isMonth && input.value) panel.append(choice("Clear", "", "Clear due date"));
    }

    trigger.addEventListener("click", () => {
        if (!panel.hidden) return close();
        const key = input.value ? input.value + (isMonth ? "-01" : "") : getTodayString();
        const date = new Date(key + "T12:00:00");
        yearValue = date.getFullYear();
        monthValue = date.getMonth();
        render();
        panel.hidden = false;
        trigger.setAttribute("aria-expanded", "true");
        const box = host.getBoundingClientRect();
        panel.style.right = box.left + panel.offsetWidth > document.documentElement.clientWidth - 8 ? "0" : "auto";
        panel.classList.toggle("above", window.innerHeight - box.bottom < panel.offsetHeight && box.top > panel.offsetHeight);
    });
    document.addEventListener("click", event => {
        if (!panel.hidden && !host.contains(event.target)) close();
    });
    host.addEventListener("keydown", event => {
        if (event.key === "Escape" && !panel.hidden) {
            event.stopPropagation();
            close(true);
        }
    });
    host.addEventListener("focusout", event => {
        if (event.relatedTarget && !host.contains(event.relatedTarget)) close();
    });
}

document.querySelectorAll('input[type="month"], input[type="date"]').forEach(installDateField);
