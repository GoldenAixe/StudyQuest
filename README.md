# StudyQuest

A browser-based study tracker built with vanilla HTML, CSS, and JavaScript. It combines structured focus timers, a priority-ordered quest queue, EXP leveling, and a layered SVG character wardrobe, with all data saved locally in the browser.

## Features

- **Five Study Techniques:** Switch between Pomodoro (25/5/15), 52/17, 90/20, Flowtime (open-ended stopwatch with scaled break suggestions), and Custom intervals.
- **Timer-Driven Quests:** Quests have no manual completion checkboxes. Each quest requires a target study duration and only completes when its remaining time reaches `00:00` through actual focus sessions.
- **Priority Queue (`P1`, `P2`, `P3`):** Only the top active quest (`P1`) receives focus time and ticks down live during a session. When `P1` completes, it moves to Completed and `P2` automatically becomes `P1`. Drag the handle on any active quest to reorder priorities.
- **EXP, Levels & Ranks:** Focus sessions award EXP based on time studied and the active quest's difficulty multiplier. Leveling up unlocks rank titles and wardrobe items.
- **Layered SVG Wardrobe:** Customize your character across six categories (Backgrounds, Hairstyles, Headwear, Clothing, Face, and Desk Items), including live previews for locked items.
- **Light & Dark Mode:** Saves theme preference in `localStorage` and falls back to the system color scheme without a page-load flash.
- **Local Persistence:** Progress, quests, cosmetics, and timer settings are stored automatically in `localStorage` under `studyquest_save_v1`.

## Game Mechanics

### Study Techniques

| Technique | Mode | Focus | Short Break | Long Break |
| :--- | :--- | :--- | :--- | :--- |
| Pomodoro | Countdown | 25 min | 5 min | 15 min (after 4 rounds) |
| 52 / 17 | Countdown | 52 min | 17 min | None |
| 90 / 20 | Countdown | 90 min | 20 min | None |
| Flowtime | Stopwatch | Open-ended | 5–15 min (scaled to focus length) | None |
| Custom | Countdown | Configurable | Configurable | Optional |

### EXP & Leveling

- **Base rate:** `10 EXP` per minute focused (minimum 60 seconds per session to earn EXP; capped at 480 minutes per single session).
- **Difficulty multipliers:**
  - `Easy`: `1.0x`
  - `Medium`: `1.25x`
  - `Hard`: `1.5x`
  - `Epic`: `2.0x`
  - Open study sessions (no active quest): `1.0x`
- **Level curve:** `Math.round(150 * Math.pow(level, 1.45))`
- **Ranks:** Apprentice (Lv. 1), Note-Taker (Lv. 3), Scholar (Lv. 5), Archivist (Lv. 8), Fellow (Lv. 12), Sage (Lv. 16), Luminary (Lv. 22).

## Project Structure

```text
StudyQuest/
├── index.html               # Main dashboard shell (Desk and Wardrobe views)
├── css/
│   ├── main.css             # Layout, theme tokens, quests, wardrobe, dark mode
│   └── timer.css            # Timer display and controls
├── js/
│   ├── app.js               # Entry point, view routing, wardrobe, theme, toasts
│   ├── core/
│   │   ├── engine.js        # Study techniques, EXP/level math, cosmetic catalog, SVG renderer
│   │   └── storage.js       # Versioned localStorage persistence and state sanitization
│   └── components/
│       ├── timer.js         # Focus/break timer state machine and technique switching
│       └── tasks.js         # Priority quest queue, live countdown sync, drag-and-drop reordering
└── assets/
    └── wardrobe/            # Layered SVG assets for character and desk cosmetics
```

## Getting Started

Because StudyQuest uses native ES modules (`import` / `export`), serve it over a local HTTP server instead of opening `index.html` directly via `file://`.

1. Clone the repository:

```bash
git clone [https://github.com/](https://github.com/)<your-username>/StudyQuest.git
cd StudyQuest
```

2. Start a local server:

- **VS Code:** Open the folder and run **Live Preview** or **Live Server** on `index.html`.
- **Python:**
  ```bash
  python -m http.server 8000
  ```
- **Node.js:**
  ```bash
  npx serve .
  ```

3. Open `http://localhost:8000` (or the URL shown in your terminal) in your browser.

## Resetting Local Data

All save data is stored in `localStorage` under `studyquest_save_v1`. To wipe all progress and settings, open browser DevTools (`F12`), go to the **Console** tab, and run:

```js
localStorage.removeItem('studyquest_save_v1');
location.reload();
```

## Tech Stack

- HTML5
- CSS3 (Custom Properties, Grid, Flexbox)
- Vanilla JavaScript (ES Modules)
- Web Storage API (`localStorage`)
