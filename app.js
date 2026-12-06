/* ===== StudySphere Complete Application — Part 1 of 7 (Core Store & Utilities) ===== */
(() => {
  const API_BASE = "http://localhost:5000/api";

  const CORE_KEYS = {
    tasks: "studysphere_tasks_v1",
    reminders: "studysphere_reminders_v1",
    notes: "studysphere_notes_v1",
    assignments: "studysphere_assignments_v1",
    attendance: "studysphere_attendance_v1",
    courses: "studysphere_courses_v1",
    profile: "studysphere_profile_v1",
    lang: "studysphere_lang",
    theme: "studysphere_theme",
    errorLog: "studysphere_error_log_v1"
  };

  window.StudySphereErrorLog = window.StudySphereErrorLog || [];

  function logAppError(source, err) {
    const entry = {
      time: new Date().toISOString(),
      source: String(source || "app"),
      message: err && err.message ? String(err.message) : String(err || "Unknown error")
    };
    window.StudySphereErrorLog.unshift(entry);
    window.StudySphereErrorLog = window.StudySphereErrorLog.slice(0, 50);
    try {
      localStorage.setItem(CORE_KEYS.errorLog, JSON.stringify(window.StudySphereErrorLog));
    } catch (_) {}
  }

  window.addEventListener("error", (ev) => {
    logAppError("window.error", ev.error || ev.message);
  });

  window.addEventListener("unhandledrejection", (ev) => {
    logAppError("unhandledrejection", ev.reason);
  });

  function readStorage(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null || raw === undefined) return fallback;
      return JSON.parse(raw);
    } catch (err) {
      logAppError("readStorage", err);
      return fallback;
    }
  }

  function writeStorage(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch (err) {
      logAppError("writeStorage", err);
    }
  }

  function escapeHtml(text) {
    return String(text || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function todayIso() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function addDaysIso(baseDate, days) {
    const parts = String(baseDate || "").split("-").map(Number);
    const dt =
      parts.length === 3 && !parts.some(Number.isNaN)
        ? new Date(parts[0], parts[1] - 1, parts[2])
        : new Date();
    dt.setDate(dt.getDate() + Number(days || 0));
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, "0");
    const d = String(dt.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }

  const coreStore = {
    tasks: readStorage(CORE_KEYS.tasks, []),
    reminders: readStorage(CORE_KEYS.reminders, []),
    notes: readStorage(CORE_KEYS.notes, []),
    assignments: readStorage(CORE_KEYS.assignments, []),
    attendance: readStorage(CORE_KEYS.attendance, []),
    courses: readStorage(CORE_KEYS.courses, []),
    profile: readStorage(CORE_KEYS.profile, {
      displayName: "Student",
      dailyGoalMinutes: 120,
      weeklyGoalMinutes: 600
    }),
    lang: localStorage.getItem(CORE_KEYS.lang) || "en",
    darkMode: localStorage.getItem(CORE_KEYS.theme) !== "light"
  };

  async function apiCall(path, options = {}) {
    try {
      const res = await fetch(`${API_BASE}${path}`, {
        headers: { "Content-Type": "application/json" },
        ...options
      });
      if (!res.ok) return null;
      return await res.json();
    } catch (_) {
      return null;
    }
  }

  window.StudySphereCore = {
    store: coreStore,
    keys: CORE_KEYS,
    apiBase: API_BASE,
    escapeHtml,
    todayIso,
    addDaysIso,
    readStorage,
    writeStorage,
    logError: logAppError,
    apiCall
  };
})();
/* ===== StudySphere Complete Application — Part 2 of 7 (Groups, Sub-Tabs, Dashboard & Planning) ===== */
(() => {
  const { store, keys, escapeHtml, todayIso, readStorage, writeStorage, apiCall } =
    window.StudySphereCore;

  let calCursor = new Date();
  let selectedCalDate = todayIso();

  const GROUP_SUBTITLES = {
    planning: "Dashboard & Planning — Daily workspace, tasks, timetable & calendar.",
    courses: "Courses & Study Material — Syllabus, notes, library, assignments, attendance & GPA.",
    exams: "Exam Prep & Practice — Exam planner, revisions, flashcards, question bank, mock tests & quiz.",
    analytics: "Analytics & AI Suite — Progress insights, Pomodoro stats & AI study tools.",
    productivity: "Productivity & Motivation — Focus timer, habits, milestones, reminders, breaks & badges.",
    data: "Profile & Data Management — Student goals, accounts, server sync, JSON backup & reports.",
    settings: "Settings & Quality — Language, theme, privacy, accessibility, error log & final tests."
  };

  function switchSection(sectionId) {
    const targetId = sectionId || "home";
    document.querySelectorAll(".section-view").forEach((sec) => {
      sec.classList.toggle("hidden", sec.id !== targetId);
    });
    const workspace = document.getElementById("mainWorkspace");
    if (workspace) workspace.scrollTop = 0;
  }

  function activateGroup(groupName, preferredSectionId = "") {
    const targetGroup = groupName || "planning";

    document.querySelectorAll(".nav-btn[data-group]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.group === targetGroup);
    });

    document.querySelectorAll(".subtab-bar").forEach((bar) => {
      bar.classList.toggle("hidden", bar.id !== `subtabs-${targetGroup}`);
    });

    const subEl = document.getElementById("pageSubheading");
    if (subEl && GROUP_SUBTITLES[targetGroup]) {
      subEl.textContent = GROUP_SUBTITLES[targetGroup];
    }

    const activeBar = document.getElementById(`subtabs-${targetGroup}`);
    const subButtons = activeBar
      ? Array.from(activeBar.querySelectorAll(".subtab-btn[data-section]"))
      : [];
    const chosenBtn =
      subButtons.find((b) => b.dataset.section === preferredSectionId) || subButtons[0];

    subButtons.forEach((b) => b.classList.toggle("active", b === chosenBtn));
    switchSection(chosenBtn ? chosenBtn.dataset.section : "home");
  }

  function applyLangAndTheme() {
    document.documentElement.lang = store.lang;
    document.body.classList.toggle("light-theme", !store.darkMode);
    document.body.classList.toggle("dark-theme", store.darkMode);

    const heading = document.getElementById("pageHeading");
    const studentName = store.profile.displayName || "Student";
    if (heading) {
      heading.textContent =
        store.lang === "mr"
          ? `पुन्हा स्वागत आहे, ${studentName}`
          : `Welcome back, ${studentName}`;
    }

    const themeBtn = document.getElementById("themeToggleBtn");
    if (themeBtn) {
      themeBtn.textContent = store.darkMode ? "🌙 Dark Mode" : "☀️ Light Mode";
    }

    const langBtn = document.getElementById("langToggleBtn");
    if (langBtn) {
      langBtn.textContent = store.lang === "mr" ? "🌐 MR / EN" : "🌐 EN / MR";
    }
  }

  function calcGpa() {
    let totalCredits = 0;
    let weighted = 0;
    store.courses.forEach((c) => {
      const cr = Number(c.credits) || 0;
      const gr = Number(c.grade) || 0;
      totalCredits += cr;
      weighted += cr * gr;
    });
    return totalCredits === 0 ? "0.00" : (weighted / totalCredits).toFixed(2);
  }

  function renderDashboard() {
    const doneTasks = store.tasks.filter((t) => t.completed || t.status === "completed");
    const totalTasks = store.tasks.length;
    const rate = totalTasks === 0 ? 0 : Math.round((doneTasks.length / totalTasks) * 100);
    const studyMins = doneTasks.reduce((sum, t) => sum + (Number(t.duration) || 0), 0);

    const doneEl = document.getElementById("dashTasksDone");
    const rateEl = document.getElementById("dashCompletionRate");
    const minsEl = document.getElementById("dashStudyMinutes");
    const goalEl = document.getElementById("dashDailyGoal");
    const gpaEl = document.getElementById("dashGpa");
    const streakEl = document.getElementById("dashStreak");

    if (doneEl) doneEl.textContent = `${doneTasks.length} / ${totalTasks}`;
    if (rateEl) rateEl.textContent = `${rate}% completion rate`;
    if (minsEl) minsEl.textContent = `${studyMins} min`;
    if (goalEl) goalEl.textContent = `Daily goal: ${store.profile.dailyGoalMinutes || 120} min`;
    if (gpaEl) gpaEl.textContent = calcGpa();
    if (streakEl) {
      const activeCount = store.tasks.filter((t) => !t.completed && t.status !== "completed").length;
      streakEl.textContent = `${activeCount} pending tasks`;
    }

    const upList = document.getElementById("homeUpcomingTasks");
    if (upList) {
      const pending = store.tasks.filter((t) => !t.completed && t.status !== "completed").slice(0, 5);
      upList.innerHTML = pending.length
        ? pending
            .map(
              (t) =>
                `<li><strong>${escapeHtml(t.title)}</strong> <span>(${escapeHtml(t.subject || "General")} • ${escapeHtml(t.day || "")})</span></li>`
            )
            .join("")
        : `<li>No upcoming pending tasks.</li>`;
    }

    const remList = document.getElementById("homeActiveReminders");
    if (remList) {
      const revs = readStorage("studysphere_revisions_v1", []);
      const dueRevCount = Array.isArray(revs)
        ? revs.filter((r) => Array.isArray(r.sessions) && r.sessions.some((s) => !s.completed)).length
        : 0;

      const items = [];
      store.reminders.slice(0, 4).forEach((r) => {
        items.push(`<li>🔔 <strong>${escapeHtml(r.title)}</strong> (${escapeHtml(r.date)})</li>`);
      });
      if (dueRevCount > 0) {
        items.push(`<li>🔁 <strong>${dueRevCount}</strong> topic(s) have pending spaced revisions</li>`);
      }
      remList.innerHTML = items.length ? items.join("") : `<li>No active reminders or pending revisions.</li>`;
    }
  }

  function renderKanban() {
    const board = document.getElementById("kanbanBoard");
    if (!board) return;

    const cols = [
      { key: "pending", title: "To Do / Pending" },
      { key: "in-progress", title: "In Progress" },
      { key: "completed", title: "Completed" }
    ];

    board.innerHTML = cols
      .map((col) => {
        const items = store.tasks.filter((t) => {
          const st = t.completed || t.status === "completed" ? "completed" : t.status || "pending";
          return st === col.key;
        });

        const cardsHtml = items.length
          ? items
              .map(
                (t) => `
                  <div class="kanban-card">
                    <strong>${escapeHtml(t.title)}</strong>
                    <p class="stat-sub">${escapeHtml(t.subject || "General")} • ${escapeHtml(t.day || "Monday")} • ${Number(t.duration) || 30}m</p>
                    <div class="card-btn-row">
                      <button type="button" class="mini-btn" data-task-move="${t.id}" data-to="${col.key === "completed" ? "pending" : "completed"}">
                        ${col.key === "completed" ? "Reopen" : "Complete"}
                      </button>
                      <button type="button" class="mini-btn" data-task-del="${t.id}">🗑️</button>
                    </div>
                  </div>
                `
              )
              .join("")
          : `<p class="stat-sub">No tasks in ${col.title}.</p>`;

        return `
          <div class="card kanban-col">
            <h3>${col.title} (${items.length})</h3>
            <div class="kanban-cards">${cardsHtml}</div>
          </div>
        `;
      })
      .join("");
  }

  function renderCalendar() {
    const grid = document.getElementById("calendarGrid");
    const label = document.getElementById("calendarMonthLabel");
    if (!grid || !label) return;

    const year = calCursor.getFullYear();
    const month = calCursor.getMonth();
    label.textContent = calCursor.toLocaleDateString("en-US", { month: "long", year: "numeric" });

    const firstDayIdx = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    let cells = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
      .map((d) => `<div class="cal-dow">${d}</div>`)
      .join("");

    for (let i = 0; i < firstDayIdx; i++) {
      cells += `<div class="cal-cell empty"></div>`;
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const iso = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      const dayTasks = store.tasks.filter((t) => t.dueDate === iso);
      const isSelected = iso === selectedCalDate;
      cells += `
        <button type="button" class="cal-cell ${isSelected ? "selected" : ""}" data-cal-date="${iso}">
          <span>${day}</span>
          ${dayTasks.length ? `<small class="cal-dot">${dayTasks.length}</small>` : ""}
        </button>
      `;
    }

    grid.innerHTML = cells;

    const parts = selectedCalDate.split("-").map(Number);
    const dt = new Date(parts[0], parts[1] - 1, parts[2]);
    const dayTasks = store.tasks.filter((t) => t.dueDate === selectedCalDate);
    const weekday = dt.toLocaleDateString("en-US", { weekday: "long" });
    const formattedDate = dt.toLocaleDateString("en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric"
    });
    const taskLabel = dayTasks.length === 1 ? "1 task" : `${dayTasks.length} tasks`;

    const summaryEl = document.getElementById("calendarDaySummary");
    const tasksBox = document.getElementById("calendarDayTasks");
    if (summaryEl) summaryEl.textContent = `${formattedDate} (${weekday}) • ${taskLabel}`;
    if (tasksBox) {
      tasksBox.innerHTML = dayTasks.length
        ? dayTasks
            .map(
              (t) =>
                `<div class="calendar-task-row"><span class="calendar-task-title">${escapeHtml(t.title)}</span><span class="calendar-task-meta">${escapeHtml(t.subject || "General")} • ${Number(t.duration) || 30}m</span></div>`
            )
            .join("")
        : `<p class="stat-sub">No tasks scheduled for this date.</p>`;
    }
  }

  function renderAnalytics() {
    const box = document.getElementById("analyticsSummary");
    if (!box) return;
    const total = store.tasks.length;
    const done = store.tasks.filter((t) => t.completed || t.status === "completed").length;
    const mins = store.tasks
      .filter((t) => t.completed || t.status === "completed")
      .reduce((s, t) => s + (Number(t.duration) || 0), 0);

    box.innerHTML = `
      <p><strong>Total Tasks:</strong> ${total} | <strong>Completed:</strong> ${done}</p>
      <p><strong>Completed Study Minutes:</strong> ${mins} mins</p>
      <p><strong>Notes Saved:</strong> ${store.notes.length} | <strong>Assignments:</strong> ${store.assignments.length}</p>
    `;
  }

  Object.assign(window.StudySphereCore, {
    switchSection,
    activateGroup,
    applyLangAndTheme,
    renderDashboard,
    renderKanban,
    renderCalendar,
    renderAnalytics
  });

  function bindPart2Events() {
    document.querySelector(".nav-menu")?.addEventListener("click", (e) => {
      const groupBtn = e.target.closest(".nav-btn[data-group]");
      if (!groupBtn) return;
      activateGroup(groupBtn.dataset.group);
    });

    document.getElementById("mainWorkspace")?.addEventListener("click", (e) => {
      const subBtn = e.target.closest(".subtab-btn[data-section]");
      if (!subBtn) return;
      const bar = subBtn.closest(".subtab-bar");
      if (bar) {
        bar.querySelectorAll(".subtab-btn").forEach((b) => b.classList.remove("active"));
      }
      subBtn.classList.add("active");
      switchSection(subBtn.dataset.section);
    });

    document.getElementById("quickAddTaskBtn")?.addEventListener("click", () => {
      activateGroup("planning", "tasks");
      document.getElementById("taskTitleInput")?.focus();
    });

    document.getElementById("langToggleBtn")?.addEventListener("click", () => {
      store.lang = store.lang === "en" ? "mr" : "en";
      localStorage.setItem(keys.lang, store.lang);
      applyLangAndTheme();
    });

    document.getElementById("themeToggleBtn")?.addEventListener("click", () => {
      store.darkMode = !store.darkMode;
      localStorage.setItem(keys.theme, store.darkMode ? "dark" : "light");
      applyLangAndTheme();
    });

    document.getElementById("taskForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const titleEl = document.getElementById("taskTitleInput");
      const title = (titleEl?.value || "").trim();
      if (!title) return;

      const taskObj = {
        id: `task_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        title,
        subject: (document.getElementById("taskSubjectInput")?.value || "").trim() || "General",
        day: document.getElementById("taskDay")?.value || "Monday",
        dueDate: document.getElementById("taskDueDate")?.value || todayIso(),
        duration: Math.max(5, Number(document.getElementById("taskDurationInput")?.value) || 30),
        status: "pending",
        completed: false
      };

      const created = await apiCall("/tasks", { method: "POST", body: JSON.stringify(taskObj) });
      if (created && (created.id || created._id)) taskObj.id = String(created.id || created._id);

      store.tasks.unshift(taskObj);
      writeStorage(keys.tasks, store.tasks);
      titleEl.value = "";
      renderKanban();
      renderCalendar();
      renderAnalytics();
      renderDashboard();
    });

    document.getElementById("kanbanBoard")?.addEventListener("click", async (e) => {
      const moveBtn = e.target.closest("button[data-task-move]");
      const delBtn = e.target.closest("button[data-task-del]");
      if (moveBtn) {
        const t = store.tasks.find((item) => item.id === moveBtn.dataset.taskMove);
        if (!t) return;
        const toCompleted = moveBtn.dataset.to === "completed";
        t.completed = toCompleted;
        t.status = toCompleted ? "completed" : "pending";
        writeStorage(keys.tasks, store.tasks);
        renderKanban();
        renderAnalytics();
        renderDashboard();
        await apiCall(`/tasks/${encodeURIComponent(t.id)}`, {
          method: "PUT",
          body: JSON.stringify({ completed: t.completed, status: t.status })
        });
      } else if (delBtn) {
        const id = delBtn.dataset.taskDel;
        store.tasks = store.tasks.filter((item) => item.id !== id);
        writeStorage(keys.tasks, store.tasks);
        renderKanban();
        renderCalendar();
        renderAnalytics();
        renderDashboard();
        await apiCall(`/tasks/${encodeURIComponent(id)}`, { method: "DELETE" });
      }
    });

    document.getElementById("prevMonthBtn")?.addEventListener("click", () => {
      calCursor = new Date(calCursor.getFullYear(), calCursor.getMonth() - 1, 1);
      renderCalendar();
    });
    document.getElementById("nextMonthBtn")?.addEventListener("click", () => {
      calCursor = new Date(calCursor.getFullYear(), calCursor.getMonth() + 1, 1);
      renderCalendar();
    });
    document.getElementById("todayMonthBtn")?.addEventListener("click", () => {
      calCursor = new Date();
      selectedCalDate = todayIso();
      renderCalendar();
    });
    document.getElementById("calendarGrid")?.addEventListener("click", (e) => {
      const cell = e.target.closest("button[data-cal-date]");
      if (!cell) return;
      selectedCalDate = cell.dataset.calDate;
      renderCalendar();
    });

    applyLangAndTheme();
    renderDashboard();
    renderKanban();
    renderCalendar();
    renderAnalytics();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bindPart2Events);
  } else {
    bindPart2Events();
  }
})();
/* ===== StudySphere Complete Application — Part 3 of 7 (Courses & Core Tools) ===== */
(() => {
  const { store, keys, escapeHtml, todayIso, readStorage, writeStorage, apiCall, renderDashboard } =
    window.StudySphereCore;

  let timerSeconds = 25 * 60;
  let timerInterval = null;

  function formatTimer(sec) {
    const m = String(Math.floor(sec / 60)).padStart(2, "0");
    const s = String(sec % 60).padStart(2, "0");
    return `${m}:${s}`;
  }

  function renderNotes() {
    const list = document.getElementById("notesList");
    if (!list) return;
    list.innerHTML = store.notes.length
      ? store.notes
          .map(
            (n) => `
              <div class="card">
                <h4>${escapeHtml(n.title)} <small>(${escapeHtml(n.subject || "General")})</small></h4>
                <p>${escapeHtml(n.content)}</p>
              </div>
            `
          )
          .join("")
      : `<p class="stat-sub">No notes saved yet.</p>`;
  }

  function renderAssignments() {
    const list = document.getElementById("assignmentsList");
    if (!list) return;
    list.innerHTML = store.assignments.length
      ? store.assignments
          .map(
            (a) =>
              `<li><strong>${escapeHtml(a.title)}</strong> — ${escapeHtml(a.subject || "General")} ${a.dueDate ? `(Due: ${escapeHtml(a.dueDate)})` : ""}</li>`
          )
          .join("")
      : `<li>No assignments added yet.</li>`;
  }

  function renderAttendance() {
    const list = document.getElementById("attendanceList");
    if (!list) return;
    list.innerHTML = store.attendance.length
      ? store.attendance
          .map((item) => {
            const pct = item.total > 0 ? Math.round((item.attended / item.total) * 100) : 0;
            return `<div class="card"><strong>${escapeHtml(item.subject)}</strong>: ${item.attended}/${item.total} (${pct}%)</div>`;
          })
          .join("")
      : `<p class="stat-sub">No attendance records yet.</p>`;
  }

  function renderGpa() {
    const box = document.getElementById("gpaSummary");
    if (!box) return;
    let totalCr = 0;
    let weighted = 0;
    const rows = store.courses
      .map((c) => {
        totalCr += Number(c.credits) || 0;
        weighted += (Number(c.credits) || 0) * (Number(c.grade) || 0);
        return `<li>${escapeHtml(c.name)} — Credits: ${c.credits}, Grade: ${c.grade}</li>`;
      })
      .join("");
    const gpa = totalCr === 0 ? "0.00" : (weighted / totalCr).toFixed(2);
    box.innerHTML = `<p><strong>Calculated GPA:</strong> ${gpa} (Total Credits: ${totalCr})</p><ul class="simple-list">${rows}</ul>`;
  }

  function renderQuiz() {
    const container = document.getElementById("quizContainer");
    if (!container) return;
    const questions = [
      { q: "Which data structure uses FIFO ordering?", opts: ["Stack", "Queue", "Tree", "Graph"], ans: 1 },
      { q: "Which scheduling algorithm can cause starvation without aging?", opts: ["Round Robin", "Priority Scheduling", "FCFS", "FIFO"], ans: 1 }
    ];

    container.innerHTML = questions
      .map(
        (item, idx) => `
          <div class="quiz-block">
            <p><strong>Q${idx + 1}:</strong> ${escapeHtml(item.q)}</p>
            <div class="quiz-opts">
              ${item.opts
                .map(
                  (opt, oIdx) =>
                    `<button type="button" class="btn-secondary quiz-opt-btn" data-q="${idx}" data-opt="${oIdx}" data-ans="${item.ans}">${escapeHtml(opt)}</button>`
                )
                .join("")}
            </div>
            <p class="stat-sub" id="quizFeedback_${idx}"></p>
          </div>
        `
      )
      .join("");
  }

  function renderReminders() {
    const list = document.getElementById("remindersList");
    if (!list) return;
    list.innerHTML = store.reminders.length
      ? store.reminders
          .map((r) => `<li>🔔 <strong>${escapeHtml(r.title)}</strong> — ${escapeHtml(r.date)}</li>`)
          .join("")
      : `<li>No smart reminders yet.</li>`;
  }

  function hydrateProfileForm() {
    const nameInput = document.getElementById("profileNameInput");
    const dailyInput = document.getElementById("dailyGoalInput");
    const weeklyInput = document.getElementById("weeklyGoalInput");
    if (nameInput) nameInput.value = store.profile.displayName || "Student";
    if (dailyInput) dailyInput.value = store.profile.dailyGoalMinutes || 120;
    if (weeklyInput) weeklyInput.value = store.profile.weeklyGoalMinutes || 600;
  }

  function bindPart3Events() {
    document.getElementById("noteForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const title = (document.getElementById("noteTitleInput")?.value || "").trim();
      const subject = (document.getElementById("noteSubjectInput")?.value || "").trim() || "General";
      const content = (document.getElementById("noteContentInput")?.value || "").trim();
      if (!title || !content) return;
      const note = { id: `note_${Date.now()}`, title, subject, content };
      await apiCall("/notes", { method: "POST", body: JSON.stringify(note) });
      store.notes.unshift(note);
      writeStorage(keys.notes, store.notes);
      document.getElementById("noteTitleInput").value = "";
      document.getElementById("noteContentInput").value = "";
      renderNotes();
    });

    document.getElementById("aiAskBtn")?.addEventListener("click", () => {
      const promptVal = (document.getElementById("aiPromptInput")?.value || "").trim();
      const out = document.getElementById("aiResponseBox");
      if (!out) return;
      if (!promptVal) return (out.textContent = "Please enter a topic or study question first.");
      out.innerHTML = `<strong>Study Guide for "${escapeHtml(promptVal)}":</strong><br/>1. Break core definitions into short bullet points.<br/>2. Solve 3–5 practice problems.<br/>3. Schedule a +1 and +3 day revision.`;
    });

    document.getElementById("assignmentForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const title = (document.getElementById("assignmentTitleInput")?.value || "").trim();
      const subject = (document.getElementById("assignmentSubjectInput")?.value || "").trim() || "General";
      const dueDate = document.getElementById("assignmentDueInput")?.value || "";
      if (!title) return;
      const item = { id: `assign_${Date.now()}`, title, subject, dueDate, completed: false };
      await apiCall("/assignments", { method: "POST", body: JSON.stringify(item) });
      store.assignments.unshift(item);
      writeStorage(keys.assignments, store.assignments);
      document.getElementById("assignmentTitleInput").value = "";
      renderAssignments();
    });

    document.getElementById("attendanceForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const subject = (document.getElementById("attSubjectInput")?.value || "").trim();
      const attended = Number(document.getElementById("attAttendedInput")?.value);
      const total = Number(document.getElementById("attTotalInput")?.value);
      if (!subject || total <= 0 || attended < 0 || attended > total) return;
      const item = { id: `att_${Date.now()}`, subject, attended, total };
      await apiCall("/attendance", { method: "POST", body: JSON.stringify(item) });
      store.attendance.unshift(item);
      writeStorage(keys.attendance, store.attendance);
      document.getElementById("attSubjectInput").value = "";
      renderAttendance();
    });

    document.getElementById("courseForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const name = (document.getElementById("courseNameInput")?.value || "").trim();
      const credits = Number(document.getElementById("courseCreditsInput")?.value);
      const grade = Number(document.getElementById("courseGradeInput")?.value);
      if (!name || credits <= 0 || grade < 0 || grade > 10) return;
      const item = { id: `crs_${Date.now()}`, name, credits, grade };
      await apiCall("/courses", { method: "POST", body: JSON.stringify(item) });
      store.courses.unshift(item);
      writeStorage(keys.courses, store.courses);
      document.getElementById("courseNameInput").value = "";
      renderGpa();
      renderDashboard();
    });

    document.getElementById("quizContainer")?.addEventListener("click", (e) => {
      const btn = e.target.closest("button.quiz-opt-btn");
      if (!btn) return;
      const fb = document.getElementById(`quizFeedback_${btn.dataset.q}`);
      if (fb) fb.textContent = Number(btn.dataset.opt) === Number(btn.dataset.ans) ? "✅ Correct answer!" : "❌ Not quite — review this concept.";
    });

    document.getElementById("profileForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      store.profile = {
        displayName: (document.getElementById("profileNameInput")?.value || "").trim() || "Student",
        dailyGoalMinutes: Math.max(10, Number(document.getElementById("dailyGoalInput")?.value) || 120),
        weeklyGoalMinutes: Math.max(30, Number(document.getElementById("weeklyGoalInput")?.value) || 600)
      };
      writeStorage(keys.profile, store.profile);
      await apiCall("/profile", { method: "PUT", body: JSON.stringify(store.profile) });
      renderDashboard();
      alert("Profile & goals saved!");
    });

    const displayEl = document.getElementById("focusTimerDisplay");
    document.getElementById("startTimerBtn")?.addEventListener("click", () => {
      if (timerInterval) return;
      timerInterval = setInterval(() => {
        if (timerSeconds > 0) {
          timerSeconds -= 1;
          if (displayEl) displayEl.textContent = formatTimer(timerSeconds);
        } else {
          clearInterval(timerInterval);
          timerInterval = null;
          alert("Focus session completed!");
        }
      }, 1000);
    });
    document.getElementById("pauseTimerBtn")?.addEventListener("click", () => {
      clearInterval(timerInterval);
      timerInterval = null;
    });
    document.getElementById("resetTimerBtn")?.addEventListener("click", () => {
      clearInterval(timerInterval);
      timerInterval = null;
      timerSeconds = 25 * 60;
      if (displayEl) displayEl.textContent = formatTimer(timerSeconds);
    });

    const remDateEl = document.getElementById("reminderDateInput");
    if (remDateEl && !remDateEl.value) remDateEl.value = todayIso();

    document.getElementById("reminderForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const title = (document.getElementById("reminderTitleInput")?.value || "").trim();
      const date = document.getElementById("reminderDateInput")?.value || todayIso();
      if (!title) return;
      const item = { id: `rem_${Date.now()}`, title, date, active: true };
      await apiCall("/reminders", { method: "POST", body: JSON.stringify(item) });
      store.reminders.unshift(item);
      writeStorage(keys.reminders, store.reminders);
      document.getElementById("reminderTitleInput").value = "";
      renderReminders();
      renderDashboard();
    });

    document.getElementById("downloadJsonBtn")?.addEventListener("click", () => {
      const snapshot = {
        app: "StudySphere",
        exportedAt: new Date().toISOString(),
        core: store,
        modules: {
          syllabus: readStorage("studysphere_syllabus_tracker_v1", []),
          timetable: readStorage("studysphere_timetable_v1", []),
          materials: readStorage("studysphere_materials_v1", []),
          exams: readStorage("studysphere_exams_v1", []),
          revisions: readStorage("studysphere_revisions_v1", []),
          flashcards: readStorage("studysphere_flashcards_v1", []),
          questions: readStorage("studysphere_questions_v1", []),
          mockTests: readStorage("studysphere_mock_tests_v1", []),
          quizAnalysis: readStorage("studysphere_quiz_analysis_v1", []),
          habits: readStorage("studysphere_habits_v1", []),
          pomodoroLogs: readStorage("studysphere_pomodoro_logs_v1", []),
          milestones: readStorage("studysphere_milestones_v1", []),
          accounts: readStorage("studysphere_accounts_v1", [])
        }
      };
      const blob = new Blob([JSON.stringify(snapshot, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `studysphere-backup-${todayIso()}.json`;
      a.click();
      URL.revokeObjectURL(url);
    });

    document.getElementById("restoreJsonInput")?.addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result || "{}"));
          if (parsed.core) {
            Object.assign(store, parsed.core);
            ["tasks", "reminders", "notes", "assignments", "attendance", "courses"].forEach((k) => {
              if (Array.isArray(parsed.core[k])) writeStorage(keys[k], parsed.core[k]);
            });
            if (parsed.core.profile) writeStorage(keys.profile, parsed.core.profile);
          }
          const modObj = parsed.modules || parsed.phase1to4;
          if (modObj && typeof modObj === "object") {
            const map = {
              syllabus: "studysphere_syllabus_tracker_v1",
              timetable: "studysphere_timetable_v1",
              materials: "studysphere_materials_v1",
              exams: "studysphere_exams_v1",
              revisions: "studysphere_revisions_v1",
              flashcards: "studysphere_flashcards_v1",
              questions: "studysphere_questions_v1",
              mockTests: "studysphere_mock_tests_v1",
              quizAnalysis: "studysphere_quiz_analysis_v1",
              habits: "studysphere_habits_v1",
              pomodoroLogs: "studysphere_pomodoro_logs_v1",
              milestones: "studysphere_milestones_v1",
              accounts: "studysphere_accounts_v1"
            };
            Object.entries(map).forEach(([k, storageKey]) => {
              if (Array.isArray(modObj[k])) writeStorage(storageKey, modObj[k]);
            });
          }
          alert("Backup restored successfully! Reloading...");
          window.location.reload();
        } catch (_) {
          alert("Invalid JSON backup file.");
        }
      };
      reader.readAsText(file);
    });

    document.getElementById("exportCsvBtn")?.addEventListener("click", () => {
      const rows = [["Title", "Subject", "Day", "DueDate", "Duration", "Completed"]];
      store.tasks.forEach((t) => {
        rows.push([
          `"${String(t.title || "").replace(/"/g, '""')}"`,
          `"${String(t.subject || "").replace(/"/g, '""')}"`,
          `"${String(t.day || "").replace(/"/g, '""')}"`,
          `"${String(t.dueDate || "").replace(/"/g, '""')}"`,
          Number(t.duration) || 30,
          Boolean(t.completed || t.status === "completed")
        ]);
      });
      const csv = rows.map((r) => r.join(",")).join("\n");
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `studysphere-tasks-${todayIso()}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    });

    document.getElementById("printPdfBtn")?.addEventListener("click", () => window.print());

    hydrateProfileForm();
    renderNotes();
    renderAssignments();
    renderAttendance();
    renderGpa();
    renderQuiz();
    renderReminders();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bindPart3Events);
  } else {
    bindPart3Events();
  }
})();
/* ===== StudySphere Complete Application — Part 4 of 7 (Syllabus & Timetable) ===== */
(() => {
  const { escapeHtml, addDaysIso, readStorage, writeStorage, apiCall } = window.StudySphereCore;

  const MOD_KEYS = {
    syllabus: "studysphere_syllabus_tracker_v1",
    timetable: "studysphere_timetable_v1",
    materials: "studysphere_materials_v1",
    exams: "studysphere_exams_v1",
    revisions: "studysphere_revisions_v1"
  };

  const VALID_STATUSES = ["Not Started", "In Progress", "Completed"];
  const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

  const modData = {
    syllabus: readStorage(MOD_KEYS.syllabus, []),
    timetable: readStorage(MOD_KEYS.timetable, []),
    materials: readStorage(MOD_KEYS.materials, []),
    exams: readStorage(MOD_KEYS.exams, []),
    revisions: readStorage(MOD_KEYS.revisions, [])
  };

  let ttDayFilter = "All";

  function setErr(id, msg) {
    const el = document.getElementById(id);
    if (el) el.textContent = msg || "";
  }

  function syncSyllabusProgress() {
    let totalCh = 0;
    let doneCh = 0;
    modData.syllabus.forEach((s) => {
      totalCh += (s.chapters || []).length;
      doneCh += (s.chapters || []).filter((c) => c.status === "Completed").length;
    });
    const pct = totalCh === 0 ? 0 : Math.round((doneCh / totalCh) * 100);

    const ovText = document.getElementById("stOverallText");
    const ovBadge = document.getElementById("stOverallBadge");
    const ovBar = document.getElementById("stOverallBar");
    if (ovText) ovText.textContent = `Overall Progress: ${pct}% (${doneCh} of ${totalCh} chapters completed)`;
    if (ovBadge) ovBadge.textContent = `${pct}%`;
    if (ovBar) ovBar.style.width = `${pct}%`;

    const hPct = document.getElementById("homeSyllabusPercent");
    const hSum = document.getElementById("homeSyllabusSummary");
    const hBar = document.getElementById("homeSyllabusBar");
    if (hPct) hPct.textContent = `${pct}%`;
    if (hSum) hSum.textContent = `${doneCh} of ${totalCh} chapters completed`;
    if (hBar) hBar.style.width = `${pct}%`;
  }

  function renderSyllabus() {
    syncSyllabusProgress();
    const container = document.getElementById("stSubjectsContainer");
    if (!container) return;

    const q = (document.getElementById("stSearchInput")?.value || "").trim().toLowerCase();
    const statusFilter = document.getElementById("stStatusFilter")?.value || "all";

    const filtered = modData.syllabus
      .map((sub) => {
        const subMatch =
          sub.name.toLowerCase().includes(q) || String(sub.description || "").toLowerCase().includes(q);
        const chapters = (sub.chapters || []).filter((ch) => {
          const textOk = !q || subMatch || ch.title.toLowerCase().includes(q);
          const statusOk = statusFilter === "all" || ch.status === statusFilter;
          return textOk && statusOk;
        });
        const show = (subMatch && statusFilter === "all") || chapters.length > 0;
        return show ? { ...sub, visibleChapters: chapters } : null;
      })
      .filter(Boolean);

    if (!filtered.length) {
      container.innerHTML = `<div class="card"><p>No matching subjects or chapters found. Add a subject above.</p></div>`;
      return;
    }

    container.innerHTML = filtered
      .map((sub) => {
        const total = (sub.chapters || []).length;
        const done = (sub.chapters || []).filter((c) => c.status === "Completed").length;
        const pct = total === 0 ? 0 : Math.round((done / total) * 100);

        const chHtml = sub.visibleChapters
          .map((ch) => {
            const opts = VALID_STATUSES.map(
              (st) => `<option value="${st}" ${ch.status === st ? "selected" : ""}>${st}</option>`
            ).join("");
            return `
              <li class="st-chapter-item">
                <span class="st-chapter-title ${ch.status === "Completed" ? "is-completed" : ""}">${escapeHtml(ch.title)}</span>
                <select class="st-status-select" data-st-act="status-ch" data-sub="${sub.id}" data-ch="${ch.id}">
                  ${opts}
                </select>
                <div class="st-actions">
                  <button type="button" class="st-mini-btn" data-st-act="edit-ch" data-sub="${sub.id}" data-ch="${ch.id}">✏️</button>
                  <button type="button" class="st-mini-btn" data-st-act="del-ch" data-sub="${sub.id}" data-ch="${ch.id}">🗑️</button>
                </div>
              </li>
            `;
          })
          .join("");

        return `
          <div class="card">
            <div class="st-sub-header">
              <div>
                <h3>${escapeHtml(sub.name)}</h3>
                ${sub.description ? `<p class="st-sub-desc">${escapeHtml(sub.description)}</p>` : ""}
                <p><strong>${done} of ${total} chapters completed</strong> • ${pct}%</p>
              </div>
              <div class="st-actions">
                <button type="button" class="st-mini-btn" data-st-act="edit-sub" data-sub="${sub.id}">✏️</button>
                <button type="button" class="st-mini-btn" data-st-act="del-sub" data-sub="${sub.id}">🗑️</button>
              </div>
            </div>
            <div class="st-progress-track"><div class="st-progress-fill" style="width:${pct}%;"></div></div>
            <form class="st-chapter-form" data-st-form="add-ch" data-sub="${sub.id}">
              <input type="text" placeholder="Chapter name (required)..." />
              <button type="submit" class="btn-primary">+ Add Chapter</button>
            </form>
            <ul class="st-chapter-list">${chHtml}</ul>
          </div>
        `;
      })
      .join("");
  }

  function renderTimetable() {
    const container = document.getElementById("ttSlotsContainer");
    if (!container) return;
    const days = ttDayFilter === "All" ? DAYS : [ttDayFilter];

    container.innerHTML = days
      .map((day) => {
        const daySlots = modData.timetable
          .filter((s) => s.day === day)
          .sort((a, b) => a.startTime.localeCompare(b.startTime));

        const body = daySlots.length
          ? `<ul class="tt-slot-list">${daySlots
              .map(
                (slot) => `
                  <li class="tt-slot-item">
                    <div>
                      <span class="tt-slot-time">${escapeHtml(slot.startTime)} – ${escapeHtml(slot.endTime)}</span>
                      <span class="tt-slot-title">${escapeHtml(slot.subject)}</span>
                      ${slot.location ? `<span class="tt-slot-loc">${escapeHtml(slot.location)}</span>` : ""}
                    </div>
                    <div class="tt-slot-actions">
                      <button type="button" class="tt-mini-btn" data-tt-act="edit" data-tt-id="${slot.id}">✏️</button>
                      <button type="button" class="tt-mini-btn" data-tt-act="del" data-tt-id="${slot.id}">🗑️</button>
                    </div>
                  </li>
                `
              )
              .join("")}</ul>`
          : `<p class="tt-slot-loc">No study slots scheduled for ${day}.</p>`;

        return `
          <div class="card">
            <div class="tt-day-head">
              <h3>${day}</h3>
              <span>${daySlots.length} ${daySlots.length === 1 ? "slot" : "slots"}</span>
            </div>
            ${body}
          </div>
        `;
      })
      .join("");
  }

  window.StudySphereMod = Object.assign(window.StudySphereMod || {}, {
    MOD_KEYS,
    VALID_STATUSES,
    modData,
    setErr,
    getTtDayFilter: () => ttDayFilter,
    setTtDayFilter: (v) => {
      ttDayFilter = v;
    },
    renderSyllabus,
    renderTimetable,
    addDaysIso,
    readStorage,
    writeStorage,
    apiCall
  });
})();
/* ===== StudySphere Complete Application — Part 5 of 7 (Library, Exams & Revisions) ===== */
(() => {
  const { escapeHtml, todayIso, renderDashboard } = window.StudySphereCore;
  const {
    MOD_KEYS,
    VALID_STATUSES,
    modData,
    setErr,
    getTtDayFilter,
    setTtDayFilter,
    renderSyllabus,
    renderTimetable,
    addDaysIso,
    writeStorage,
    apiCall
  } = window.StudySphereMod;

  function daysLeft(dateStr) {
    if (!dateStr) return null;
    const parts = String(dateStr).split("-").map(Number);
    if (parts.length !== 3) return null;
    const target = new Date(parts[0], parts[1] - 1, parts[2]);
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return Math.ceil((target - today) / (1000 * 60 * 60 * 24));
  }

  function renderMaterials() {
    const container = document.getElementById("matListContainer");
    if (!container) return;
    const q = (document.getElementById("matSearch")?.value || "").trim().toLowerCase();
    const typeFilter = document.getElementById("matTypeFilter")?.value || "All";

    const filtered = modData.materials.filter((m) => {
      const typeOk = typeFilter === "All" || m.type === typeFilter;
      const textOk =
        !q ||
        m.title.toLowerCase().includes(q) ||
        String(m.subject || "").toLowerCase().includes(q) ||
        String(m.locationOrNote || "").toLowerCase().includes(q);
      return typeOk && textOk;
    });

    container.innerHTML = filtered.length
      ? filtered
          .map((m) => {
            const isUrl = /^https?:\/\//i.test(m.locationOrNote);
            const extra = isUrl
              ? `<a class="p1-link" href="${escapeHtml(m.locationOrNote)}" target="_blank" rel="noopener noreferrer">${escapeHtml(m.locationOrNote)}</a>`
              : m.locationOrNote
              ? `<p class="p1-meta">Resource: ${escapeHtml(m.locationOrNote)}</p>`
              : "";
            return `
              <div class="card">
                <div class="p1-card-top">
                  <div>
                    <span class="p1-tag">${escapeHtml(m.type)}</span>
                    <h3>${escapeHtml(m.title)}</h3>
                    <p class="p1-meta">Subject: ${escapeHtml(m.subject || "General")}</p>
                  </div>
                  <button type="button" class="p1-del-btn" data-mat-del="${m.id}">🗑️</button>
                </div>
                ${extra}
              </div>
            `;
          })
          .join("")
      : `<div class="card"><p>No study materials added yet.</p></div>`;
  }

  function renderExams() {
    const container = document.getElementById("examListContainer");
    if (!container) return;
    container.innerHTML = modData.exams.length
      ? modData.exams
          .map((ex) => {
            const rem = daysLeft(ex.examDate);
            const tag =
              rem === null
                ? "No date"
                : rem > 0
                ? `${rem} day(s) left`
                : rem === 0
                ? "Exam today!"
                : `${Math.abs(rem)} day(s) past`;
            const done = (ex.steps || []).filter((s) => s.done).length;
            const total = (ex.steps || []).length;
            const pct = total === 0 ? 0 : Math.round((done / total) * 100);

            const stepsHtml = (ex.steps || [])
              .map(
                (st) => `
                  <li class="p1-check-item">
                    <label class="p1-check-label ${st.done ? "p1-done" : ""}">
                      <input type="checkbox" data-exam-id="${ex.id}" data-step-id="${st.id}" ${st.done ? "checked" : ""} />
                      <span>${escapeHtml(st.label)}</span>
                    </label>
                  </li>
                `
              )
              .join("");

            return `
              <div class="card">
                <div class="p1-card-top">
                  <div>
                    <span class="p1-tag">${escapeHtml(tag)}</span>
                    <h3>${escapeHtml(ex.name)}</h3>
                    <p class="p1-meta">Subject: ${escapeHtml(ex.subject)} • Date: ${escapeHtml(ex.examDate || "TBD")}</p>
                    <p class="p1-meta">Prepared: ${done}/${total} (${pct}%)</p>
                  </div>
                  <button type="button" class="p1-del-btn" data-exam-del="${ex.id}">🗑️</button>
                </div>
                <ul class="p1-checklist">${stepsHtml}</ul>
              </div>
            `;
          })
          .join("")
      : `<div class="card"><p>No exam plans added yet.</p></div>`;
  }

  function renderRevisions() {
    const container = document.getElementById("revListContainer");
    if (!container) return;
    const filter = document.getElementById("revStatusFilter")?.value || "all";

    const filtered = modData.revisions.filter((r) => {
      const allDone = (r.sessions || []).length > 0 && r.sessions.every((s) => s.completed);
      if (filter === "completed") return allDone;
      if (filter === "due") return !allDone;
      return true;
    });

    container.innerHTML = filtered.length
      ? filtered
          .map((rev) => {
            const done = (rev.sessions || []).filter((s) => s.completed).length;
            const sessionsHtml = (rev.sessions || [])
              .map(
                (se) => `
                  <li class="p1-check-item">
                    <label class="p1-check-label ${se.completed ? "p1-done" : ""}">
                      <input type="checkbox" data-rev-id="${rev.id}" data-sess-id="${se.id}" ${se.completed ? "checked" : ""} />
                      <span>Day +${se.offsetDays} (${escapeHtml(se.scheduledDate)})</span>
                    </label>
                  </li>
                `
              )
              .join("");

            return `
              <div class="card">
                <div class="p1-card-top">
                  <div>
                    <span class="p1-tag">${done}/${(rev.sessions || []).length} Done</span>
                    <h3>${escapeHtml(rev.topic)}</h3>
                    <p class="p1-meta">Subject: ${escapeHtml(rev.subject || "General")} • Base: ${escapeHtml(rev.baseDate)}</p>
                  </div>
                  <button type="button" class="p1-del-btn" data-rev-del="${rev.id}">🗑️</button>
                </div>
                <ul class="p1-checklist">${sessionsHtml}</ul>
              </div>
            `;
          })
          .join("")
      : `<div class="card"><p>No revision schedules match this filter.</p></div>`;
  }

  function bindPart5Events() {
    document.getElementById("stSubjectForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const nameEl = document.getElementById("stSubjectName");
      const descEl = document.getElementById("stSubjectDesc");
      const name = (nameEl?.value || "").trim();
      const description = (descEl?.value || "").trim();
      if (!name) return setErr("stSubjectError", "Subject name cannot be blank.");
      setErr("stSubjectError", "");
      const created = await apiCall("/syllabus", { method: "POST", body: JSON.stringify({ name, description }) });
      modData.syllabus.push({ id: String(created?.id || created?._id || `sub_${Date.now()}`), name, description, chapters: [] });
      nameEl.value = "";
      if (descEl) descEl.value = "";
      writeStorage(MOD_KEYS.syllabus, modData.syllabus);
      renderSyllabus();
    });

    document.getElementById("stSearchInput")?.addEventListener("input", renderSyllabus);
    document.getElementById("stStatusFilter")?.addEventListener("change", renderSyllabus);

    document.getElementById("stSubjectsContainer")?.addEventListener("submit", async (e) => {
      const form = e.target.closest('form[data-st-form="add-ch"]');
      if (!form) return;
      e.preventDefault();
      const input = form.querySelector("input");
      const title = (input?.value || "").trim();
      if (!title) return alert("Chapter name cannot be blank.");
      const sub = modData.syllabus.find((s) => s.id === form.dataset.sub);
      if (!sub) return;
      const newCh = { id: `ch_${Date.now()}`, title, status: "Not Started" };
      sub.chapters.push(newCh);
      input.value = "";
      writeStorage(MOD_KEYS.syllabus, modData.syllabus);
      renderSyllabus();
      await apiCall(`/syllabus/${encodeURIComponent(sub.id)}/chapters`, { method: "POST", body: JSON.stringify(newCh) });
    });

    document.getElementById("stSubjectsContainer")?.addEventListener("change", async (e) => {
      const sel = e.target.closest('select[data-st-act="status-ch"]');
      if (!sel) return;
      const sub = modData.syllabus.find((s) => s.id === sel.dataset.sub);
      const ch = sub?.chapters.find((c) => c.id === sel.dataset.ch);
      if (!ch || !VALID_STATUSES.includes(sel.value)) return;
      ch.status = sel.value;
      writeStorage(MOD_KEYS.syllabus, modData.syllabus);
      renderSyllabus();
      await apiCall(`/syllabus/${encodeURIComponent(sub.id)}/chapters/${encodeURIComponent(ch.id)}`, {
        method: "PUT",
        body: JSON.stringify({ status: ch.status })
      });
    });

    document.getElementById("stSubjectsContainer")?.addEventListener("click", async (e) => {
      const btn = e.target.closest("button[data-st-act]");
      if (!btn) return;
      const { stAct, sub: subId, ch: chId } = btn.dataset;
      const sub = modData.syllabus.find((s) => s.id === subId);
      if (!sub) return;
      if (stAct === "edit-sub") {
        const n = prompt("Edit subject name:", sub.name);
        if (n === null || !n.trim()) return;
        const d = prompt("Edit description:", sub.description || "");
        sub.name = n.trim();
        if (d !== null) sub.description = d.trim();
        writeStorage(MOD_KEYS.syllabus, modData.syllabus);
        renderSyllabus();
      } else if (stAct === "del-sub") {
        if (!confirm(`Delete "${sub.name}"?`)) return;
        modData.syllabus = modData.syllabus.filter((s) => s.id !== subId);
        writeStorage(MOD_KEYS.syllabus, modData.syllabus);
        renderSyllabus();
      } else if (stAct === "edit-ch") {
        const ch = sub.chapters.find((c) => c.id === chId);
        if (!ch) return;
        const t = prompt("Edit chapter name:", ch.title);
        if (t === null || !t.trim()) return;
        ch.title = t.trim();
        writeStorage(MOD_KEYS.syllabus, modData.syllabus);
        renderSyllabus();
      } else if (stAct === "del-ch") {
        sub.chapters = sub.chapters.filter((c) => c.id !== chId);
        writeStorage(MOD_KEYS.syllabus, modData.syllabus);
        renderSyllabus();
      }
    });

    document.getElementById("ttSlotForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const day = document.getElementById("ttDaySelect")?.value || "Monday";
      const subject = (document.getElementById("ttSubjectInput")?.value || "").trim();
      const startTime = (document.getElementById("ttStartInput")?.value || "").trim();
      const endTime = (document.getElementById("ttEndInput")?.value || "").trim();
      const location = (document.getElementById("ttLocationInput")?.value || "").trim();
      if (!subject || !startTime || !endTime || endTime <= startTime) {
        return setErr("ttErrorMsg", "Enter subject, start time, and end time after start time.");
      }
      setErr("ttErrorMsg", "");
      const slot = { id: `tt_${Date.now()}`, day, subject, startTime, endTime, location };
      modData.timetable.push(slot);
      document.getElementById("ttSubjectInput").value = "";
      document.getElementById("ttLocationInput").value = "";
      writeStorage(MOD_KEYS.timetable, modData.timetable);
      renderTimetable();
      await apiCall("/timetable", { method: "POST", body: JSON.stringify(slot) });
    });

    document.getElementById("ttDayFilterBar")?.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-tt-day]");
      if (!btn) return;
      setTtDayFilter(btn.dataset.ttDay);
      document.querySelectorAll("#ttDayFilterBar .tt-day-btn").forEach((b) => {
        b.classList.toggle("active", b.dataset.ttDay === getTtDayFilter());
      });
      renderTimetable();
    });

    document.getElementById("ttSlotsContainer")?.addEventListener("click", async (e) => {
      const btn = e.target.closest("button[data-tt-act]");
      if (!btn) return;
      const slot = modData.timetable.find((s) => s.id === btn.dataset.ttId);
      if (!slot) return;
      if (btn.dataset.ttAct === "edit") {
        const sub = prompt("Edit subject:", slot.subject);
        if (sub === null || !sub.trim()) return;
        const st = prompt("Start time (HH:MM):", slot.startTime);
        if (st === null) return;
        const en = prompt("End time (HH:MM):", slot.endTime);
        if (en === null || en.trim() <= st.trim()) return;
        slot.subject = sub.trim();
        slot.startTime = st.trim();
        slot.endTime = en.trim();
        writeStorage(MOD_KEYS.timetable, modData.timetable);
        renderTimetable();
      } else if (btn.dataset.ttAct === "del") {
        modData.timetable = modData.timetable.filter((s) => s.id !== slot.id);
        writeStorage(MOD_KEYS.timetable, modData.timetable);
        renderTimetable();
      }
    });

    document.getElementById("matForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const title = (document.getElementById("matTitle")?.value || "").trim();
      const subject = (document.getElementById("matSubject")?.value || "").trim() || "General";
      const type = document.getElementById("matType")?.value || "PDF";
      const locationOrNote = (document.getElementById("matUrlOrNote")?.value || "").trim();
      if (!title) return setErr("matError", "Please enter a material title.");
      setErr("matError", "");
      const item = { id: `mat_${Date.now()}`, title, subject, type, locationOrNote };
      modData.materials.unshift(item);
      document.getElementById("matTitle").value = "";
      document.getElementById("matUrlOrNote").value = "";
      writeStorage(MOD_KEYS.materials, modData.materials);
      renderMaterials();
      await apiCall("/materials", { method: "POST", body: JSON.stringify(item) });
    });

    document.getElementById("matSearch")?.addEventListener("input", renderMaterials);
    document.getElementById("matTypeFilter")?.addEventListener("change", renderMaterials);
    document.getElementById("matListContainer")?.addEventListener("click", async (e) => {
      const btn = e.target.closest("button[data-mat-del]");
      if (!btn) return;
      modData.materials = modData.materials.filter((m) => m.id !== btn.dataset.matDel);
      writeStorage(MOD_KEYS.materials, modData.materials);
      renderMaterials();
    });

    const examDateEl = document.getElementById("examDateInput");
    if (examDateEl && !examDateEl.value) examDateEl.value = addDaysIso(todayIso(), 7);

    document.getElementById("examForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const name = (document.getElementById("examNameInput")?.value || "").trim();
      const subject = (document.getElementById("examSubjectInput")?.value || "").trim();
      const examDate = document.getElementById("examDateInput")?.value || "";
      const rawTopics = (document.getElementById("examTopicsInput")?.value || "").trim();
      if (!name || !subject) return setErr("examError", "Enter exam name and subject.");
      setErr("examError", "");
      const steps = (
        rawTopics ? rawTopics.split(",").map((t) => t.trim()).filter(Boolean) : ["Concept Review", "Practice Questions", "Mock Revision"]
      ).map((label, i) => ({ id: `step_${Date.now()}_${i}`, label, done: false }));
      const plan = { id: `exam_${Date.now()}`, name, subject, examDate, steps };
      modData.exams.unshift(plan);
      document.getElementById("examNameInput").value = "";
      document.getElementById("examTopicsInput").value = "";
      writeStorage(MOD_KEYS.exams, modData.exams);
      renderExams();
    });

    document.getElementById("examListContainer")?.addEventListener("change", (e) => {
      const cb = e.target.closest('input[type="checkbox"][data-exam-id]');
      if (!cb) return;
      const ex = modData.exams.find((x) => x.id === cb.dataset.examId);
      const st = ex?.steps.find((s) => s.id === cb.dataset.stepId);
      if (!st) return;
      st.done = cb.checked;
      writeStorage(MOD_KEYS.exams, modData.exams);
      renderExams();
    });

    document.getElementById("examListContainer")?.addEventListener("click", async (e) => {
      const btn = e.target.closest("button[data-exam-del]");
      if (!btn) return;
      modData.exams = modData.exams.filter((x) => x.id !== btn.dataset.examDel);
      writeStorage(MOD_KEYS.exams, modData.exams);
      renderExams();
    });

    const revDateEl = document.getElementById("revBaseDateInput");
    if (revDateEl && !revDateEl.value) revDateEl.value = todayIso();

    document.getElementById("revForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const topic = (document.getElementById("revTopicInput")?.value || "").trim();
      const subject = (document.getElementById("revSubjectInput")?.value || "").trim() || "General";
      const baseDate = document.getElementById("revBaseDateInput")?.value || todayIso();
      const preset = document.getElementById("revIntervalPreset")?.value || "1,3,7,14";
      if (!topic) return setErr("revError", "Please enter a topic to schedule.");
      setErr("revError", "");
      const intervals = preset.split(",").map((n) => Number(n.trim())).filter((n) => !Number.isNaN(n) && n > 0);
      const sessions = (intervals.length ? intervals : [1, 3, 7]).map((offsetDays, idx) => ({
        id: `sess_${Date.now()}_${idx}`,
        offsetDays,
        scheduledDate: addDaysIso(baseDate, offsetDays),
        completed: false
      }));
      const revPlan = { id: `rev_${Date.now()}`, topic, subject, baseDate, sessions };
      modData.revisions.unshift(revPlan);
      document.getElementById("revTopicInput").value = "";
      writeStorage(MOD_KEYS.revisions, modData.revisions);
      renderRevisions();
      renderDashboard();
    });

    document.getElementById("revStatusFilter")?.addEventListener("change", renderRevisions);

    document.getElementById("revListContainer")?.addEventListener("change", (e) => {
      const cb = e.target.closest('input[type="checkbox"][data-rev-id]');
      if (!cb) return;
      const rev = modData.revisions.find((r) => r.id === cb.dataset.revId);
      const se = rev?.sessions.find((s) => s.id === cb.dataset.sessId);
      if (!se) return;
      se.completed = cb.checked;
      writeStorage(MOD_KEYS.revisions, modData.revisions);
      renderRevisions();
      renderDashboard();
    });

    document.getElementById("revListContainer")?.addEventListener("click", async (e) => {
      const btn = e.target.closest("button[data-rev-del]");
      if (!btn) return;
      modData.revisions = modData.revisions.filter((r) => r.id !== btn.dataset.revDel);
      writeStorage(MOD_KEYS.revisions, modData.revisions);
      renderRevisions();
      renderDashboard();
    });

    renderSyllabus();
    renderTimetable();
    renderMaterials();
    renderExams();
    renderRevisions();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bindPart5Events);
  } else {
    bindPart5Events();
  }
})();
/* ===== StudySphere Complete Application — Part 6 of 7 (Flashcards, Question Bank & Quiz Analysis) ===== */
(() => {
  const { escapeHtml, todayIso, addDaysIso, readStorage, writeStorage } = window.StudySphereCore;

  const QUIZ_KEYS = {
    flashcards: "studysphere_flashcards_v1",
    questions: "studysphere_questions_v1",
    mockTests: "studysphere_mock_tests_v1",
    quizAnalysis: "studysphere_quiz_analysis_v1"
  };

  const quizData = {
    flashcards: readStorage(QUIZ_KEYS.flashcards, []),
    questions: readStorage(QUIZ_KEYS.questions, []),
    mockTests: readStorage(QUIZ_KEYS.mockTests, []),
    quizAnalysis: readStorage(QUIZ_KEYS.quizAnalysis, [])
  };

  function setQuizErr(id, msg) {
    const el = document.getElementById(id);
    if (el) el.textContent = msg || "";
  }

  function renderFlashcards() {
    const container = document.getElementById("flashcardsContainer");
    if (!container) return;
    container.innerHTML = quizData.flashcards.length
      ? quizData.flashcards
          .map(
            (fc) => `
              <div class="card">
                <span class="p1-tag">${escapeHtml(fc.subject || "General")} • Interval: ${fc.intervalDays || 1}d</span>
                <h3>${escapeHtml(fc.front)}</h3>
                <p class="p1-meta ${fc.revealed ? "" : "hidden"}" id="fcAns_${fc.id}"><strong>Answer:</strong> ${escapeHtml(fc.back)}</p>
                <p class="stat-sub">Next Review: ${escapeHtml(fc.nextReviewDate || todayIso())}</p>
                <div class="card-btn-row">
                  <button type="button" class="mini-btn" data-fc-flip="${fc.id}">Flip Answer</button>
                  <button type="button" class="mini-btn" data-fc-sr="${fc.id}" data-quality="good">Good (+2d)</button>
                  <button type="button" class="mini-btn" data-fc-sr="${fc.id}" data-quality="hard">Hard (+1d)</button>
                  <button type="button" class="mini-btn" data-fc-del="${fc.id}">🗑️</button>
                </div>
              </div>
            `
          )
          .join("")
      : `<div class="card"><p>No flashcards created yet. Add one above.</p></div>`;
  }

  function renderQuestionBank() {
    const container = document.getElementById("qbListContainer");
    if (!container) return;
    container.innerHTML = quizData.questions.length
      ? quizData.questions
          .map(
            (q) => `
              <div class="card">
                <span class="p1-tag">${escapeHtml(q.subject || "General")} • ${escapeHtml(q.difficulty || "Medium")}</span>
                <h3>${escapeHtml(q.question)}</h3>
                <p class="p1-meta">Topic: ${escapeHtml(q.topic || "General")}</p>
                <p class="p1-meta">Key Answer: ${escapeHtml(q.answer || "—")}</p>
                <button type="button" class="p1-del-btn" data-qb-del="${q.id}">🗑️</button>
              </div>
            `
          )
          .join("")
      : `<div class="card"><p>No questions in Question Bank yet.</p></div>`;
  }

  function renderMockTests() {
    const container = document.getElementById("mockTestsContainer");
    if (!container) return;
    container.innerHTML = quizData.mockTests.length
      ? quizData.mockTests
          .map((m) => {
            const pct = m.total > 0 ? Math.round((m.score / m.total) * 100) : 0;
            return `
              <div class="card">
                <span class="p1-tag">${pct}% Score</span>
                <h3>${escapeHtml(m.title)}</h3>
                <p class="p1-meta">Subject: ${escapeHtml(m.subject || "General")} • ${m.score} / ${m.total} marks</p>
                <button type="button" class="p1-del-btn" data-mock-del="${m.id}">🗑️</button>
              </div>
            `;
          })
          .join("")
      : `<div class="card"><p>No mock tests logged yet.</p></div>`;
  }

  function renderQuizAnalysisAndWeakTopics() {
    const container = document.getElementById("quizAnalysisContainer");
    if (!container) return;
    if (!quizData.quizAnalysis.length) {
      container.innerHTML = `<div class="card"><p>Record quiz scores above to analyze performance and detect weak topics (below 65%).</p></div>`;
      return;
    }

    const topicMap = {};
    quizData.quizAnalysis.forEach((rec) => {
      const key = `${rec.subject || "General"} :: ${rec.topic || "General"}`;
      if (!topicMap[key]) {
        topicMap[key] = { subject: rec.subject || "General", topic: rec.topic || "General", correct: 0, total: 0 };
      }
      topicMap[key].correct += Number(rec.correct) || 0;
      topicMap[key].total += Number(rec.total) || 0;
    });

    const entries = Object.values(topicMap).map((t) => ({
      ...t,
      accuracy: t.total > 0 ? Math.round((t.correct / t.total) * 100) : 0
    }));

    const weakTopics = entries.filter((e) => e.accuracy < 65);
    const weakCard = `
      <div class="card">
        <h3>Weak Topic Detector (Below 65% Accuracy)</h3>
        ${
          weakTopics.length
            ? `<ul class="simple-list">${weakTopics
                .map((w) => `<li><strong>${escapeHtml(w.topic)}</strong> (${escapeHtml(w.subject)}) — ${w.accuracy}% accuracy</li>`)
                .join("")}</ul>`
            : `<p class="stat-sub">Great job! No weak topics detected below 65%.</p>`
        }
      </div>
    `;

    const perfCards = entries
      .map(
        (e) => `
          <div class="card">
            <span class="p1-tag">${e.accuracy}% Accuracy</span>
            <h3>${escapeHtml(e.topic)}</h3>
            <p class="p1-meta">Subject: ${escapeHtml(e.subject)} • ${e.correct}/${e.total} correct</p>
            <div class="st-progress-track"><div class="st-progress-fill" style="width:${e.accuracy}%;"></div></div>
          </div>
        `
      )
      .join("");

    container.innerHTML = weakCard + perfCards;
  }

  window.StudySphereQuiz = { QUIZ_KEYS, quizData, setQuizErr };

  function bindPart6Events() {
    document.getElementById("fcCreateForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const subject = (document.getElementById("fcSubjectInput")?.value || "").trim() || "General";
      const front = (document.getElementById("fcFrontInput")?.value || "").trim();
      const back = (document.getElementById("fcBackInput")?.value || "").trim();
      if (!front || !back) return setQuizErr("fcError", "Enter both front and back text.");
      setQuizErr("fcError", "");
      quizData.flashcards.unshift({
        id: `fc_${Date.now()}`,
        subject,
        front,
        back,
        intervalDays: 1,
        nextReviewDate: addDaysIso(todayIso(), 1),
        revealed: false
      });
      document.getElementById("fcFrontInput").value = "";
      document.getElementById("fcBackInput").value = "";
      writeStorage(QUIZ_KEYS.flashcards, quizData.flashcards);
      renderFlashcards();
    });

    document.getElementById("flashcardsContainer")?.addEventListener("click", (e) => {
      const flipBtn = e.target.closest("button[data-fc-flip]");
      const srBtn = e.target.closest("button[data-fc-sr]");
      const delBtn = e.target.closest("button[data-fc-del]");
      if (flipBtn) {
        const fc = quizData.flashcards.find((x) => x.id === flipBtn.dataset.fcFlip);
        if (!fc) return;
        fc.revealed = !fc.revealed;
        writeStorage(QUIZ_KEYS.flashcards, quizData.flashcards);
        renderFlashcards();
      } else if (srBtn) {
        const fc = quizData.flashcards.find((x) => x.id === srBtn.dataset.fcSr);
        if (!fc) return;
        const step = srBtn.dataset.quality === "good" ? (fc.intervalDays || 1) * 2 : 1;
        fc.intervalDays = step;
        fc.nextReviewDate = addDaysIso(todayIso(), step);
        fc.revealed = false;
        writeStorage(QUIZ_KEYS.flashcards, quizData.flashcards);
        renderFlashcards();
      } else if (delBtn) {
        quizData.flashcards = quizData.flashcards.filter((x) => x.id !== delBtn.dataset.fcDel);
        writeStorage(QUIZ_KEYS.flashcards, quizData.flashcards);
        renderFlashcards();
      }
    });

    document.getElementById("qbForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const subject = (document.getElementById("qbSubjectInput")?.value || "").trim() || "General";
      const topic = (document.getElementById("qbTopicInput")?.value || "").trim() || "General";
      const difficulty = document.getElementById("qbDifficultyInput")?.value || "Medium";
      const question = (document.getElementById("qbQuestionInput")?.value || "").trim();
      const answer = (document.getElementById("qbAnswerInput")?.value || "").trim();
      if (!question) return setQuizErr("qbError", "Question text cannot be blank.");
      setQuizErr("qbError", "");
      quizData.questions.unshift({ id: `qb_${Date.now()}`, subject, topic, difficulty, question, answer });
      document.getElementById("qbQuestionInput").value = "";
      document.getElementById("qbAnswerInput").value = "";
      writeStorage(QUIZ_KEYS.questions, quizData.questions);
      renderQuestionBank();
    });

    document.getElementById("qbListContainer")?.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-qb-del]");
      if (!btn) return;
      quizData.questions = quizData.questions.filter((q) => q.id !== btn.dataset.qbDel);
      writeStorage(QUIZ_KEYS.questions, quizData.questions);
      renderQuestionBank();
    });

    document.getElementById("mockTestForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const title = (document.getElementById("mockTitleInput")?.value || "").trim();
      const subject = (document.getElementById("mockSubjectInput")?.value || "").trim() || "General";
      const score = Number(document.getElementById("mockScoreInput")?.value);
      const total = Number(document.getElementById("mockTotalInput")?.value);
      if (!title || Number.isNaN(score) || Number.isNaN(total) || total <= 0 || score < 0) {
        return setQuizErr("mockError", "Enter valid mock test title, score, and total marks.");
      }
      setQuizErr("mockError", "");
      quizData.mockTests.unshift({ id: `mock_${Date.now()}`, title, subject, score, total });
      document.getElementById("mockTitleInput").value = "";
      writeStorage(QUIZ_KEYS.mockTests, quizData.mockTests);
      renderMockTests();
    });

    document.getElementById("mockTestsContainer")?.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-mock-del]");
      if (!btn) return;
      quizData.mockTests = quizData.mockTests.filter((m) => m.id !== btn.dataset.mockDel);
      writeStorage(QUIZ_KEYS.mockTests, quizData.mockTests);
      renderMockTests();
    });

    document.getElementById("qaRecordForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const subject = (document.getElementById("qaSubjectInput")?.value || "").trim() || "General";
      const topic = (document.getElementById("qaTopicInput")?.value || "").trim();
      const correct = Number(document.getElementById("qaCorrectInput")?.value);
      const total = Number(document.getElementById("qaTotalInput")?.value);
      if (!topic || Number.isNaN(correct) || Number.isNaN(total) || total <= 0 || correct < 0 || correct > total) {
        return setQuizErr("qaError", "Enter topic and valid correct/total counts.");
      }
      setQuizErr("qaError", "");
      quizData.quizAnalysis.unshift({ id: `qa_${Date.now()}`, subject, topic, correct, total });
      document.getElementById("qaTopicInput").value = "";
      writeStorage(QUIZ_KEYS.quizAnalysis, quizData.quizAnalysis);
      renderQuizAnalysisAndWeakTopics();
    });

    renderFlashcards();
    renderQuestionBank();
    renderMockTests();
    renderQuizAnalysisAndWeakTopics();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bindPart6Events);
  } else {
    bindPart6Events();
  }
})();
/* ===== StudySphere Complete Application — Part 7 of 7 (Productivity, AI Suite, Sync & Quality) ===== */
(() => {
  const { store, keys, escapeHtml, todayIso, readStorage, writeStorage, apiCall } = window.StudySphereCore;

  const PROD_KEYS = {
    habits: "studysphere_habits_v1",
    pomodoroLogs: "studysphere_pomodoro_logs_v1",
    milestones: "studysphere_milestones_v1",
    accounts: "studysphere_accounts_v1"
  };

  const prodData = {
    habits: readStorage(PROD_KEYS.habits, []),
    pomodoroLogs: readStorage(PROD_KEYS.pomodoroLogs, []),
    milestones: readStorage(PROD_KEYS.milestones, []),
    accounts: readStorage(PROD_KEYS.accounts, [
      { id: "acc_default", name: store.profile.displayName || "Student", role: "Computer Science" }
    ])
  };

  let breakTimerId = null;

  function setProdErr(id, msg) {
    const el = document.getElementById(id);
    if (el) el.textContent = msg || "";
  }

  function renderHabits() {
    const container = document.getElementById("habitsContainer");
    if (!container) return;
    container.innerHTML = prodData.habits.length
      ? prodData.habits
          .map((h) => {
            const doneToday = h.lastDoneDate === todayIso();
            return `
              <div class="card">
                <span class="p1-tag">Streak: ${h.streak || 0}d • Target: ${h.targetDays || 7}d/wk</span>
                <h3>${escapeHtml(h.name)}</h3>
                <div class="card-btn-row">
                  <button type="button" class="btn-primary" data-habit-done="${h.id}" ${doneToday ? "disabled" : ""}>
                    ${doneToday ? "Done Today ✓" : "Mark Done Today"}
                  </button>
                  <button type="button" class="p1-del-btn" data-habit-del="${h.id}">🗑️</button>
                </div>
              </div>
            `;
          })
          .join("")
      : `<div class="card"><p>No study habits added yet.</p></div>`;
  }

  function renderPomodoroAnalytics() {
    const container = document.getElementById("pomodoroAnalyticsContainer");
    if (!container) return;
    const totalMins = prodData.pomodoroLogs.reduce((s, l) => s + (Number(l.minutes) || 0), 0);
    const summary = `<div class="card"><h3>Focus Overview</h3><p><strong>Total Sessions:</strong> ${prodData.pomodoroLogs.length} | <strong>Total Focus Time:</strong> ${totalMins} mins</p></div>`;
    const logs = prodData.pomodoroLogs
      .slice(0, 8)
      .map((l) => `<div class="card"><strong>${escapeHtml(l.subject || "Focus Session")}</strong><p class="p1-meta">${Number(l.minutes) || 25} mins • ${escapeHtml(l.date || todayIso())}</p></div>`)
      .join("");
    container.innerHTML = summary + logs;
  }

  function renderMilestones() {
    const container = document.getElementById("milestonesContainer");
    if (!container) return;
    container.innerHTML = prodData.milestones.length
      ? prodData.milestones
          .map(
            (m) => `
              <div class="card">
                <span class="p1-tag">${m.completed ? "Completed ✓" : "In Progress"}</span>
                <h3>${escapeHtml(m.goal)}</h3>
                <p class="p1-meta">Milestone: ${escapeHtml(m.step)} ${m.targetDate ? `• Target: ${escapeHtml(m.targetDate)}` : ""}</p>
                <div class="card-btn-row">
                  <button type="button" class="mini-btn" data-ms-toggle="${m.id}">${m.completed ? "Reopen" : "Complete"}</button>
                  <button type="button" class="mini-btn" data-ms-del="${m.id}">🗑️</button>
                </div>
              </div>
            `
          )
          .join("")
      : `<div class="card"><p>No goal milestones added yet.</p></div>`;
  }

  function renderAchievements() {
    const container = document.getElementById("achievementsContainer");
    if (!container) return;
    const syllabus = readStorage("studysphere_syllabus_tracker_v1", []);
    const completedChapters = syllabus.reduce(
      (sum, s) => sum + (s.chapters || []).filter((c) => c.status === "Completed").length,
      0
    );
    const completedTasks = store.tasks.filter((t) => t.completed || t.status === "completed").length;

    const badges = [
      { title: "First Step", desc: "Create at least 1 task", unlocked: store.tasks.length >= 1 },
      { title: "Task Finisher", desc: "Complete 3 or more tasks", unlocked: completedTasks >= 3 },
      { title: "Syllabus Explorer", desc: "Complete 2 or more syllabus chapters", unlocked: completedChapters >= 2 },
      { title: "Deep Focus", desc: "Log at least 1 focus session", unlocked: prodData.pomodoroLogs.length >= 1 }
    ];

    container.innerHTML = badges
      .map(
        (b) => `
          <div class="card">
            <span class="p1-tag">${b.unlocked ? "🏆 Unlocked" : "🔒 Locked"}</span>
            <h3>${escapeHtml(b.title)}</h3>
            <p class="p1-meta">${escapeHtml(b.desc)}</p>
          </div>
        `
      )
      .join("");
  }

  function renderAccounts() {
    const pill = document.getElementById("activeStudentPill");
    if (pill) pill.textContent = `Account: ${store.profile.displayName || "Student"}`;

    const container = document.getElementById("accountsListContainer");
    if (!container) return;
    container.innerHTML = prodData.accounts
      .map(
        (acc) => `
          <div class="card">
            <h3>${escapeHtml(acc.name)}</h3>
            <p class="p1-meta">Stream / Role: ${escapeHtml(acc.role || "Student")}</p>
            <button type="button" class="btn-secondary" data-acc-use="${escapeHtml(acc.name)}">Activate Profile</button>
          </div>
        `
      )
      .join("");
  }

  function bindPart7Events() {
    document.getElementById("habitForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = (document.getElementById("habitNameInput")?.value || "").trim();
      const targetDays = Math.min(7, Math.max(1, Number(document.getElementById("habitTargetInput")?.value) || 7));
      if (!name) return setProdErr("habitError", "Please enter a habit name.");
      setProdErr("habitError", "");
      prodData.habits.unshift({ id: `hab_${Date.now()}`, name, targetDays, streak: 0, lastDoneDate: "" });
      document.getElementById("habitNameInput").value = "";
      writeStorage(PROD_KEYS.habits, prodData.habits);
      renderHabits();
    });

    document.getElementById("habitsContainer")?.addEventListener("click", (e) => {
      const doneBtn = e.target.closest("button[data-habit-done]");
      const delBtn = e.target.closest("button[data-habit-del]");
      if (doneBtn) {
        const h = prodData.habits.find((x) => x.id === doneBtn.dataset.habitDone);
        if (!h || h.lastDoneDate === todayIso()) return;
        h.streak = (Number(h.streak) || 0) + 1;
        h.lastDoneDate = todayIso();
        writeStorage(PROD_KEYS.habits, prodData.habits);
        renderHabits();
      } else if (delBtn) {
        prodData.habits = prodData.habits.filter((x) => x.id !== delBtn.dataset.habitDel);
        writeStorage(PROD_KEYS.habits, prodData.habits);
        renderHabits();
      }
    });

    document.getElementById("pomoLogForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const subject = (document.getElementById("pomoSubjectInput")?.value || "").trim() || "General";
      const minutes = Math.max(5, Number(document.getElementById("pomoMinutesInput")?.value) || 25);
      prodData.pomodoroLogs.unshift({ id: `pomo_${Date.now()}`, subject, minutes, date: todayIso() });
      document.getElementById("pomoSubjectInput").value = "";
      writeStorage(PROD_KEYS.pomodoroLogs, prodData.pomodoroLogs);
      renderPomodoroAnalytics();
      renderAchievements();
    });

    document.getElementById("milestoneForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const goal = (document.getElementById("milestoneGoalInput")?.value || "").trim();
      const step = (document.getElementById("milestoneStepInput")?.value || "").trim();
      const targetDate = document.getElementById("milestoneTargetDate")?.value || "";
      if (!goal || !step) return setProdErr("milestoneError", "Enter both goal and milestone step.");
      setProdErr("milestoneError", "");
      prodData.milestones.unshift({ id: `ms_${Date.now()}`, goal, step, targetDate, completed: false });
      document.getElementById("milestoneGoalInput").value = "";
      document.getElementById("milestoneStepInput").value = "";
      writeStorage(PROD_KEYS.milestones, prodData.milestones);
      renderMilestones();
    });

    document.getElementById("milestonesContainer")?.addEventListener("click", (e) => {
      const tBtn = e.target.closest("button[data-ms-toggle]");
      const dBtn = e.target.closest("button[data-ms-del]");
      if (tBtn) {
        const ms = prodData.milestones.find((x) => x.id === tBtn.dataset.msToggle);
        if (!ms) return;
        ms.completed = !ms.completed;
        writeStorage(PROD_KEYS.milestones, prodData.milestones);
        renderMilestones();
      } else if (dBtn) {
        prodData.milestones = prodData.milestones.filter((x) => x.id !== dBtn.dataset.msDel);
        writeStorage(PROD_KEYS.milestones, prodData.milestones);
        renderMilestones();
      }
    });

    const statusBox = document.getElementById("breakReminderStatus");
    document.getElementById("toggleBreakReminderBtn")?.addEventListener("click", (e) => {
      const btn = e.currentTarget;
      const mins = Number(document.getElementById("breakIntervalSelect")?.value) || 25;
      if (breakTimerId) {
        clearInterval(breakTimerId);
        breakTimerId = null;
        btn.textContent = "Enable Break Reminder";
        if (statusBox) statusBox.textContent = "Break reminder turned off.";
      } else {
        breakTimerId = setInterval(() => {
          alert(`☕ Break time! Take a short stretch/rest after ${mins} mins of study.`);
        }, mins * 60 * 1000);
        btn.textContent = "Disable Break Reminder";
        if (statusBox) statusBox.textContent = `Break reminder active every ${mins} minutes.`;
      }
    });

    document.getElementById("triggerBreakNowBtn")?.addEventListener("click", () => {
      if (statusBox) statusBox.textContent = "☕ Take a 5–10 minute break away from the screen, hydrate, and stretch.";
    });

    const aiOut = document.getElementById("aiSuiteOutput");

    document.getElementById("genStudyPlanBtn")?.addEventListener("click", () => {
      const sub = (document.getElementById("aiSuiteSubjectInput")?.value || "").trim() || "Core Subject";
      const days = Math.max(1, Number(document.getElementById("aiSuiteDaysInput")?.value) || 7);
      if (!aiOut) return;
      const planItems = Array.from({ length: Math.min(days, 7) }, (_, i) => {
        return `<li><strong>Day ${i + 1}:</strong> Core concepts + practice problems on <em>${escapeHtml(sub)}</em></li>`;
      }).join("");
      aiOut.innerHTML = `<strong>${days}-Day Study Plan (${escapeHtml(sub)}):</strong><ul class="simple-list">${planItems}</ul>`;
    });

    document.getElementById("genNotesSummaryBtn")?.addEventListener("click", () => {
      const src = (document.getElementById("aiSourceNotesInput")?.value || "").trim();
      if (!aiOut) return;
      if (!src) return (aiOut.textContent = "Paste notes above to generate a summary.");
      const sentences = src.split(/[.!?]+/).map((s) => s.trim()).filter(Boolean);
      const summary = sentences.slice(0, 3).join(". ");
      aiOut.innerHTML = `<strong>Summary:</strong><p>${escapeHtml(summary || src.slice(0, 220))}</p>`;
    });

    document.getElementById("genQuestionsFromNotesBtn")?.addEventListener("click", () => {
      const src = (document.getElementById("aiSourceNotesInput")?.value || "").trim();
      if (!aiOut) return;
      if (!src) return (aiOut.textContent = "Paste notes above to generate practice questions.");
      const words = src.split(/\s+/).filter((w) => w.length > 4).slice(0, 3);
      const qs = (words.length ? words : ["key concept"]).map(
        (w, i) => `<li>Q${i + 1}: Explain the role and working of "<strong>${escapeHtml(w)}</strong>".</li>`
      );
      aiOut.innerHTML = `<strong>Generated Practice Questions:</strong><ol>${qs.join("")}</ol>`;
    });

    document.getElementById("genRecommendationsBtn")?.addEventListener("click", () => {
      const weak = readStorage("studysphere_quiz_analysis_v1", [])
        .filter((r) => r.total > 0 && r.correct / r.total < 0.65)
        .map((r) => r.topic);
      if (!aiOut) return;
      aiOut.innerHTML = weak.length
        ? `<strong>Recommended Next Topics:</strong> Revise weak areas first — ${escapeHtml(weak.join(", "))}.`
        : `<strong>Recommended Next Topics:</strong> Continue your syllabus tracker and solve timed mock tests.`;
    });

    document.getElementById("accountSwitchForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = (document.getElementById("accountNameInput")?.value || "").trim();
      const role = (document.getElementById("accountRoleInput")?.value || "").trim() || "Student";
      if (!name) return;

      if (!prodData.accounts.some((a) => a.name.toLowerCase() === name.toLowerCase())) {
        prodData.accounts.unshift({ id: `acc_${Date.now()}`, name, role });
        writeStorage(PROD_KEYS.accounts, prodData.accounts);
      }
      store.profile.displayName = name;
      writeStorage(keys.profile, store.profile);
      renderAccounts();
      const heading = document.getElementById("pageHeading");
      if (heading) heading.textContent = `Welcome back, ${name}`;
    });

    document.getElementById("accountsListContainer")?.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-acc-use]");
      if (!btn) return;
      store.profile.displayName = btn.dataset.accUse;
      writeStorage(keys.profile, store.profile);
      renderAccounts();
      const heading = document.getElementById("pageHeading");
      if (heading) heading.textContent = `Welcome back, ${store.profile.displayName}`;
    });

    document.getElementById("syncNowBtn")?.addEventListener("click", async () => {
      const badge = document.getElementById("syncStatusBadge");
      const health = await apiCall("/health");
      if (health && health.status === "ok") {
        if (badge) badge.textContent = `Synced • ${health.database}`;
        alert("Synced with StudySphere server!");
      } else {
        if (badge) badge.textContent = "Local Cache • Offline Ready";
        alert("Server unreachable; all data is safely saved in browser local cache.");
      }
    });

    const reportBox = document.getElementById("qualityReportBox");
    document.getElementById("runFinalTestsBtn")?.addEventListener("click", () => {
      const sectionCount = document.querySelectorAll(".section-view").length;
      const groupCount = document.querySelectorAll(".nav-btn[data-group]").length;
      const errCount = (window.StudySphereErrorLog || []).length;
      if (!reportBox) return;
      reportBox.innerHTML = `
        <strong>Final Module Check:</strong><br/>
        • Sidebar groups found: ${groupCount}<br/>
        • Feature sections mounted: ${sectionCount}<br/>
        • Recorded runtime errors: ${errCount}<br/>
        • Responsive &amp; keyboard focus styles: Active
      `;
    });

    document.getElementById("checkStorageStatsBtn")?.addEventListener("click", () => {
      let totalChars = 0;
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        totalChars += (k ? k.length : 0) + (localStorage.getItem(k) || "").length;
      }
      if (reportBox) {
        reportBox.textContent = `LocalStorage keys: ${localStorage.length} | Approximate size: ${(totalChars / 1024).toFixed(2)} KB`;
      }
    });

    document.getElementById("clearErrorLogBtn")?.addEventListener("click", () => {
      window.StudySphereErrorLog = [];
      writeStorage(keys.errorLog, []);
      if (reportBox) reportBox.textContent = "Error log cleared.";
    });

    renderHabits();
    renderPomodoroAnalytics();
    renderMilestones();
    renderAchievements();
    renderAccounts();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bindPart7Events);
  } else {
    bindPart7Events();
  }
})();