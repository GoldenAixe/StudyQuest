// ==========================================
// EDITABLE FOCUS TIMER (timer.js)
// ==========================================

let timerInterval = null;
let timeLeft = 0;
let isRunning = false;
let activeTimerQuest = null; // Tracks if a quest is currently loaded

const minsInput = document.getElementById("timer-mins");
const secsDisplay = document.querySelector(".seconds");
const timerStatus = document.querySelector(".timer-status");

const timerButtons = document.querySelectorAll(".timer-controls .btn");
const btnStart = timerButtons[0];
const btnPause = timerButtons[1];
const btnReset = timerButtons[2];

// Called by tasks.js when the user clicks the ▶️ button on a quest
function loadQuestIntoTimer(task) {
  if (isRunning) {
    alert("A focus session is already running! Finish or reset it first.");
    return;
  }

  activeTimerQuest = task;
  minsInput.value = task.minutes.toString().padStart(2, "0");
  secsDisplay.textContent = "00";
  timeLeft = task.minutes * 60;

  timerStatus.textContent = `Current Quest: ${task.title}`;
  timerStatus.style.color = "var(--accent-primary)";
}

function updateTimerDisplay() {
  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;

  minsInput.value = minutes.toString().padStart(2, "0");
  secsDisplay.textContent = seconds.toString().padStart(2, "0");
}

function startTimer() {
  if (isRunning) return;

  // Check if they are trying to start a brand new timer manually
  if (timeLeft === 0 || secsDisplay.textContent === "00") {
    const inputMins = parseInt(minsInput.value) || 0;

    // Prevent spamming 0-minute timers
    if (inputMins <= 0) {
      alert("Please enter a valid time (at least 1 minute) to start focusing.");
      minsInput.value = "00";
      return;
    }
    timeLeft = inputMins * 60;
  }

  isRunning = true;
  minsInput.disabled = true; // Lock the input so they can't cheat the time
  btnStart.disabled = true;
  btnPause.disabled = false;

  if (!activeTimerQuest) {
    timerStatus.textContent = "Focus session active...";
    timerStatus.style.color = "var(--text-muted)";
  }

  timerInterval = setInterval(() => {
    timeLeft--;
    updateTimerDisplay();

    if (timeLeft <= 0) {
      clearInterval(timerInterval);
      isRunning = false;
      handleTimerComplete();
    }
  }, 1000);
}

function pauseTimer() {
  if (!isRunning) return;
  clearInterval(timerInterval);
  isRunning = false;
  btnStart.disabled = false;
  btnPause.disabled = true;

  if (!activeTimerQuest) timerStatus.textContent = "Session paused";
}

function resetTimer() {
  clearInterval(timerInterval);
  isRunning = false;
  timeLeft = 0;

  minsInput.disabled = false;
  minsInput.value = "00";
  secsDisplay.textContent = "00";

  btnStart.disabled = false;
  btnPause.disabled = true;

  // If they cancel a quest, it stays on the board for later
  if (activeTimerQuest) {
    activeTimerQuest = null;
  }

  timerStatus.textContent = "Enter minutes or load a quest";
  timerStatus.style.color = "var(--text-muted)";
}

function handleTimerComplete() {
  if (activeTimerQuest) {
    // They successfully finished a specific quest!
    const result = completeTask(activeTimerQuest);
    updatePlayerUI(result);

    // Delete it from the Quest Board via tasks.js
    if (typeof removeTaskById === "function") {
      removeTaskById(activeTimerQuest.id);
    }

    alert(`🎉 Quest Complete! You earned +${result.earnedXP} XP!`);
    activeTimerQuest = null;
  } else {
    // They just ran a normal focus timer without a quest
    const originalMins = parseInt(minsInput.value) || 0;
    if (originalMins > 0) {
      const timerTask = {
        title: "Focus Session",
        minutes: originalMins,
        difficulty: "medium",
      };
      const result = completeTask(timerTask);
      updatePlayerUI(result);
      alert(`🎉 Focus complete! You earned +${result.earnedXP} XP!`);
    }
  }

  if (typeof saveGameState === "function") {
    // Using a global variable reference to activeTasks safely
    saveGameState(typeof activeTasks !== "undefined" ? activeTasks : []);
  }

  resetTimer();
}

btnStart.addEventListener("click", startTimer);
btnPause.addEventListener("click", pauseTimer);
btnReset.addEventListener("click", resetTimer);

// Handle manual user typing in the timer
minsInput.addEventListener("change", () => {
  if (!isRunning) {
    let val = parseInt(minsInput.value) || 0;
    if (val < 0) val = 0;
    if (val > 180) val = 180;
    minsInput.value = val.toString().padStart(2, "0");
    secsDisplay.textContent = "00";
    timeLeft = val * 60;

    // If they manually change the time, it cancels the active quest link
    if (activeTimerQuest && val !== activeTimerQuest.minutes) {
      activeTimerQuest = null;
      timerStatus.textContent = "Manual timer set. Quest unlinked.";
      timerStatus.style.color = "var(--text-muted)";
    }
  }
});
