// The first edit to a pre-ID list persists these keys before removing any row.
function identifiedEntries(entries) {
    return entries.map((entry, index) => entry.id ? entry : { ...entry, id: "legacy-" + index });
}

function newHistoryId() {
    const bytes = crypto.getRandomValues(new Uint32Array(4));
    return Array.from(bytes, part => part.toString(16).padStart(8, "0")).join("");
}

function historyActions(label, removeEntry) {
    const menu = document.createElement("details");
    menu.className = "entry-actions";
    menu.setAttribute("name", "history-actions");

    const trigger = document.createElement("summary");
    trigger.setAttribute("aria-label", label);
    trigger.textContent = "⋮";

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "entry-delete";
    remove.textContent = "Delete";
    remove.addEventListener("click", async () => {
        if (remove.disabled) return;
        remove.disabled = true;
        const list = menu.closest("ol");
        const index = [...list.querySelectorAll("summary")].indexOf(trigger);
        try {
            if (await removeEntry()) {
                const remaining = list.querySelectorAll("summary");
                const next = remaining[Math.min(index, remaining.length - 1)];
                (next || list.closest("section").querySelector(".date-field-trigger")).focus({ preventScroll: true });
            } else {
                window.alert("Couldn’t delete this entry. Check browser storage and try again.");
            }
        } finally {
            remove.disabled = false;
        }
    });
    menu.append(trigger, remove);
    return menu;
}

document.addEventListener("click", event => {
    for (const menu of document.querySelectorAll(".entry-actions[open]")) {
        if (!menu.contains(event.target)) menu.open = false;
    }
});
document.addEventListener("keydown", event => {
    if (event.key !== "Escape") return;
    const menu = event.target.closest(".entry-actions[open]");
    if (menu) {
        menu.open = false;
        menu.querySelector("summary").focus();
    }
});
