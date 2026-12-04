"use strict";

/* =====================================
   STUDYSPHERE - FULL APPLICATION LOGIC
===================================== */

const STORAGE_KEY = "studysphere_tasks_v2";
const EXAM_STORAGE_KEY = "studysphere_exam_v1";
const NOTES_STORAGE_KEY = "studysphere_notes_v1";
const REMINDERS_STORAGE_KEY = "studysphere_reminders_v1";
const ASSIGNMENTS_STORAGE_KEY = "studysphere_assignments_v1";
const FLASHCARDS_STORAGE_KEY = "studysphere_flashcards_v1";
const GOAL_STORAGE_KEY = "studysphere_daily_goal_mins";
const WEEKLY_GOAL_KEY = "studysphere_weekly_goal_mins";
const STREAK_STORAGE_KEY = "studysphere_streak_v1";
const HISTORY_STORAGE_KEY = "studysphere_completed_history_v1";
const USERS_AUTH_KEY = "studysphere_registered_users_v1";
const USER_KEY = "studysphere_user";
const THEME_KEY = "studysphere_theme";
const STUDY_TIME_KEY = "studysphere_study_seconds";

const DAY_LIST = [
  { name: "Mon", label: "Monday" },
  { name: "Tue", label: "Tuesday" },
  { name: "Wed", label: "Wednesday" },
  { name: "Thu", label: "Thursday" },
  { name: "Fri", label: "Friday" },
  { name: "Sat", label: "Saturday" },
  { name: "Sun", label: "Sunday" }
];

const QUIZ_BANK = [
  {
    subject: "Theory of Computation",
    question: "Which automaton recognizes regular languages?",
    options: ["Deterministic Finite Automaton (DFA)", "Pushdown Automaton (PDA)", "Turing Machine (TM)"],
    answerIndex: 0
  },
  {
    subject: "Operating Systems",
    question: "Which condition is NOT one of Coffman's four deadlock conditions?",
    options: ["Mutual Exclusion", "Preemption Allowed", "Hold and Wait", "Circular Wait"],
    answerIndex: 1
  },
  {
    subject: "Java Programming",
    question: "Which Swing layout manager arranges components in a 2D grid?",
    options: ["FlowLayout", "BorderLayout", "GridLayout"],
    answerIndex: 2
  }
];

function getTodayKey() {
  const dayIndex = new Date().getDay();
  return DAY_LIST[(dayIndex + 6) % 7].name;
}

function toIsoDateString(dateObj) {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, "0");
  const d = String(dateObj.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getDefaultTasks() {
  const today = getTodayKey();
  return [
    {
      id: 1,
      title: "DFA & NFA Conversion Practice",
      subject: "Theory of Computation",
      time: "09:00",
      duration: 60,
      day: today,
      priority: "High",
      dueDate: "",
      completed: true
    },
    {
      id: 2,
      title: "Process Scheduling Algorithms",
      subject: "Operating Systems",
      time: "11:00",
      duration: 45,
      day: today,
      priority: "Medium",
      dueDate: "",
      completed: true
    },
    {
      id: 3,
      title: "Java Swing Layout Components",
      subject: "Java Programming",
      time: "14:30",
      duration: 60,
      day: today,
      priority: "High",
      dueDate: "",
      completed: false
    },
    {
      id: 4,
      title: "Responsive Flexbox & Grid Review",
      subject: "Web Development",
      time: "17:00",
      duration: 45,
      day: today,
      priority: "Low",
      dueDate: "",
      completed: false
    }
  ];
}

function loadArrayStorage(key, fallback = []) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch (err) {
    console.error(`Failed to load ${key}:`, err);
    return fallback;
  }
}

function loadTasks() {
  const tasks = loadArrayStorage(STORAGE_KEY, null);
  return tasks || getDefaultTasks();
}

function loadExam() {
  try {
    const raw = localStorage.getItem(EXAM_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && parsed.name && parsed.date ? parsed : null;
  } catch (err) {
    console.error("Failed to load exam:", err);
    return null;
  }
}

function loadStreakData() {
  try {
    const raw = localStorage.getItem(STREAK_STORAGE_KEY);
    if (!raw) return { count: 0, lastActiveDate: null };
    const parsed = JSON.parse(raw);
    return {
      count: Number(parsed.count) || 0,
      lastActiveDate: parsed.lastActiveDate || null
    };
  } catch (err) {
    return { count: 0, lastActiveDate: null };
  }
}

const el = (id) => document.getElementById(id);
const nowDate = new Date();

const state = {
  tasks: loadTasks(),
  completedHistory: loadArrayStorage(HISTORY_STORAGE_KEY, []),
  notes: loadArrayStorage(NOTES_STORAGE_KEY, []),
  reminders: loadArrayStorage(REMINDERS_STORAGE_KEY, []),
  assignments: loadArrayStorage(ASSIGNMENTS_STORAGE_KEY, []),
  flashcards: loadArrayStorage(FLASHCARDS_STORAGE_KEY, []),
  dailyGoalMins: Number(localStorage.getItem(GOAL_STORAGE_KEY)) || 120,
  weeklyGoalMins: Number(localStorage.getItem(WEEKLY_GOAL_KEY)) || 600,
  streak: loadStreakData(),
  selectedDay: getTodayKey(),
  filter: "all",
  searchQuery: "",
  subjectFilter: "all",
  notesSearchQuery: "",
  editingNoteId: null,
  exam: loadExam(),
  calYear: nowDate.getFullYear(),
  calMonth: nowDate.getMonth(),
  calSelectedDate: toIsoDateString(nowDate),
  quizIndex: 0,
  quizScore: 0,
  quizAnswered: false,
  editingId: null,
  timerInterval: null,
  timerSeconds: 25 * 60,
  timerRunning: false,
  studySeconds: Number(localStorage.getItem(STUDY_TIME_KEY)) || 0
};
/* =====================================
   STORAGE, STREAK & HISTORY HELPERS
===================================== */

function persistTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state.tasks));
}

function persistHistory() {
  localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(state.completedHistory));
}

function persistStreak() {
  localStorage.setItem(STREAK_STORAGE_KEY, JSON.stringify(state.streak));
}

function recordStudyStreakActivity() {
  const todayIso = toIsoDateString(new Date());
  if (state.streak.lastActiveDate === todayIso) return;

  const yObj = new Date();
  yObj.setDate(yObj.getDate() - 1);
  const yesterdayIso = toIsoDateString(yObj);

  if (state.streak.lastActiveDate === yesterdayIso) {
    state.streak.count = (Number(state.streak.count) || 0) + 1;
  } else {
    state.streak.count = 1;
  }
  state.streak.lastActiveDate = todayIso;
  persistStreak();
}

function logCompletedTaskHistory(task) {
  const entry = {
    id: `${task.id}-${Date.now()}`,
    title: task.title,
    subject: task.subject,
    duration: Number(task.duration) || 0,
    completedAt: new Date().toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit"
    })
  };
  state.completedHistory.unshift(entry);
  state.completedHistory = state.completedHistory.slice(0, 20);
  persistHistory();
}

function persistNotes() {
  localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(state.notes));
}

function persistReminders() {
  localStorage.setItem(REMINDERS_STORAGE_KEY, JSON.stringify(state.reminders));
}

function persistAssignments() {
  localStorage.setItem(ASSIGNMENTS_STORAGE_KEY, JSON.stringify(state.assignments));
}

function persistFlashcards() {
  localStorage.setItem(FLASHCARDS_STORAGE_KEY, JSON.stringify(state.flashcards));
}

function saveExam() {
  if (!state.exam) localStorage.removeItem(EXAM_STORAGE_KEY);
  else localStorage.setItem(EXAM_STORAGE_KEY, JSON.stringify(state.exam));
}

function persistStudyTime() {
  localStorage.setItem(STUDY_TIME_KEY, String(state.studySeconds));
}

function formatHoursMinutes(totalSeconds) {
  const totalMins = Math.floor(Math.max(0, totalSeconds) / 60);
  const hours = Math.floor(totalMins / 60);
  const minutes = totalMins % 60;
  return `${hours}h ${minutes}m`;
}

function formatClock(totalSeconds) {
  const safe = Math.max(0, totalSeconds);
  const mins = String(Math.floor(safe / 60)).padStart(2, "0");
  const secs = String(safe % 60).padStart(2, "0");
  return `${mins}:${secs}`;
}

function formatUserNameFromEmail(email) {
  const localPart = email.split("@")[0] || "Student";
  return (
    localPart
      .replace(/[._-]+/g, " ")
      .replace(/\b\w/g, (ch) => ch.toUpperCase())
      .trim() || "Student"
  );
}

/* =====================================
   AUTH, NAVIGATION & TASK CRUD
===================================== */

function switchAuthTab(mode) {
  const isLogin = mode === "login";
  el("tab-login-btn").classList.toggle("active", isLogin);
  el("tab-signup-btn").classList.toggle("active", !isLogin);
  el("login-form").classList.toggle("hidden", !isLogin);
  el("signup-form").classList.toggle("hidden", isLogin);
  el("login-message").textContent = "";
}

function updateGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) el("greeting-sub").textContent = "Good Morning,";
  else if (hour < 17) el("greeting-sub").textContent = "Good Afternoon,";
  else el("greeting-sub").textContent = "Good Evening,";
}

function syncProfileInputs() {
  const savedName = localStorage.getItem(USER_KEY) || el("user-name").textContent || "Student";
  el("user-name").textContent = savedName;
  if (el("profile-name-input")) el("profile-name-input").value = savedName;
  if (el("profile-goal-input")) el("profile-goal-input").value = state.dailyGoalMins;
  if (el("profile-weekly-goal-input")) el("profile-weekly-goal-input").value = state.weeklyGoalMins;
}

function enterWorkspace(displayName) {
  localStorage.setItem(USER_KEY, displayName);
  el("user-name").textContent = displayName;
  syncProfileInputs();
  updateGreeting();
  el("screen-login").classList.remove("active");
  el("main-app").classList.remove("hidden");
  showScreen("screen-home");
}

function logoutWorkspace() {
  el("main-app").classList.add("hidden");
  el("screen-login").classList.add("active");
  el("login-form").reset();
  el("signup-form").reset();
  el("login-message").textContent = "";
  switchAuthTab("login");
}

function showScreen(screenId) {
  document.querySelectorAll("#main-app .screen").forEach((section) => {
    section.classList.toggle("active", section.id === screenId);
  });

  document.querySelectorAll(".nav-item").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.target === screenId);
  });

  renderAll();
}

function toggleTaskStatus(taskId) {
  let newlyCompletedTask = null;

  state.tasks = state.tasks.map((task) => {
    if (task.id !== taskId) return task;
    const nextDone = !task.completed;
    if (nextDone) newlyCompletedTask = { ...task, completed: true };
    return { ...task, completed: nextDone };
  });

  if (newlyCompletedTask) {
    logCompletedTaskHistory(newlyCompletedTask);
    recordStudyStreakActivity();
  }

  persistTasks();
  renderAll();
}

function removeTask(taskId) {
  if (!confirm("Are you sure you want to delete this task?")) return;
  state.tasks = state.tasks.filter((task) => task.id !== taskId);
  persistTasks();
  renderAll();
}

function openTaskModal(taskId = null) {
  const modal = el("task-modal");
  const form = el("add-task-form");
  form.reset();

  if (taskId !== null) {
    const existing = state.tasks.find((t) => t.id === taskId);
    if (!existing) return;

    state.editingId = taskId;
    el("modal-title").textContent = "Edit Study Task";
    el("task-title").value = existing.title;
    el("task-subject").value = existing.subject;
    el("task-time").value = existing.time;
    el("task-duration").value = existing.duration;
    el("task-day").value = existing.day;
    el("task-priority").value = existing.priority || "Medium";
    el("task-due-date").value = existing.dueDate || "";
  } else {
    state.editingId = null;
    el("modal-title").textContent = "New Study Task";
    el("task-time").value = "10:00";
    el("task-duration").value = 45;
    el("task-day").value = state.selectedDay;
    el("task-priority").value = "Medium";
    el("task-due-date").value = state.calSelectedDate || "";
  }

  modal.classList.remove("hidden");
}

function closeTaskModal() {
  el("task-modal").classList.add("hidden");
  el("add-task-form").reset();
  state.editingId = null;
  el("modal-title").textContent = "New Study Task";
}

function handleTaskSubmit(event) {
  event.preventDefault();

  const title = el("task-title").value.trim();
  const subject = el("task-subject").value;
  const time = el("task-time").value;
  const duration = Number(el("task-duration").value);
  const day = el("task-day").value;
  const priority = el("task-priority").value;
  const dueDate = el("task-due-date").value;

  if (!title || !time || Number.isNaN(duration) || duration < 15 || duration > 240) {
    alert("Please enter a valid task title, time, and duration (15-240 mins).");
    return;
  }

  if (state.editingId !== null) {
    state.tasks = state.tasks.map((task) =>
      task.id === state.editingId
        ? { ...task, title, subject, time, duration, day, priority, dueDate }
        : task
    );
  } else {
    state.tasks.push({
      id: Date.now(),
      title,
      subject,
      time,
      duration,
      day,
      priority,
      dueDate,
      completed: false
    });
  }

  persistTasks();
  state.selectedDay = day;
  closeTaskModal();
  renderAll();
}
/* =====================================
   UI RENDERERS (HOME, PLANNER, ANALYTICS)
===================================== */

function buildTaskCard(task) {
  const card = document.createElement("div");
  card.className = `task-item ${task.completed ? "done" : ""}`;

  const details = document.createElement("div");
  details.className = "task-details";

  const titleEl = document.createElement("div");
  titleEl.className = "task-title";
  titleEl.textContent = task.title;

  const metaEl = document.createElement("div");
  metaEl.className = "task-meta";
  metaEl.textContent = `${task.subject} • ${task.time} • ${task.duration} mins`;

  const badge = document.createElement("span");
  const normalizedPriority = (task.priority || "Medium").toLowerCase();
  badge.className = `priority-badge priority-${normalizedPriority}`;
  badge.textContent = `${task.priority || "Medium"} Priority`;

  details.append(titleEl, metaEl, badge);

  if (task.dueDate) {
    const dueEl = document.createElement("div");
    dueEl.className = "task-meta";
    dueEl.textContent = `Due: ${task.dueDate}`;
    details.appendChild(dueEl);
  }

  const actions = document.createElement("div");
  actions.className = "task-actions";

  const editBtn = document.createElement("button");
  editBtn.type = "button";
  editBtn.className = "action-btn edit-btn";
  editBtn.textContent = "Edit";
  editBtn.addEventListener("click", () => openTaskModal(task.id));

  const deleteBtn = document.createElement("button");
  deleteBtn.type = "button";
  deleteBtn.className = "action-btn delete-btn";
  deleteBtn.textContent = "Delete";
  deleteBtn.addEventListener("click", () => removeTask(task.id));

  const checkBtn = document.createElement("button");
  checkBtn.type = "button";
  checkBtn.className = `check-btn ${task.completed ? "checked" : ""}`;
  checkBtn.textContent = task.completed ? "✓" : "○";
  checkBtn.setAttribute("aria-label", "Toggle task completion");
  checkBtn.addEventListener("click", () => toggleTaskStatus(task.id));

  actions.append(editBtn, deleteBtn, checkBtn);
  card.append(details, actions);
  return card;
}

function renderWeekStrip() {
  const strip = el("week-strip");
  if (!strip) return;
  strip.replaceChildren();

  DAY_LIST.forEach((dayItem) => {
    const pill = document.createElement("button");
    pill.type = "button";
    pill.className = `day-pill ${dayItem.name === state.selectedDay ? "active" : ""}`;

    const dayLabel = document.createElement("span");
    dayLabel.className = "day-name";
    dayLabel.textContent = dayItem.name;

    const countLabel = document.createElement("span");
    countLabel.className = "day-num";
    countLabel.textContent = state.tasks.filter((t) => t.day === dayItem.name).length;

    pill.append(dayLabel, countLabel);
    pill.addEventListener("click", () => {
      state.selectedDay = dayItem.name;
      renderWeekStrip();
      renderSchedule();
    });

    strip.appendChild(pill);
  });
}

function getCompletedStudyMinutes() {
  const loggedTimerMins = Math.floor(state.studySeconds / 60);
  const completedTaskMins = state.tasks
    .filter((t) => t.completed)
    .reduce((sum, t) => sum + (Number(t.duration) || 0), 0);
  return loggedTimerMins + completedTaskMins;
}

function renderDailyRing(todayTasks) {
  const ring = el("daily-ring-visual");
  const pctEl = el("daily-ring-pct");
  const captionEl = el("daily-ring-caption");
  const plannedEl = el("metric-planned-today");
  const streakEl = el("metric-streak-days");
  const weeklyGoalEl = el("metric-weekly-goal");
  const weeklyCaptionEl = el("weekly-goal-caption");
  if (!ring || !pctEl) return;

  const activeMins = getCompletedStudyMinutes();
  const goalMins = Math.max(15, Number(state.dailyGoalMins) || 120);
  const weeklyGoal = Math.max(60, Number(state.weeklyGoalMins) || 600);
  const pct = Math.min(100, Math.round((activeMins / goalMins) * 100));
  const weeklyPct = Math.min(100, Math.round((activeMins / weeklyGoal) * 100));
  const plannedMins = todayTasks.reduce((sum, t) => sum + (Number(t.duration) || 0), 0);

  ring.style.setProperty("--pct", `${pct}%`);
  pctEl.textContent = `${pct}%`;
  captionEl.textContent = `${activeMins}m active of ${goalMins}m daily goal`;
  plannedEl.textContent = `${plannedMins}m`;
  streakEl.textContent = `${Number(state.streak.count) || 0}d`;
  if (weeklyGoalEl) weeklyGoalEl.textContent = `${weeklyPct}%`;
  if (weeklyCaptionEl) weeklyCaptionEl.textContent = `${activeMins}m / ${weeklyGoal}m weekly study goal`;
}

function renderHome() {
  const list = el("home-task-list");
  if (!list) return;
  list.replaceChildren();

  const todayTasks = state.tasks.filter((t) => t.day === getTodayKey());
  if (todayTasks.length === 0) {
    const emptyMsg = document.createElement("p");
    emptyMsg.textContent = "No tasks planned for today. Tap + to add one!";
    list.appendChild(emptyMsg);
  } else {
    todayTasks.forEach((task) => list.appendChild(buildTaskCard(task)));
  }

  const completedCount = state.tasks.filter((t) => t.completed).length;
  const pendingCount = state.tasks.length - completedCount;

  el("stat-time").textContent = formatHoursMinutes(getCompletedStudyMinutes() * 60);
  el("stat-completed").textContent = completedCount;
  el("stat-pending").textContent = pendingCount;
  renderDailyRing(todayTasks);

  el("study-tip").textContent = pendingCount
    ? `You have ${pendingCount} pending task${pendingCount > 1 ? "s" : ""} • Streak: ${state.streak.count || 0}d.`
    : "Great work! All your study tasks are complete.";
}

function renderExamCountdown() {
  const nameEl = el("exam-display-name");
  const dateEl = el("exam-display-date");
  const badgeEl = el("exam-days-badge");
  const nameInput = el("exam-name-input");
  const dateInput = el("exam-date-input");

  if (!nameEl || !dateEl || !badgeEl) return;

  if (!state.exam || !state.exam.name || !state.exam.date) {
    nameEl.textContent = "No exam set yet";
    dateEl.textContent = "Set an exam name and target date to track days left.";
    badgeEl.textContent = "--";
    if (nameInput) nameInput.value = "";
    if (dateInput) dateInput.value = "";
    return;
  }

  nameEl.textContent = state.exam.name;
  if (nameInput) nameInput.value = state.exam.name;
  if (dateInput) dateInput.value = state.exam.date;

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const [year, month, day] = state.exam.date.split("-").map(Number);
  const target = new Date(year, month - 1, day);
  target.setHours(0, 0, 0, 0);

  const diffDays = Math.round((target - today) / (1000 * 60 * 60 * 24));
  const formattedDate = target.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });

  dateEl.textContent = `Target Date: ${formattedDate}`;
  if (diffDays > 1) badgeEl.textContent = `${diffDays} Days Left`;
  else if (diffDays === 1) badgeEl.textContent = "1 Day Left";
  else if (diffDays === 0) badgeEl.textContent = "Exam Today!";
  else badgeEl.textContent = `${Math.abs(diffDays)}d Past`;
}

function renderSchedule() {
  const list = el("schedule-timeline");
  if (!list) return;
  list.replaceChildren();

  const q = state.searchQuery.trim().toLowerCase();
  const visibleTasks = state.tasks
    .filter((task) => {
      if (task.day !== state.selectedDay) return false;
      if (state.filter === "pending" && task.completed) return false;
      if (state.filter === "done" && !task.completed) return false;
      if (state.subjectFilter !== "all" && task.subject !== state.subjectFilter) return false;
      if (q) {
        const titleMatch = (task.title || "").toLowerCase().includes(q);
        const subjectMatch = (task.subject || "").toLowerCase().includes(q);
        if (!titleMatch && !subjectMatch) return false;
      }
      return true;
    })
    .sort((a, b) => a.time.localeCompare(b.time));

  if (visibleTasks.length === 0) {
    const emptyMsg = document.createElement("p");
    emptyMsg.textContent =
      q || state.subjectFilter !== "all"
        ? `No matching tasks for ${state.selectedDay}.`
        : `No tasks scheduled for ${state.selectedDay}.`;
    list.appendChild(emptyMsg);
    return;
  }

  visibleTasks.forEach((task) => list.appendChild(buildTaskCard(task)));
}

function renderMonthlyCalendar() {
  const grid = el("calendar-grid");
  const monthLabel = el("calendar-month-label");
  const infoEl = el("calendar-selected-info");
  if (!grid || !monthLabel) return;
  grid.replaceChildren();

  const viewDate = new Date(state.calYear, state.calMonth, 1);
  monthLabel.textContent = viewDate.toLocaleDateString("en-IN", { month: "long", year: "numeric" });

  const firstWeekdayMon = (viewDate.getDay() + 6) % 7;
  const daysInMonth = new Date(state.calYear, state.calMonth + 1, 0).getDate();
  const prevMonthDays = new Date(state.calYear, state.calMonth, 0).getDate();
  const todayIso = toIsoDateString(new Date());

  const tasksOnDate = (isoStr, dayShort) =>
    state.tasks.filter((t) => (t.dueDate ? t.dueDate === isoStr : t.day === dayShort));

  for (let i = firstWeekdayMon - 1; i >= 0; i -= 1) {
    const dayNum = prevMonthDays - i;
    const dObj = new Date(state.calYear, state.calMonth - 1, dayNum);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "cal-day-btn muted";
    btn.textContent = String(dayNum);
    btn.addEventListener("click", () => {
      state.calYear = dObj.getFullYear();
      state.calMonth = dObj.getMonth();
      state.calSelectedDate = toIsoDateString(dObj);
      renderMonthlyCalendar();
    });
    grid.appendChild(btn);
  }

  for (let dayNum = 1; dayNum <= daysInMonth; dayNum += 1) {
    const dObj = new Date(state.calYear, state.calMonth, dayNum);
    const isoStr = toIsoDateString(dObj);
    const dayShort = DAY_LIST[(dObj.getDay() + 6) % 7].name;
    const matching = tasksOnDate(isoStr, dayShort);

    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "cal-day-btn";
    if (isoStr === todayIso) btn.classList.add("today");
    if (isoStr === state.calSelectedDate) btn.classList.add("selected");

    const numSpan = document.createElement("span");
    numSpan.textContent = String(dayNum);
    btn.appendChild(numSpan);

    if (matching.length > 0) {
      const dot = document.createElement("span");
      dot.className = "cal-dot";
      btn.appendChild(dot);
    }

    btn.addEventListener("click", () => {
      state.calSelectedDate = isoStr;
      state.selectedDay = dayShort;
      renderWeekStrip();
      renderSchedule();
      renderMonthlyCalendar();
    });

    grid.appendChild(btn);
  }

  const trailing = (7 - (grid.children.length % 7)) % 7;
  for (let i = 1; i <= trailing; i += 1) {
    const dObj = new Date(state.calYear, state.calMonth + 1, i);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "cal-day-btn muted";
    btn.textContent = String(i);
    btn.addEventListener("click", () => {
      state.calYear = dObj.getFullYear();
      state.calMonth = dObj.getMonth();
      state.calSelectedDate = toIsoDateString(dObj);
      renderMonthlyCalendar();
    });
    grid.appendChild(btn);
  }

  if (infoEl) {
    const [sy, sm, sd] = state.calSelectedDate.split("-").map(Number);
    const selObj = new Date(sy, sm - 1, sd);
    const selShort = DAY_LIST[(selObj.getDay() + 6) % 7].name;
    const selTasks = tasksOnDate(state.calSelectedDate, selShort);
    const formattedSel = selObj.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

    infoEl.textContent =
      selTasks.length === 0
        ? `${formattedSel} (${selShort}): No tasks scheduled or due.`
        : `${formattedSel} (${selShort}): ${selTasks.length} task(s) — ${selTasks.map((t) => t.title).join(", ")}`;
  }
}
/* =====================================
   PROGRESS, HISTORY, BADGES & QUIZ
===================================== */

function renderCompletedHistory() {
  const list = el("completed-history-list");
  const badge = el("history-count-badge");
  if (!list) return;
  list.replaceChildren();

  const historyItems =
    state.completedHistory.length > 0
      ? state.completedHistory
      : state.tasks
          .filter((t) => t.completed)
          .map((t) => ({
            id: `seed-${t.id}`,
            title: t.title,
            subject: t.subject,
            duration: t.duration,
            completedAt: `Scheduled ${t.day}`
          }));

  if (badge) badge.textContent = `${historyItems.length} Done`;

  if (historyItems.length === 0) {
    const empty = document.createElement("p");
    empty.className = "task-meta";
    empty.textContent = "No completed tasks recorded yet.";
    list.appendChild(empty);
    return;
  }

  historyItems.forEach((item) => {
    const row = document.createElement("div");
    row.className = "history-item";

    const left = document.createElement("div");
    const title = document.createElement("strong");
    title.textContent = item.title;
    const meta = document.createElement("p");
    meta.className = "task-meta";
    meta.textContent = `${item.subject} • ${item.duration}m • ${item.completedAt}`;
    left.append(title, meta);

    const tag = document.createElement("span");
    tag.className = "mini-badge";
    tag.textContent = "Completed";

    row.append(left, tag);
    list.appendChild(row);
  });
}

function renderAchievements() {
  const grid = el("achievements-grid");
  const badgeCountEl = el("badges-unlocked-count");
  if (!grid) return;
  grid.replaceChildren();

  const doneCount = state.tasks.filter((t) => t.completed).length;
  const studyMins = getCompletedStudyMinutes();

  const badges = [
    { icon: "🚀", title: "First Step", desc: "Complete 1+ task", unlocked: doneCount >= 1 },
    { icon: "🔥", title: "Routine Star", desc: "Complete 3+ tasks", unlocked: doneCount >= 3 },
    { icon: "⏱️", title: "Time Master", desc: "Log 25+ study mins", unlocked: studyMins >= 25 },
    { icon: "📝", title: "Note Keeper", desc: "Save 1+ study note", unlocked: state.notes.length >= 1 }
  ];

  const unlockedTotal = badges.filter((b) => b.unlocked).length;
  if (badgeCountEl) badgeCountEl.textContent = `${unlockedTotal} / ${badges.length} Unlocked`;

  badges.forEach((b) => {
    const tile = document.createElement("div");
    tile.className = `badge-tile ${b.unlocked ? "unlocked" : ""}`;

    const icon = document.createElement("div");
    icon.className = "badge-icon";
    icon.textContent = b.icon;

    const info = document.createElement("div");
    const name = document.createElement("strong");
    name.textContent = b.title;
    const sub = document.createElement("p");
    sub.className = "task-meta";
    sub.textContent = b.desc;

    info.append(name, sub);
    tile.append(icon, info);
    grid.appendChild(tile);
  });
}

function renderQuiz() {
  const qText = el("quiz-question-text");
  const subLabel = el("quiz-subject-label");
  const optionsWrap = el("quiz-options-list");
  const scoreBadge = el("quiz-score-badge");
  const feedback = el("quiz-feedback");
  if (!qText || !optionsWrap) return;

  const item = QUIZ_BANK[state.quizIndex % QUIZ_BANK.length];
  state.quizAnswered = false;
  subLabel.textContent = item.subject;
  qText.textContent = item.question;
  scoreBadge.textContent = `Score: ${state.quizScore}`;
  feedback.textContent = "Select an answer to check.";
  optionsWrap.replaceChildren();

  item.options.forEach((opt, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "quiz-option-btn";
    btn.textContent = opt;
    btn.addEventListener("click", () => {
      if (state.quizAnswered) return;
      state.quizAnswered = true;
      const allBtns = [...optionsWrap.querySelectorAll(".quiz-option-btn")];
      allBtns[item.answerIndex].classList.add("correct");

      if (idx === item.answerIndex) {
        state.quizScore += 1;
        scoreBadge.textContent = `Score: ${state.quizScore}`;
        feedback.textContent = "Correct! Nice revision.";
      } else {
        btn.classList.add("wrong");
        feedback.textContent = `Answer: ${item.options[item.answerIndex]}`;
      }
    });
    optionsWrap.appendChild(btn);
  });
}

function renderProgress() {
  const total = state.tasks.length;
  const completed = state.tasks.filter((t) => t.completed).length;
  const pending = total - completed;
  const percentage = total === 0 ? 0 : Math.round((completed / total) * 100);

  const activeMins = getCompletedStudyMinutes();
  const weeklyGoal = Math.max(60, Number(state.weeklyGoalMins) || 600);
  const weeklyPct = Math.min(100, Math.round((activeMins / weeklyGoal) * 100));

  el("progress-percent").textContent = `${percentage}%`;
  el("progress-bar-fill").style.width = `${percentage}%`;
  el("progress-caption").textContent = `${completed} of ${total} tasks completed`;

  if (el("weekly-progress-percent")) el("weekly-progress-percent").textContent = `${weeklyPct}%`;
  if (el("weekly-progress-fill")) el("weekly-progress-fill").style.width = `${weeklyPct}%`;
  if (el("weekly-progress-caption")) {
    el("weekly-progress-caption").textContent = `${activeMins}m logged / ${weeklyGoal}m weekly goal • Streak: ${state.streak.count || 0} days`;
  }

  el("total-study-summary").textContent = `Total study time: ${formatHoursMinutes(activeMins * 60)}`;
  el("pending-summary").textContent = `Pending tasks: ${pending}`;

  const container = el("subject-breakdown");
  container.replaceChildren();

  const subjects = [...new Set(state.tasks.map((t) => t.subject))];
  if (subjects.length === 0) {
    container.textContent = "No subject data available.";
    return;
  }

  subjects.forEach((subject) => {
    const group = state.tasks.filter((t) => t.subject === subject);
    const done = group.filter((t) => t.completed).length;
    const subPercent = Math.round((done / group.length) * 100);

    const card = document.createElement("div");
    card.className = "subject-card";

    const infoWrap = document.createElement("div");
    const nameEl = document.createElement("strong");
    nameEl.textContent = subject;

    const metaEl = document.createElement("p");
    metaEl.className = "task-meta";
    metaEl.textContent = `${done} / ${group.length} completed`;

    infoWrap.append(nameEl, metaEl);
    const scoreEl = document.createElement("strong");
    scoreEl.textContent = `${subPercent}%`;

    card.append(infoWrap, scoreEl);
    container.appendChild(card);
  });
}

function renderWeeklyAnalytics() {
  const container = el("weekly-bars");
  const summaryEl = el("weekly-analytics-summary");
  const bestEl = el("weekly-best-day");
  if (!container) return;
  container.replaceChildren();

  const dayStats = DAY_LIST.map((dayItem) => {
    const dayTasks = state.tasks.filter((t) => t.day === dayItem.name);
    const totalCount = dayTasks.length;
    const doneCount = dayTasks.filter((t) => t.completed).length;
    const totalMinutes = dayTasks.reduce((sum, t) => sum + (Number(t.duration) || 0), 0);
    return { day: dayItem.name, totalCount, doneCount, totalMinutes };
  });

  const maxMinutes = Math.max(...dayStats.map((d) => d.totalMinutes), 1);
  const bestDay = dayStats.reduce((best, curr) => {
    if (!best) return curr;
    if (curr.doneCount !== best.doneCount) return curr.doneCount > best.doneCount ? curr : best;
    return curr.totalMinutes > best.totalMinutes ? curr : best;
  }, null);

  if (summaryEl) {
    const weeklyMins = dayStats.reduce((sum, d) => sum + d.totalMinutes, 0);
    const weeklyDone = dayStats.reduce((sum, d) => sum + d.doneCount, 0);
    const weeklyTotal = dayStats.reduce((sum, d) => sum + d.totalCount, 0);
    summaryEl.textContent = `${weeklyDone}/${weeklyTotal} tasks done • ${formatHoursMinutes(weeklyMins * 60)} planned this week`;
  }

  if (bestEl) {
    bestEl.textContent =
      bestDay && (bestDay.doneCount > 0 || bestDay.totalMinutes > 0) ? `Best: ${bestDay.day}` : "Best: --";
  }

  dayStats.forEach((stat) => {
    const row = document.createElement("div");
    row.className = "weekly-row";

    const dayLabel = document.createElement("span");
    dayLabel.className = "weekly-day-label";
    dayLabel.textContent = stat.day;

    const track = document.createElement("div");
    track.className = "weekly-bar-track";

    const fill = document.createElement("div");
    fill.className = "weekly-bar-fill";
    const widthPct = stat.totalMinutes > 0 ? Math.max(8, Math.round((stat.totalMinutes / maxMinutes) * 100)) : 0;
    fill.style.width = `${widthPct}%`;
    track.appendChild(fill);

    const meta = document.createElement("span");
    meta.className = "weekly-bar-meta";
    meta.textContent = `${stat.doneCount}/${stat.totalCount} (${stat.totalMinutes}m)`;

    row.append(dayLabel, track, meta);
    container.appendChild(row);
  });
}
/* =====================================
   REMINDERS, NOTES, ASSIGNMENTS & CARDS
===================================== */

const revealedFlashcardIds = new Set();

function renderReminders() {
  const list = el("reminder-list");
  const badge = el("reminder-count-badge");
  if (!list) return;
  list.replaceChildren();

  const activeCount = state.reminders.filter((r) => !r.done).length;
  if (badge) badge.textContent = `${activeCount} Active`;

  if (state.reminders.length === 0) {
    const empty = document.createElement("p");
    empty.className = "task-meta";
    empty.textContent = "No smart reminders added yet.";
    list.appendChild(empty);
    return;
  }

  state.reminders.forEach((rem) => {
    const item = document.createElement("div");
    item.className = "reminder-item";

    const info = document.createElement("div");
    const title = document.createElement("strong");
    title.textContent = rem.title;
    if (rem.done) title.style.textDecoration = "line-through";

    const timeText = document.createElement("p");
    timeText.className = "task-meta";
    timeText.textContent = rem.remindAt.replace("T", " ");

    info.append(title, timeText);

    const actions = document.createElement("div");
    actions.className = "task-actions";

    const checkBtn = document.createElement("button");
    checkBtn.type = "button";
    checkBtn.className = `check-btn ${rem.done ? "checked" : ""}`;
    checkBtn.textContent = rem.done ? "✓" : "○";
    checkBtn.addEventListener("click", () => {
      state.reminders = state.reminders.map((x) => (x.id === rem.id ? { ...x, done: !x.done } : x));
      persistReminders();
      renderReminders();
    });

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "action-btn delete-btn";
    delBtn.textContent = "Delete";
    delBtn.addEventListener("click", () => {
      state.reminders = state.reminders.filter((x) => x.id !== rem.id);
      persistReminders();
      renderReminders();
    });

    actions.append(checkBtn, delBtn);
    item.append(info, actions);
    list.appendChild(item);
  });
}

function renderNotes() {
  const list = el("notes-list");
  const badge = el("notes-count-badge");
  if (!list) return;
  list.replaceChildren();

  if (badge) badge.textContent = `${state.notes.length} Notes`;

  const q = state.notesSearchQuery.trim().toLowerCase();
  const filtered = state.notes.filter(
    (n) =>
      !q ||
      n.title.toLowerCase().includes(q) ||
      n.subject.toLowerCase().includes(q) ||
      n.content.toLowerCase().includes(q)
  );

  if (filtered.length === 0) {
    const empty = document.createElement("p");
    empty.className = "task-meta";
    empty.textContent = q ? "No matching notes found." : "No notes yet. Write your first revision note above!";
    list.appendChild(empty);
    return;
  }

  filtered.forEach((note) => {
    const card = document.createElement("div");
    card.className = "note-item";

    const top = document.createElement("div");
    top.className = "note-top";

    const titleWrap = document.createElement("div");
    const title = document.createElement("strong");
    title.textContent = note.title;
    const sub = document.createElement("p");
    sub.className = "task-meta";
    sub.textContent = note.subject;
    titleWrap.append(title, sub);

    const btns = document.createElement("div");
    btns.className = "task-actions";

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "action-btn edit-btn";
    editBtn.textContent = "Edit";
    editBtn.addEventListener("click", () => {
      state.editingNoteId = note.id;
      el("note-title-input").value = note.title;
      el("note-subject-select").value = note.subject;
      el("note-content-input").value = note.content;
      el("note-submit-btn").textContent = "Update Note";
      el("note-cancel-edit-btn").classList.remove("hidden");
    });

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "action-btn delete-btn";
    delBtn.textContent = "Delete";
    delBtn.addEventListener("click", () => {
      state.notes = state.notes.filter((x) => x.id !== note.id);
      persistNotes();
      renderNotes();
    });

    btns.append(editBtn, delBtn);
    top.append(titleWrap, btns);

    const body = document.createElement("p");
    body.className = "note-body";
    body.textContent = note.content;

    card.append(top, body);
    list.appendChild(card);
  });
}

function resetNoteForm() {
  state.editingNoteId = null;
  el("note-form").reset();
  el("note-submit-btn").textContent = "Save Note";
  el("note-cancel-edit-btn").classList.add("hidden");
}

function renderAssignments() {
  const list = el("assignments-list");
  const badge = el("assignment-count-badge");
  if (!list) return;
  list.replaceChildren();

  const pendingCount = state.assignments.filter((a) => !a.submitted).length;
  if (badge) badge.textContent = `${pendingCount} Pending`;

  if (state.assignments.length === 0) {
    const empty = document.createElement("p");
    empty.className = "task-meta";
    empty.textContent = "No assignments added yet. Add deadlines above to stay on track.";
    list.appendChild(empty);
    return;
  }

  state.assignments.forEach((item) => {
    const row = document.createElement("div");
    row.className = `assignment-item ${item.submitted ? "assignment-done" : ""}`;

    const info = document.createElement("div");
    const subBadge = document.createElement("span");
    subBadge.className = "mini-badge";
    subBadge.textContent = item.subject;

    const title = document.createElement("p");
    title.className = "assignment-title";
    title.textContent = item.title;

    const meta = document.createElement("p");
    meta.className = "task-meta";
    meta.textContent = `Due: ${item.dueDate} • Status: ${item.submitted ? "Submitted" : "Pending"}`;

    info.append(subBadge, title, meta);

    const actions = document.createElement("div");
    actions.className = "assignment-actions";

    const toggleBtn = document.createElement("button");
    toggleBtn.type = "button";
    toggleBtn.className = "btn-secondary";
    toggleBtn.textContent = item.submitted ? "Undo" : "Mark Submitted";
    toggleBtn.addEventListener("click", () => {
      state.assignments = state.assignments.map((a) =>
        a.id === item.id ? { ...a, submitted: !a.submitted } : a
      );
      persistAssignments();
      renderAssignments();
    });

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "action-btn delete-btn";
    delBtn.textContent = "Delete";
    delBtn.addEventListener("click", () => {
      state.assignments = state.assignments.filter((a) => a.id !== item.id);
      persistAssignments();
      renderAssignments();
    });

    actions.append(toggleBtn, delBtn);
    row.append(info, actions);
    list.appendChild(row);
  });
}

function renderFlashcards() {
  const list = el("flashcards-list");
  const badge = el("flashcard-count-badge");
  if (!list) return;
  list.replaceChildren();

  if (badge) {
    badge.textContent = `${state.flashcards.length} ${state.flashcards.length === 1 ? "Card" : "Cards"}`;
  }

  if (state.flashcards.length === 0) {
    const empty = document.createElement("p");
    empty.className = "task-meta";
    empty.textContent = "No flashcards yet. Add a question and answer above to start active recall.";
    list.appendChild(empty);
    return;
  }

  state.flashcards.forEach((card) => {
    const isRevealed = revealedFlashcardIds.has(card.id);
    const item = document.createElement("div");
    item.className = "flashcard-item";

    const contentWrap = document.createElement("div");
    const subBadge = document.createElement("span");
    subBadge.className = "mini-badge";
    subBadge.textContent = card.subject;

    const qEl = document.createElement("p");
    qEl.className = "flashcard-q";
    qEl.textContent = card.question;

    contentWrap.append(subBadge, qEl);

    if (isRevealed) {
      const aEl = document.createElement("p");
      aEl.className = "flashcard-a";
      aEl.textContent = card.answer;
      contentWrap.appendChild(aEl);
    } else {
      const hintEl = document.createElement("p");
      hintEl.className = "task-meta";
      hintEl.textContent = "Answer hidden — tap Flip to reveal";
      contentWrap.appendChild(hintEl);
    }

    const actionsWrap = document.createElement("div");
    actionsWrap.className = "flashcard-actions";

    const flipBtn = document.createElement("button");
    flipBtn.type = "button";
    flipBtn.className = "btn-secondary";
    flipBtn.textContent = isRevealed ? "Hide" : "Flip";
    flipBtn.addEventListener("click", () => {
      if (revealedFlashcardIds.has(card.id)) revealedFlashcardIds.delete(card.id);
      else revealedFlashcardIds.add(card.id);
      renderFlashcards();
    });

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "action-btn delete-btn";
    delBtn.textContent = "Delete";
    delBtn.addEventListener("click", () => {
      state.flashcards = state.flashcards.filter((c) => c.id !== card.id);
      revealedFlashcardIds.delete(card.id);
      persistFlashcards();
      renderFlashcards();
    });

    actionsWrap.append(flipBtn, delBtn);
    item.append(contentWrap, actionsWrap);
    list.appendChild(item);
  });
}

function renderAll() {
  renderWeekStrip();
  renderHome();
  renderExamCountdown();
  renderSchedule();
  renderMonthlyCalendar();
  renderReminders();
  renderAssignments();
  renderProgress();
  renderWeeklyAnalytics();
  renderCompletedHistory();
  renderAchievements();
  renderNotes();
  renderFlashcards();
}
/* =====================================
   FOCUS TIMER, BACKUP, EXPORT & THEME
===================================== */

function syncTimerClock() {
  const modeMins = Math.max(1, Number(el("timer-mode").value) || 25);
  const totalSec = modeMins * 60;
  const pct = Math.max(0, Math.min(100, Math.round((state.timerSeconds / totalSec) * 100)));

  el("timer-display").textContent = formatClock(state.timerSeconds);
  el("timer-mode-tag").textContent = modeMins === 5 ? "Break Session" : "Focus Session";
  if (el("timer-ring-visual")) {
    el("timer-ring-visual").style.setProperty("--t-pct", `${pct}%`);
  }
}

function haltTimerInterval() {
  clearInterval(state.timerInterval);
  state.timerInterval = null;
  state.timerRunning = false;
}

function startFocusTimer() {
  if (state.timerRunning) return;
  state.timerRunning = true;
  el("timer-status").textContent = "Stay focused! You can do it.";

  state.timerInterval = setInterval(() => {
    state.timerSeconds -= 1;
    syncTimerClock();

    if (state.timerSeconds <= 0) {
      const modeMinutes = Number(el("timer-mode").value);
      haltTimerInterval();
      if (modeMinutes === 25 || modeMinutes === 15) {
        state.studySeconds += modeMinutes * 60;
        persistStudyTime();
        recordStudyStreakActivity();
        renderAll();
      }
      el("timer-status").textContent = "Session completed! Great work.";
      alert("Timer completed! Time for a break.");
    }
  }, 1000);
}

function pauseFocusTimer() {
  haltTimerInterval();
  el("timer-status").textContent = "Timer paused.";
}

function resetFocusTimer() {
  haltTimerInterval();
  state.timerSeconds = Number(el("timer-mode").value) * 60;
  syncTimerClock();
  el("timer-status").textContent = "Ready to focus?";
}

function downloadJsonBackup() {
  const payload = {
    exportedAt: new Date().toISOString(),
    user: localStorage.getItem(USER_KEY) || "Student",
    dailyGoalMins: state.dailyGoalMins,
    weeklyGoalMins: state.weeklyGoalMins,
    streak: state.streak,
    tasks: state.tasks,
    completedHistory: state.completedHistory,
    notes: state.notes,
    reminders: state.reminders,
    assignments: state.assignments,
    flashcards: state.flashcards,
    exam: state.exam
  };

  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `studysphere-backup-${toIsoDateString(new Date())}.json`;
  link.click();
  URL.revokeObjectURL(url);
  el("profile-status-msg").textContent = "JSON backup downloaded!";
}

function exportStudyReportPdf() {
  const studentName = localStorage.getItem(USER_KEY) || el("user-name").textContent || "Student";
  const doneCount = state.tasks.filter((t) => t.completed).length;
  const activeMins = getCompletedStudyMinutes();
  const reportText = [
    `StudySphere Progress Report — ${studentName}`,
    `Completed Tasks: ${doneCount}/${state.tasks.length}`,
    `Active Study Time: ${formatHoursMinutes(activeMins * 60)}`,
    `Streak: ${state.streak.count || 0} days`,
    `Daily Goal: ${state.dailyGoalMins}m | Weekly Goal: ${state.weeklyGoalMins}m`,
    `Saved Notes: ${state.notes.length} | Flashcards: ${state.flashcards.length}`
  ].join("\n");

  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(reportText).catch(() => {});
  }
  window.print();
}

function setTheme(theme) {
  const isDark = theme === "dark";
  document.body.classList.toggle("dark-mode", isDark);
  el("theme-btn").textContent = isDark ? "☀️" : "🌙";
  localStorage.setItem(THEME_KEY, theme);
}

function bindEvents() {
  el("tab-login-btn").addEventListener("click", () => switchAuthTab("login"));
  el("tab-signup-btn").addEventListener("click", () => switchAuthTab("signup"));

  el("login-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const email = el("login-email").value.trim().toLowerCase();
    const password = el("login-password").value;
    if (!email || !password) {
      el("login-message").textContent = "Please enter email and password.";
      return;
    }

    const users = loadArrayStorage(USERS_AUTH_KEY, []);
    const matched = users.find((u) => u.email === email);
    if (matched && matched.password !== password) {
      el("login-message").textContent = "Incorrect password for this account.";
      return;
    }

    el("login-message").textContent = "";
    enterWorkspace(matched ? matched.name : formatUserNameFromEmail(email));
  });

  el("signup-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const name = el("signup-name").value.trim();
    const email = el("signup-email").value.trim().toLowerCase();
    const password = el("signup-password").value;
    if (!name || !email || password.length < 4) {
      el("login-message").textContent = "Enter name, valid email, and 4+ char password.";
      return;
    }

    const users = loadArrayStorage(USERS_AUTH_KEY, []);
    const existingIdx = users.findIndex((u) => u.email === email);
    const record = { name, email, password };
    if (existingIdx >= 0) users[existingIdx] = record;
    else users.push(record);
    localStorage.setItem(USERS_AUTH_KEY, JSON.stringify(users));

    el("login-message").textContent = "Account created! Signing you in...";
    enterWorkspace(name);
  });

  el("demo-login-btn").addEventListener("click", () => {
    el("login-message").textContent = "";
    enterWorkspace("Student");
  });

  el("logout-btn").addEventListener("click", logoutWorkspace);

  document.querySelectorAll(".nav-item").forEach((btn) => {
    btn.addEventListener("click", () => showScreen(btn.dataset.target));
  });

  document.querySelectorAll("[data-nav]").forEach((btn) => {
    btn.addEventListener("click", () => showScreen(btn.dataset.nav));
  });

  document.querySelectorAll(".filter-pills .pill").forEach((pill) => {
    pill.addEventListener("click", () => {
      document.querySelectorAll(".filter-pills .pill").forEach((p) => p.classList.remove("active"));
      pill.classList.add("active");
      state.filter = pill.dataset.filter;
      renderSchedule();
    });
  });

  el("task-search-input").addEventListener("input", (e) => {
    state.searchQuery = e.target.value;
    renderSchedule();
  });

  el("subject-filter-select").addEventListener("change", (e) => {
    state.subjectFilter = e.target.value;
    renderSchedule();
  });

  el("cal-prev-btn").addEventListener("click", () => {
    state.calMonth -= 1;
    if (state.calMonth < 0) {
      state.calMonth = 11;
      state.calYear -= 1;
    }
    renderMonthlyCalendar();
  });

  el("cal-next-btn").addEventListener("click", () => {
    state.calMonth += 1;
    if (state.calMonth > 11) {
      state.calMonth = 0;
      state.calYear += 1;
    }
    renderMonthlyCalendar();
  });

  el("cal-today-btn").addEventListener("click", () => {
    const tNow = new Date();
    state.calYear = tNow.getFullYear();
    state.calMonth = tNow.getMonth();
    state.calSelectedDate = toIsoDateString(tNow);
    state.selectedDay = getTodayKey();
    renderWeekStrip();
    renderSchedule();
    renderMonthlyCalendar();
  });

  el("quiz-next-btn").addEventListener("click", () => {
    state.quizIndex += 1;
    renderQuiz();
  });

  if (el("export-report-btn")) {
    el("export-report-btn").addEventListener("click", exportStudyReportPdf);
  }

  if (el("export-json-btn")) {
    el("export-json-btn").addEventListener("click", downloadJsonBackup);
  }

  el("reminder-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const title = el("reminder-title-input").value.trim();
    const remindAt = el("reminder-time-input").value;
    if (!title || !remindAt) return;
    state.reminders.unshift({ id: Date.now(), title, remindAt, done: false });
    persistReminders();
    el("reminder-form").reset();
    renderReminders();
  });

  if (el("assignment-form")) {
    el("assignment-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const title = el("assign-title-input").value.trim();
      const subject = el("assign-subject-select").value;
      const dueDate = el("assign-due-input").value;
      if (!title || !dueDate) return;

      state.assignments.unshift({
        id: Date.now(),
        title,
        subject,
        dueDate,
        submitted: false
      });
      persistAssignments();
      el("assignment-form").reset();
      renderAssignments();
    });
  }

  el("note-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const title = el("note-title-input").value.trim();
    const subject = el("note-subject-select").value;
    const content = el("note-content-input").value.trim();
    if (!title || !content) return;

    if (state.editingNoteId !== null) {
      state.notes = state.notes.map((n) =>
        n.id === state.editingNoteId ? { ...n, title, subject, content } : n
      );
    } else {
      state.notes.unshift({ id: Date.now(), title, subject, content });
    }
    persistNotes();
    resetNoteForm();
    renderNotes();
    renderAchievements();
  });

  el("note-cancel-edit-btn").addEventListener("click", resetNoteForm);

  el("notes-search-input").addEventListener("input", (e) => {
    state.notesSearchQuery = e.target.value;
    renderNotes();
  });

  if (el("flashcard-form")) {
    el("flashcard-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const question = el("fc-question-input").value.trim();
      const subject = el("fc-subject-select").value;
      const answer = el("fc-answer-input").value.trim();
      if (!question || !answer) return;

      state.flashcards.unshift({
        id: Date.now(),
        question,
        subject,
        answer
      });
      persistFlashcards();
      el("flashcard-form").reset();
      renderFlashcards();
    });
  }

  el("profile-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const newName = el("profile-name-input").value.trim();
    const newGoal = Number(el("profile-goal-input").value);
    const newWeeklyGoal = Number(el("profile-weekly-goal-input").value);
    if (!newName || Number.isNaN(newGoal) || newGoal < 15) return;

    localStorage.setItem(USER_KEY, newName);
    state.dailyGoalMins = newGoal;
    localStorage.setItem(GOAL_STORAGE_KEY, String(newGoal));

    if (!Number.isNaN(newWeeklyGoal) && newWeeklyGoal >= 60) {
      state.weeklyGoalMins = newWeeklyGoal;
      localStorage.setItem(WEEKLY_GOAL_KEY, String(newWeeklyGoal));
    }

    el("user-name").textContent = newName;
    el("profile-status-msg").textContent = "Profile, daily & weekly goals saved!";
    renderAll();
  });

  el("reset-demo-data-btn").addEventListener("click", () => {
    if (!confirm("Reset tasks back to default sample tasks?")) return;
    state.tasks = getDefaultTasks();
    persistTasks();
    el("profile-status-msg").textContent = "Sample tasks restored.";
    renderAll();
  });

  el("exam-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const examName = el("exam-name-input").value.trim();
    const examDate = el("exam-date-input").value;
    if (!examName || !examDate) return;
    state.exam = { name: examName, date: examDate };
    saveExam();
    renderExamCountdown();
  });

  el("clear-exam-btn").addEventListener("click", () => {
    state.exam = null;
    saveExam();
    renderExamCountdown();
  });

  el("open-modal-btn").addEventListener("click", () => openTaskModal(null));
  el("nav-quick-add").addEventListener("click", () => openTaskModal(null));
  el("close-modal-btn").addEventListener("click", closeTaskModal);
  el("task-modal").addEventListener("click", (e) => {
    if (e.target === el("task-modal")) closeTaskModal();
  });
  el("add-task-form").addEventListener("submit", handleTaskSubmit);

  el("open-timer-btn").addEventListener("click", () => el("timer-modal").classList.remove("hidden"));
  el("close-timer-btn").addEventListener("click", () => el("timer-modal").classList.add("hidden"));
  el("timer-modal").addEventListener("click", (e) => {
    if (e.target === el("timer-modal")) el("timer-modal").classList.add("hidden");
  });

  el("timer-start").addEventListener("click", startFocusTimer);
  el("timer-pause").addEventListener("click", pauseFocusTimer);
  el("timer-reset").addEventListener("click", resetFocusTimer);
  el("timer-mode").addEventListener("change", resetFocusTimer);

  el("theme-btn").addEventListener("click", () => {
    const isDark = document.body.classList.contains("dark-mode");
    setTheme(isDark ? "light" : "dark");
  });
}

function initStudySphere() {
  bindEvents();
  setTheme(localStorage.getItem(THEME_KEY) || "light");
  syncProfileInputs();
  syncTimerClock();
  renderQuiz();

  el("screen-login").classList.add("active");
  el("main-app").classList.add("hidden");

  renderAll();
}

initStudySphere();
