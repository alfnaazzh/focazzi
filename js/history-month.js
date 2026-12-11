const historyDateFormat = new Intl.DateTimeFormat("en-US", {
    weekday: "long", day: "numeric", month: "long", year: "numeric"
});

// Leaving the current month selected lets the list follow a new calendar month.
function bindHistoryMonth(id, onChange) {
    const picker = document.getElementById(id + "-picker");
    const input = document.getElementById(id + "-month");
    const next = picker.querySelector('[data-step="1"]');
    let chosen = "";

    function show(month = chosen) {
        const current = getTodayString().slice(0, 7);
        chosen = month && month < current ? month : "";
        input.max = current;
        input.value = chosen || current;
        syncDateField(input);
        next.disabled = input.value >= current;
        return input.value;
    }

    input.addEventListener("change", () => {
        show(/^\d{4}-(0[1-9]|1[0-2])$/.test(input.value) ? input.value : chosen);
        onChange();
    });
    picker.addEventListener("click", event => {
        const button = event.target.closest("button[data-step]");
        if (!button || button.disabled) return;
        const date = parseDateString(show() + "-01");
        date.setMonth(date.getMonth() + Number(button.dataset.step));
        show(getDateString(date).slice(0, 7));
        onChange();
    });
    show();
    return show;
}
