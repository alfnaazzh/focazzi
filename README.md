# Focazzi

A Pomodoro timer and to-do list in one page, so you can focus on a task and see how long it really took.

Built with plain HTML, CSS and JavaScript (no framework, no build step). All data stays in your browser.

Open `index.html` or https://focazzi.netlify.app/ in a browser, or serve the folder with a static web server. To keep existing browser data, update the files at the same site and path.

## Features

- **Pomodoro timer** with Focus, Short Break and Long Break modes. Start/Pause, Reset and Restart.
- **Timer per task**: press *Start Focus* on a task and the time you focus is added to that task (shown as *Focused*). A paused session keeps counting when you resume; resetting a session discards it.
- **Stopwatch per task**: a count-up timer on each task. Press the stopwatch button to start and press it again to stop; the time is saved to the task immediately, no need to wait for a Pomodoro to finish. Starting a stopwatch pauses the Pomodoro timer, so time is never counted twice.
- **Session counter**: a completed Pomodoro fills one blue dot. Cycle progress survives reloads, and a counter shows how many focus sessions you finished today (it starts from zero again each day).
- **To-do list**: add, edit, complete and delete tasks, each with a priority (High / Medium / Low) and an optional due date.
- **Filters**: by priority, due date (Today / Scheduled / Overdue) and status (All / Completed / Active). The filter button shows how many filters are active, and *Clear* removes them all.
- **Settings**: durations, number of Pomodoros before a long break, auto-start for focus and break, and a sound toggle.
- **Notifications**: a chime and a pop-up when a session ends (not when you skip a break).
- **Local storage**: settings and tasks are saved automatically, no account or server needed.
- **Responsive and keyboard friendly**: works on phones, and the main controls can be reached with the keyboard (`Esc` closes panels).
- The top bar shows today’s focus time and an outlined flame with the current streak of consecutive days with a completed focus session.
- **Stats** offers Today, 7 Days and 30 Days. Today shows active focus time by hour. Select an hour to see its exact recorded intervals and tasks. In 7 Days, choose a weekday and date from the dropdown to update the hourly graph, summary and Time Distribution together. The daily bars also support date selection. In 30 Days, the default is the rolling 30-day overview. Choose month opens a calendar month in the same tab. Select Last 30 days to restore the rolling overview.
- Completed Pomodoros and saved task stopwatches contribute to focus time. Pauses are excluded. A session crossing an hour or midnight is split between the corresponding hours and local dates. Older records retain their daily totals and task distribution. The hourly chart labels time saved before interval tracking was available.
- **Prayer** includes prayer checks, additional worship, a daily Qur’an reading grid, and an optional bookmark. A date turns blue when you save the surah and last ayah read for that day. Clearing its bookmark clears its color. Daily reminders contain Arabic, Indonesian (Kemenag RI via [EQuran.id](https://equran.id/apidev/v2)) and English (M. M. Pickthall via [AlQuran.Cloud](https://api.alquran.cloud/v1/quran/en.pickthall)). All 31 verses work offline. Qur’an Reading History sits directly below Prayer Tracker and groups saved readings by month and date, including multiple readings on the same day and existing bookmarks. Remove last bookmark undoes the most recent save for that date.
- **Cycle** lets you select a date and check or uncheck **Period day**. Each marked date appears in red in Prayer and is excluded from weekly prayer totals. Older period ranges become individual dates on upgrade. Period Log sits above the calendar. Choose a mood for the selected day and press **Save** to add a note. **Notes History** under Daily Mood shows the selected journal month, newest notes first, with the weekday and date of creation. For a backdated entry it also shows the selected journal date. Older notes show their original journal date.

## How the filters work

- Inside one group, chips are combined with **OR** (High or Medium).
- Between groups they are combined with **AND** (High **and** Overdue).
- *Today*: due today. *Scheduled*: due after today. *Overdue*: due before today and not completed.


## Project structure

```
focazzi/
├── index.html
├── css/
│   ├── variables.css      
│   └── style.css
├── js/
│   ├── app.js             
│   ├── timer.js           
│   ├── todo.js            
│   ├── history-month.js
│   ├── stats.js
│   ├── prayer.js
│   ├── cycle.js
│   ├── worship.js
│   ├── reading-grid.js
│   ├── quran-data.js
│   ├── storage.js         
│   └── ui.js              
├── assets/
│   ├── icons/
│   └── sounds/                        
├── .gitignore
└── README.md
```


## Data

Saved in `localStorage`:

| Key | Content |
| --- | --- |
| `focazzi_settings` | Timer and notification settings |
| `focazzi_todos` | Tasks with cumulative time in seconds |
| `focazzi_stats` | Session and cycle counts, local focus intervals, daily totals and task allocations |
| `focazzi_prayers` | Daily prayer checkmarks |
| `focazzi_worship` | Additional worship, daily reading history and latest Qur’an bookmark by date |
| `focazzi_periods` | Individually logged period dates |
| `focazzi_cycle_journal` | Mood and notes by journal date, including creation timestamps for new notes |

Clearing the site's data removes these records.
