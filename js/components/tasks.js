// ==========================================
// QUEST BOARD MANAGEMENT (tasks.js)
// ==========================================

let activeTasks = [];

const questList = document.querySelector(".quest-list");
const titleInput = document.querySelector(".input-main");
const difficultySelect = document.querySelectorAll(".input-sub")[0];
const timeInput = document.querySelectorAll(".input-sub")[1];
const btnAddQuest = document.querySelector(".btn.action");

btnAddQuest.addEventListener("click", () => {
  const name = titleInput.value.trim();
  const time = parseInt(timeInput.value);
  const difficulty = difficultySelect.value;

  if (!name || isNaN(time) || time <= 0) {
    alert("Please enter a valid quest title and time.");
    return;
  }

  activeTasks.push({
    id: Date.now(),
    title: name,
    minutes: time,
    difficulty: difficulty,
  });

  titleInput.value = "";
  timeInput.value = "";
  difficultySelect.value = "medium";

  renderTasks();
  saveGameState(activeTasks);
});

function renderTasks() {
  questList.innerHTML = "";

  if (activeTasks.length === 0) {
    questList.innerHTML =
      '<p style="text-align:center; color:gray; padding: 20px;">No active quests.</p>';
    return;
  }

  activeTasks.forEach((task) => {
    const card = document.createElement("div");
    card.className = "quest-card";

    const diffStars = {
      easy: "Easy",
      medium: "Medium",
      hard: "Hard",
      epic: "Epic",
    };
    const xpReward = calculateTaskXP(task.minutes, task.difficulty);

    card.innerHTML = `
            <div class="quest-details">
                <h3>${task.title}</h3>
                <div class="quest-meta">
                    <span class="tag time-tag">⏱️ ${task.minutes}m</span>
                    <span class="tag diff-tag">${diffStars[task.difficulty]}</span>
                    <span class="tag xp-tag">+${xpReward} XP</span>
                </div>
            </div>
            <!-- Changed to a play button that triggers the timer -->
            <button class="btn action btn-icon" title="Load into Timer" onclick="startQuestInTimer(${task.id})">▶️</button>
        `;
    questList.appendChild(card);
  });
}

// Loads the quest into the timer instead of instantly completing it
function startQuestInTimer(taskId) {
  const index = activeTasks.findIndex((t) => t.id === taskId);
  if (index === -1) return;

  const task = activeTasks[index];

  // Call the function from timer.js
  if (typeof loadQuestIntoTimer === "function") {
    loadQuestIntoTimer(task);
  }
}

// Allows timer.js to delete the quest once the timer actually hits zero
function removeTaskById(taskId) {
  const index = activeTasks.findIndex((t) => t.id === taskId);
  if (index !== -1) {
    activeTasks.splice(index, 1);
    renderTasks();
    saveGameState(activeTasks);
  }
}
