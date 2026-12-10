const readingGrid = document.getElementById("reading-grid");
const readingPrev = document.getElementById("reading-prev");
const readingNext = document.getElementById("reading-next");
let readingWindowStart;

function showReadingWindow(dateKey, days) {
    const date = parseDateString(dateKey);
    const firstMonth = Math.floor(date.getMonth() / 4) * 4;
    readingWindowStart = new Date(date.getFullYear(), firstMonth, 1);
    renderReadingGrid(days);
}

function moveReadingWindow(offset) {
    readingWindowStart = new Date(readingWindowStart.getFullYear(), readingWindowStart.getMonth() + offset, 1);
    renderReadingGrid(readStorage(STORAGE_KEYS.worship, {}));
}

readingPrev.addEventListener("click", () => moveReadingWindow(-4));
readingNext.addEventListener("click", () => moveReadingWindow(4));

function renderReadingGrid(days) {
    const start = readingWindowStart;
    const end = new Date(start.getFullYear(), start.getMonth() + 4, 0);
    const today = getTodayString();
    const monthLabel = date => date.toLocaleDateString("en-US", { month: "short" });
    document.getElementById("reading-window").textContent = monthLabel(start) + " – " + monthLabel(end) + " " + end.getFullYear();
    readingNext.disabled = getDateString(end) >= today;
    const fragment = document.createDocumentFragment();
    function addLabel(text, column, row, className) {
        const label = document.createElement("span");
        label.className = className;
        label.textContent = text;
        label.style.gridColumnStart = column;
        label.style.gridRow = row;
        fragment.append(label);
    }
    addLabel("Mon", 1, 3, "reading-weekday");
    addLabel("Wed", 1, 5, "reading-weekday");
    addLabel("Fri", 1, 7, "reading-weekday");

    let column = 2;
    for (const date = new Date(start); date <= end; date.setDate(date.getDate() + 1)) {
        if (date.getDay() === 0 && date.getTime() !== start.getTime()) column++;
        if (date.getDate() === 1) addLabel(monthLabel(date), column, 1, "reading-month");
        const key = getDateString(date);
        const read = Boolean(days[key]?.bookmark) && key <= today;
        const cell = document.createElement("span");
        cell.className = "reading-day";
        cell.style.gridColumn = column;
        cell.style.gridRow = date.getDay() + 2;
        cell.dataset.date = key;
        cell.classList.toggle("is-read", read);
        cell.classList.toggle("is-future", key > today);
        cell.setAttribute("role", "img");
        if (key === today) cell.setAttribute("aria-current", "date");
        const status = key > today ? "Future date" : read ? "Read" : "No reading logged";
        cell.title = longDate(key) + " · " + status;
        cell.setAttribute("aria-label", cell.title);
        fragment.append(cell);
    }
    readingGrid.style.setProperty("--reading-weeks", column - 1);
    readingGrid.replaceChildren(fragment);
}
