// ============================================================================
// StudyQuest — Tasks & Quests Manager (js/components/tasks.js)
// Create, edit, delete, complete, and select study quests for the timer.
// ============================================================================

import { getDifficultyMultiplier } from "../core/engine.js";

export class TaskManager {
  constructor(options) {
    this.getState = options.getState;
    this.onTasksChanged = options.onTasksChanged;
    this.onSelectionChanged = options.onSelectionChanged;

    this.currentFilter = "active"; // 'active' | 'completed' | 'all'

    this.el = {
      btnToggleForm: document.getElementById("btn-toggle-quest-form"),
      form: document.getElementById("quest-form"),
      formTitle: document.getElementById("quest-form-title"),
      editId: document.getElementById("quest-edit-id"),
      inputTitle: document.getElementById("quest-input-title"),
      inputDesc: document.getElementById("quest-input-desc"),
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

    // Event delegation for all quest list interactions
    this.el.list.addEventListener("click", (event) => {
      const actionEl = event.target.closest("[data-action]");
      if (!actionEl) return;
      const taskId = actionEl.dataset.taskId;
      const action = actionEl.dataset.action;

      if (action === "select") this.toggleSelectTask(taskId);
      if (action === "toggle-complete") this.toggleCompleteTask(taskId);
      if (action === "edit") this.openEditForm(taskId);
      if (action === "delete") this.deleteTask(taskId);
    });
  }

  openCreateForm() {
    this.el.editId.value = "";
    this.el.formTitle.textContent = "New Study Quest";
    this.el.btnSubmit.textContent = "Add Quest";
    this.el.inputTitle.value = "";
    this.el.inputDesc.value = "";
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
    const difficulty = this.el.inputDifficulty.value;
    const editId = this.el.editId.value;

    if (!title) {
      this.el.formError.textContent =
        "Enter a short title for your study quest.";
      this.el.inputTitle.focus();
      return;
    }

    const state = this.getState();
    const tasks = [...state.tasks];

    if (editId) {
      const idx = tasks.findIndex((t) => t.id === editId);
      if (idx !== -1) {
        tasks[idx] = {
          ...tasks[idx],
          title: title.slice(0, 80),
          description: description.slice(0, 140),
          difficulty,
        };
      }
    } else {
      const newTask = {
        id: `task_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        title: title.slice(0, 80),
        description: description.slice(0, 140),
        difficulty,
        completed: false,
        focusedMinutes: 0,
        createdAt: Date.now(),
      };
      tasks.unshift(newTask);
    }

    this.closeForm();
    this.onTasksChanged(tasks);
    this.render();
  }

  toggleSelectTask(taskId) {
    const state = this.getState();
    const task = state.tasks.find((t) => t.id === taskId);
    if (!task || task.completed) return;

    const nextSelectedId = state.selectedTaskId === taskId ? null : taskId;
    this.onSelectionChanged(nextSelectedId);
    this.render();
  }

  toggleCompleteTask(taskId) {
    const state = this.getState();
    let nextSelectedId = state.selectedTaskId;

    const tasks = state.tasks.map((task) => {
      if (task.id !== taskId) return task;
      const nextCompleted = !task.completed;
      if (nextCompleted && nextSelectedId === taskId) {
        nextSelectedId = null;
      }
      return { ...task, completed: nextCompleted };
    });

    this.onTasksChanged(tasks, nextSelectedId);
    this.render();
  }

  deleteTask(taskId) {
    const state = this.getState();
    const tasks = state.tasks.filter((t) => t.id !== taskId);
    const nextSelectedId =
      state.selectedTaskId === taskId ? null : state.selectedTaskId;

    if (this.el.editId.value === taskId) {
      this.closeForm();
    }

    this.onTasksChanged(tasks, nextSelectedId);
    this.render();
  }

  render() {
    const state = this.getState();

    // Update filter tab indicators
    for (const tab of this.el.filters.querySelectorAll("[data-filter]")) {
      const isActive = tab.dataset.filter === this.currentFilter;
      tab.classList.toggle("is-active", isActive);
      tab.setAttribute("aria-selected", String(isActive));
    }

    const filtered = state.tasks.filter((task) => {
      if (this.currentFilter === "active") return !task.completed;
      if (this.currentFilter === "completed") return task.completed;
      return true;
    });

    this.el.list.innerHTML = "";

    if (filtered.length === 0) {
      const empty = document.createElement("p");
      empty.className = "quest-empty";
      if (this.currentFilter === "completed") {
        empty.textContent = "No completed quests yet.";
      } else if (state.tasks.length === 0) {
        empty.textContent =
          "No quests yet. Add a study goal above or start an open session.";
      } else {
        empty.textContent = "All active quests are complete.";
      }
      this.el.list.appendChild(empty);
      return;
    }

    const fragment = document.createDocumentFragment();
    for (const task of filtered) {
      fragment.appendChild(
        this.buildQuestElement(task, state.selectedTaskId === task.id),
      );
    }
    this.el.list.appendChild(fragment);
  }

  buildQuestElement(task, isSelected) {
    const item = document.createElement("article");
    item.className = `quest-item${isSelected ? " is-selected" : ""}${task.completed ? " is-completed" : ""}`;

    const mult = getDifficultyMultiplier(task.difficulty);
    const multText = `${mult.toFixed(2).replace(/\.00$/, ".0")}x`;
    const diffLabel =
      task.difficulty.charAt(0).toUpperCase() + task.difficulty.slice(1);
    const loggedMins = Math.round(task.focusedMinutes || 0);

    // Complete toggle button
    const checkBtn = document.createElement("button");
    checkBtn.type = "button";
    checkBtn.className = "quest-check";
    checkBtn.dataset.action = "toggle-complete";
    checkBtn.dataset.taskId = task.id;
    checkBtn.setAttribute(
      "aria-label",
      task.completed ? `Reopen ${task.title}` : `Mark ${task.title} completed`,
    );
    if (task.completed) {
      checkBtn.innerHTML = `
                <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                    <polyline points="20 6 9 17 4 12"></polyline>
                </svg>
            `;
    }

    // Body (clickable to select for focus timer)
    const body = document.createElement("div");
    body.className = "quest-body";

    const selectBtn = document.createElement("button");
    selectBtn.type = "button";
    selectBtn.className = "quest-select-btn";
    selectBtn.dataset.action = "select";
    selectBtn.dataset.taskId = task.id;
    selectBtn.disabled = task.completed;
    selectBtn.title = task.completed
      ? "Completed quest"
      : isSelected
        ? "Deselect from timer"
        : "Select for focus timer";

    const titleEl = document.createElement("div");
    titleEl.className = "quest-title";
    titleEl.textContent = task.title;
    selectBtn.appendChild(titleEl);

    if (task.description) {
      const descEl = document.createElement("p");
      descEl.className = "quest-desc";
      descEl.textContent = task.description;
      selectBtn.appendChild(descEl);
    }

    const metaRow = document.createElement("div");
    metaRow.className = "quest-meta-row";

    const diffBadge = document.createElement("span");
    diffBadge.className = `diff-badge diff-badge--${task.difficulty}`;
    diffBadge.textContent = `${diffLabel} ${multText}`;
    metaRow.appendChild(diffBadge);

    if (loggedMins > 0) {
      const loggedEl = document.createElement("span");
      loggedEl.className = "quest-logged";
      loggedEl.textContent = `${loggedMins}m focused`;
      metaRow.appendChild(loggedEl);
    }

    if (isSelected) {
      const selectedEl = document.createElement("span");
      selectedEl.className = "quest-selected-tag";
      selectedEl.textContent = "Linked to timer";
      metaRow.appendChild(selectedEl);
    }

    selectBtn.appendChild(metaRow);
    body.appendChild(selectBtn);

    // Edit & Delete actions
    const actions = document.createElement("div");
    actions.className = "quest-actions";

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

    actions.appendChild(editBtn);
    actions.appendChild(delBtn);

    item.appendChild(checkBtn);
    item.appendChild(body);
    item.appendChild(actions);

    return item;
  }
}
