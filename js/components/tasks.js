// ============================================================================
// StudyQuest — Hierarchical Priority Quests (js/components/tasks.js)
// Quests complete strictly via timer focus time; P1 is always active.
// ============================================================================

import { getDifficultyMultiplier } from "../core/engine.js";

export class TaskManager {
  constructor(options) {
    this.getState = options.getState;
    this.onTasksChanged = options.onTasksChanged;

    this.currentFilter = "active"; // 'active' | 'completed' | 'all'
    this.livePendingSecondsByTaskId = new Map();
    this.activeTickingTaskId = null;
    this.isTimerRunning = false;
    this.isDragging = false;

    this.el = {
      btnToggleForm: document.getElementById("btn-toggle-quest-form"),
      form: document.getElementById("quest-form"),
      formTitle: document.getElementById("quest-form-title"),
      editId: document.getElementById("quest-edit-id"),
      inputTitle: document.getElementById("quest-input-title"),
      inputDesc: document.getElementById("quest-input-desc"),
      inputMinutes: document.getElementById("quest-input-minutes"),
      inputDifficulty: document.getElementById("quest-input-difficulty"),
      formError: document.getElementById("quest-form-error"),
      btnSubmit: document.getElementById("btn-quest-submit"),
      btnCancel: document.getElementById("btn-quest-cancel"),
      filters: document.getElementById("quest-filters"),
      list: document.getElementById("quest-list"),
    };

    this.bindEvents();
    this.render();
  }

  bindEvents() {
    this.el.btnToggleForm.addEventListener("click", () => {
      if (!this.el.form.hidden && !this.el.editId.value) {
        this.closeForm();
      } else {
        this.openCreateForm();
      }
    });

    this.el.btnCancel.addEventListener("click", () => this.closeForm());

    this.el.form.addEventListener("submit", (event) => {
      event.preventDefault();
      this.handleFormSubmit();
    });

    this.el.filters.addEventListener("click", (event) => {
      const tab = event.target.closest("[data-filter]");
      if (!tab) return;
      this.currentFilter = tab.dataset.filter;
      this.render();
    });

    this.el.list.addEventListener("click", (event) => {
      const actionEl = event.target.closest("[data-action]");
      if (!actionEl) return;
      const taskId = actionEl.dataset.taskId;
      const action = actionEl.dataset.action;

      if (action === "edit") this.openEditForm(taskId);
      if (action === "delete") this.deleteTask(taskId);
    });

    // Drag-and-drop priority reordering via the 6-dot handle
    this.el.list.addEventListener("pointerdown", (event) => {
      if (event.button !== 0 && event.pointerType === "mouse") return;
      const handle = event.target.closest(".drag-handle");
      if (!handle) return;
      const row = handle.closest('.quest-row[data-draggable="true"]');
      if (!row) return;
      this.startDrag(event, row);
    });
  }

  // ------------------------------------------------------------------------
  // Drag-and-Drop Priority Reordering (Window-bound so DOM moves never drop it)
  // ------------------------------------------------------------------------

  startDrag(startEvent, draggedRow) {
    startEvent.preventDefault();
    this.isDragging = true;

    draggedRow.classList.add("is-dragging");
    document.body.classList.add("is-reordering");

    const updatePriorityLabelsLive = () => {
      const activeRows = Array.from(
        this.el.list.querySelectorAll('.quest-row[data-draggable="true"]'),
      );
      activeRows.forEach((row, index) => {
        const label = row.querySelector(".priority-label");
        if (label) label.textContent = `P${index + 1}`;
        row.classList.toggle("is-top-priority", index === 0);
      });
    };

    const onPointerMove = (moveEvent) => {
      const pointerY = moveEvent.clientY;
      const siblings = Array.from(
        this.el.list.querySelectorAll('.quest-row[data-draggable="true"]'),
      ).filter((row) => row !== draggedRow);

      let inserted = false;
      for (const sibling of siblings) {
        const rect = sibling.getBoundingClientRect();
        const midpoint = rect.top + rect.height / 2;
        if (pointerY < midpoint) {
          if (draggedRow.nextElementSibling !== sibling) {
            this.el.list.insertBefore(draggedRow, sibling);
            updatePriorityLabelsLive();
          }
          inserted = true;
          break;
        }
      }

      if (!inserted && siblings.length > 0) {
        const lastSibling = siblings[siblings.length - 1];
        if (lastSibling.nextElementSibling !== draggedRow) {
          this.el.list.insertBefore(draggedRow, lastSibling.nextElementSibling);
          updatePriorityLabelsLive();
        }
      }
    };

    const finishDrag = () => {
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", finishDrag);
      window.removeEventListener("pointercancel", finishDrag);

      this.isDragging = false;
      draggedRow.classList.remove("is-dragging");
      document.body.classList.remove("is-reordering");

      const newActiveOrderIds = Array.from(
        this.el.list.querySelectorAll('.quest-row[data-draggable="true"]'),
      ).map((row) => row.dataset.taskId);

      this.applyActivePriorityOrder(newActiveOrderIds);
    };

    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", finishDrag);
    window.addEventListener("pointercancel", finishDrag);
  }

  applyActivePriorityOrder(orderedActiveIds) {
    const state = this.getState();
    const activeById = new Map();
    const completedTasks = [];

    for (const task of state.tasks) {
      if (task.completed) {
        completedTasks.push(task);
      } else {
        activeById.set(task.id, task);
      }
    }

    const reorderedActive = [];
    for (const id of orderedActiveIds) {
      const task = activeById.get(id);
      if (task) {
        reorderedActive.push(task);
        activeById.delete(id);
      }
    }
    for (const remaining of activeById.values()) {
      reorderedActive.push(remaining);
    }

    this.onTasksChanged([...reorderedActive, ...completedTasks]);
    this.render();
  }

  // ------------------------------------------------------------------------
  // Create / Edit / Delete Quests
  // ------------------------------------------------------------------------

  openCreateForm() {
    this.el.editId.value = "";
    this.el.formTitle.textContent = "New Study Quest";
    this.el.btnSubmit.textContent = "Add Quest";
    this.el.inputTitle.value = "";
    this.el.inputDesc.value = "";
    this.el.inputMinutes.value = "30";
    this.el.inputMinutes.disabled = false;
    this.el.inputDifficulty.value = "medium";
    this.el.formError.textContent = "";
    this.el.form.hidden = false;
    this.el.inputTitle.focus();
  }

  openEditForm(taskId) {
    const task = this.getState().tasks.find((t) => t.id === taskId);
    if (!task) return;

    this.el.editId.value = task.id;
    this.el.formTitle.textContent = "Edit Study Quest";
    this.el.btnSubmit.textContent = "Update Quest";
    this.el.inputTitle.value = task.title;
    this.el.inputDesc.value = task.description || "";
    this.el.inputMinutes.value = String(
      Math.max(1, Math.round(task.targetSeconds / 60)),
    );
    this.el.inputMinutes.disabled = task.completed;
    this.el.inputDifficulty.value = task.difficulty;
    this.el.formError.textContent = "";
    this.el.form.hidden = false;
    this.el.inputTitle.focus();
  }

  closeForm() {
    this.el.form.hidden = true;
    this.el.editId.value = "";
    this.el.formError.textContent = "";
  }

  handleFormSubmit() {
    const title = this.el.inputTitle.value.trim();
    const description = this.el.inputDesc.value.trim();
    const targetMinutes = Number(this.el.inputMinutes.value);
    const difficulty = this.el.inputDifficulty.value;
    const editId = this.el.editId.value;

    if (!title) {
      this.el.formError.textContent =
        "Enter a short title for your study quest.";
      this.el.inputTitle.focus();
      return;
    }

    if (
      !Number.isInteger(targetMinutes) ||
      targetMinutes < 1 ||
      targetMinutes > 600
    ) {
      this.el.formError.textContent =
        "Target time must be a whole number between 1 and 600 minutes.";
      this.el.inputMinutes.focus();
      return;
    }

    const state = this.getState();
    const tasks = [...state.tasks];

    if (editId) {
      const idx = tasks.findIndex((t) => t.id === editId);
      if (idx !== -1) {
        const existing = tasks[idx];
        const newTargetSeconds = targetMinutes * 60;
        const pendingSecs =
          this.livePendingSecondsByTaskId.get(existing.id) || 0;
        const alreadyStudied = existing.focusedSeconds + pendingSecs;

        if (!existing.completed && newTargetSeconds <= alreadyStudied) {
          const minAllowed = Math.floor(alreadyStudied / 60) + 1;
          this.el.formError.textContent = `Target time must be at least ${minAllowed} min (above time already studied).`;
          return;
        }

        tasks[idx] = {
          ...existing,
          title: title.slice(0, 80),
          description: description.slice(0, 140),
          difficulty,
          targetSeconds: existing.completed
            ? existing.targetSeconds
            : newTargetSeconds,
        };
      }
    } else {
      const newTask = {
        id: `task_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        title: title.slice(0, 80),
        description: description.slice(0, 140),
        difficulty,
        targetSeconds: targetMinutes * 60,
        focusedSeconds: 0,
        completed: false,
        createdAt: Date.now(),
      };

      const firstCompletedIdx = tasks.findIndex((t) => t.completed);
      if (firstCompletedIdx === -1) {
        tasks.push(newTask);
      } else {
        tasks.splice(firstCompletedIdx, 0, newTask);
      }
    }

    this.closeForm();
    this.onTasksChanged(tasks);
    this.render();
  }

  deleteTask(taskId) {
    const state = this.getState();
    const tasks = state.tasks.filter((t) => t.id !== taskId);

    if (this.el.editId.value === taskId) {
      this.closeForm();
    }

    this.onTasksChanged(tasks);
    this.render();
  }

  // ------------------------------------------------------------------------
  // Per-Task Live Countdown Sync (matched strictly by task ID)
  // ------------------------------------------------------------------------

  updateLiveCountdowns(pendingSecondsMap, activeTickingTaskId, isRunning) {
    this.livePendingSecondsByTaskId =
      pendingSecondsMap instanceof Map ? pendingSecondsMap : new Map();
    this.activeTickingTaskId = activeTickingTaskId || null;
    this.isTimerRunning = Boolean(isRunning);

    if (this.isDragging) return;

    const tasksById = new Map(this.getState().tasks.map((t) => [t.id, t]));
    const rows = this.el.list.querySelectorAll(
      '.quest-row[data-draggable="true"]',
    );

    for (const row of rows) {
      const taskId = row.dataset.taskId;
      const task = tasksById.get(taskId);
      if (!task) continue;

      const badge = row.querySelector(".quest-remaining");
      if (!badge) continue;

      const pendingSecs = this.livePendingSecondsByTaskId.get(taskId) || 0;
      const remaining = Math.max(
        0,
        task.targetSeconds - task.focusedSeconds - pendingSecs,
      );

      badge.textContent = this.formatRemaining(remaining);
      badge.classList.toggle(
        "is-ticking",
        this.isTimerRunning &&
          taskId === this.activeTickingTaskId &&
          remaining > 0,
      );
    }
  }

  // ------------------------------------------------------------------------
  // Rendering
  // ------------------------------------------------------------------------

  render() {
    const state = this.getState();

    for (const tab of this.el.filters.querySelectorAll("[data-filter]")) {
      const isActive = tab.dataset.filter === this.currentFilter;
      tab.classList.toggle("is-active", isActive);
      tab.setAttribute("aria-selected", String(isActive));
    }

    const activeTasks = state.tasks.filter((t) => !t.completed);
    const completedTasks = state.tasks.filter((t) => t.completed);

    let visibleTasks = [];
    if (this.currentFilter === "active") visibleTasks = activeTasks;
    else if (this.currentFilter === "completed") visibleTasks = completedTasks;
    else visibleTasks = [...activeTasks, ...completedTasks];

    this.el.list.innerHTML = "";

    if (visibleTasks.length === 0) {
      const empty = document.createElement("p");
      empty.className = "quest-empty";
      if (this.currentFilter === "completed") {
        empty.textContent =
          "No completed quests yet. Finish a quest timer to complete it.";
      } else if (state.tasks.length === 0) {
        empty.textContent =
          "No quests yet. Add a quest with a target time or run an open focus session.";
      } else {
        empty.textContent = "All active quests are complete.";
      }
      this.el.list.appendChild(empty);
      return;
    }

    const fragment = document.createDocumentFragment();
    let priorityRank = 0;

    for (const task of visibleTasks) {
      const isActive = !task.completed;
      if (isActive) priorityRank += 1;
      fragment.appendChild(
        this.buildQuestRow(task, isActive ? priorityRank : null),
      );
    }

    this.el.list.appendChild(fragment);
  }

  buildQuestRow(task, priorityRank) {
    const isTopPriority = priorityRank === 1;
    const row = document.createElement("div");
    row.className = `quest-row${isTopPriority ? " is-top-priority" : ""}${task.completed ? " is-completed" : ""}`;
    row.dataset.taskId = task.id;
    row.dataset.draggable = String(!task.completed);

    const priorityEl = document.createElement("span");
    priorityEl.className = "priority-label";
    priorityEl.textContent = task.completed ? "Done" : `P${priorityRank}`;

    const card = document.createElement("article");
    card.className = "quest-card";

    const mult = getDifficultyMultiplier(task.difficulty);
    const multText = `${mult.toFixed(2).replace(/\.00$/, ".0")}x`;
    const diffLabel =
      task.difficulty.charAt(0).toUpperCase() + task.difficulty.slice(1);

    const pendingSecs = task.completed
      ? 0
      : this.livePendingSecondsByTaskId.get(task.id) || 0;
    const displayRemaining = Math.max(
      0,
      task.targetSeconds - task.focusedSeconds - pendingSecs,
    );
    const isTicking =
      !task.completed &&
      this.isTimerRunning &&
      task.id === this.activeTickingTaskId &&
      displayRemaining > 0;

    const body = document.createElement("div");
    body.className = "quest-body";

    const titleEl = document.createElement("div");
    titleEl.className = "quest-title";
    titleEl.textContent = task.title;
    body.appendChild(titleEl);

    if (task.description) {
      const descEl = document.createElement("p");
      descEl.className = "quest-desc";
      descEl.textContent = task.description;
      body.appendChild(descEl);
    }

    const metaRow = document.createElement("div");
    metaRow.className = "quest-meta-row";

    const diffBadge = document.createElement("span");
    diffBadge.className = `diff-badge diff-badge--${task.difficulty}`;
    diffBadge.textContent = `${diffLabel} ${multText}`;
    metaRow.appendChild(diffBadge);

    const targetMins = Math.round(task.targetSeconds / 60);
    const focusedMins = Math.floor((task.focusedSeconds + pendingSecs) / 60);
    const progressText = document.createElement("span");
    progressText.className = "quest-progress-text";
    progressText.textContent = task.completed
      ? `${targetMins}m completed`
      : `${Math.min(focusedMins, targetMins)} / ${targetMins}m`;
    metaRow.appendChild(progressText);

    body.appendChild(metaRow);

    const right = document.createElement("div");
    right.className = "quest-right";

    const remainingBadge = document.createElement("span");
    remainingBadge.className = `quest-remaining${task.completed ? " is-done" : ""}${isTicking ? " is-ticking" : ""}`;
    remainingBadge.title = task.completed
      ? "Quest completed"
      : "Remaining study time";
    remainingBadge.textContent = task.completed
      ? "00:00"
      : this.formatRemaining(displayRemaining);
    right.appendChild(remainingBadge);

    const actions = document.createElement("div");
    actions.className = "quest-actions";

    if (!task.completed) {
      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "quest-icon-btn";
      editBtn.dataset.action = "edit";
      editBtn.dataset.taskId = task.id;
      editBtn.title = "Edit quest";
      editBtn.setAttribute("aria-label", `Edit ${task.title}`);
      editBtn.innerHTML = `
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <path d="M12 20h9"></path>
                    <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path>
                </svg>
            `;
      actions.appendChild(editBtn);
    }

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "quest-icon-btn quest-icon-btn--danger";
    delBtn.dataset.action = "delete";
    delBtn.dataset.taskId = task.id;
    delBtn.title = "Delete quest";
    delBtn.setAttribute("aria-label", `Delete ${task.title}`);
    delBtn.innerHTML = `
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <polyline points="3 6 5 6 21 6"></polyline>
                <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path>
                <path d="M10 11v6"></path>
                <path d="M14 11v6"></path>
            </svg>
        `;
    actions.appendChild(delBtn);
    right.appendChild(actions);

    if (!task.completed) {
      const handle = document.createElement("button");
      handle.type = "button";
      handle.className = "drag-handle";
      handle.title = "Drag to reorder priority";
      handle.setAttribute("aria-label", `Reorder ${task.title}`);
      handle.innerHTML = `
                <svg viewBox="0 0 16 16" width="15" height="15" fill="currentColor" aria-hidden="true">
                    <circle cx="5.5" cy="3.5" r="1.3"></circle>
                    <circle cx="10.5" cy="3.5" r="1.3"></circle>
                    <circle cx="5.5" cy="8" r="1.3"></circle>
                    <circle cx="10.5" cy="8" r="1.3"></circle>
                    <circle cx="5.5" cy="12.5" r="1.3"></circle>
                    <circle cx="10.5" cy="12.5" r="1.3"></circle>
                </svg>
            `;
      right.appendChild(handle);
    }

    card.appendChild(body);
    card.appendChild(right);

    row.appendChild(priorityEl);
    row.appendChild(card);

    return row;
  }

  formatRemaining(totalSeconds) {
    const safe = Math.max(0, Math.ceil(totalSeconds));
    const hours = Math.floor(safe / 3600);
    const minutes = Math.floor((safe % 3600) / 60);
    const seconds = safe % 60;

    if (hours > 0) {
      return `${hours}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
    }
    return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }
}
