# Focazzi

A Pomodoro timer and to-do list in one page, so you can focus on a task and see how long it really took.

Built with plain HTML, CSS and JavaScript (no framework, no build step). All data stays in your browser.

## Features

- **Pomodoro timer** with Focus, Short Break and Long Break modes. Start/Pause, Reset and Restart.
- **Timer per task**: press *Start Focus* on a task and the time you focus is added to that task (shown as *Focused*). A paused session keeps counting when you resume; resetting a session discards it.
- **Stopwatch per task**: a count-up timer on each task. Press the stopwatch button to start and press it again to stop; the time is saved to the task immediately, no need to wait for a Pomodoro to finish. Starting a stopwatch pauses the Pomodoro timer, so time is never counted twice.
- **Session counter**: dots under the controls show your progress toward the next long break, and a counter shows how many focus sessions you finished today (it starts from zero again each day).
- **To-do list**: add, edit, complete and delete tasks, each with a priority (High / Medium / Low) and an optional due date.
- **Filters**: by priority, due date (Today / Scheduled / Overdue) and status (All / Completed / Active). The filter button shows how many filters are active, and *Clear* removes them all.
- **Settings**: durations, number of Pomodoros before a long break, auto-start for focus and break, and a sound toggle.
- **Notifications**: a chime and a pop-up when a session ends (not when you skip a break).
- **Local storage**: settings and tasks are saved automatically, no account or server needed.
- **Responsive and keyboard friendly**: works on phones, and the main controls can be reached with the keyboard (`Esc` closes panels).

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

| Key              | Content                                                                  |
| ---------------- | ------------------------------------------------------------------------ |
| `aziva_settings` | timer durations, Pomodoro interval, auto-start and sound options         |
| `aziva_todos`    | `{ id, text, completed, priority, deadline, timeSpent, createdAt }` list |
| `aziva_stats`    | `{ sessionsCompletedToday, lastSessionDate }`, used by the session counter |

`timeSpent` is stored in seconds. Clearing the site data in your browser removes everything.


## Roadmap (v2)

- Productivity statistics (sessions per day / week)
- Prayer tracker
- Qur'an reading progress
- Cycle tracker