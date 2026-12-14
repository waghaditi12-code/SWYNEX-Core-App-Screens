/* =========================================================
   StudySphere — Complete Academic Command Center Logic
   PART 1 OF 6: Constants, State, Helpers & Server Sync
   ========================================================= */
(() => {
  const STORAGE_KEY = "studysphere_v4_workspace";
  const AUTH_KEY = "studysphere_v4_student_auth";
  const API_BASE = "/api/tasks";

  const DEFAULT_STATE = {
    tasks: [
      { id: "t1", title: "Solve DFA & NFA minimization problems", subject: "TCS", priority: "High", type: "Study Task", dueDate: "2026-12-16", completed: true },
      { id: "t2", title: "Complete Normalization (3NF & BCNF) lab sheet", subject: "DBMS", priority: "High", type: "Lab Record", dueDate: "2026-12-18", completed: false },
      { id: "t3", title: "Revise CPU Scheduling & Deadlock algorithms", subject: "OS", priority: "Medium", type: "Assignment", dueDate: "2026-12-20", completed: false },
      { id: "t4", title: "Implement REST API pagination in Express", subject: "Web Tech", priority: "Medium", type: "Study Task", dueDate: "2026-12-21", completed: true }
    ],
    timetable: [
      { id: "tt1", time: "07:00 AM - 08:30 AM", subject: "TCS — Automata Theory Practice" },
      { id: "tt2", time: "10:00 AM - 01:00 PM", subject: "College Lectures & Practicals" },
      { id: "tt3", time: "04:30 PM - 06:00 PM", subject: "DBMS & SQL Query Drills" },
      { id: "tt4", time: "08:30 PM - 10:00 PM", subject: "Full-Stack Project & Revision" }
    ],
    syllabus: [
      { id: "s1", subject: "TCS", topic: "Unit 1: Finite Automata & Regular Expressions", completed: true },
      { id: "s2", subject: "TCS", topic: "Unit 2: Context-Free Grammars & PDA", completed: true },
      { id: "s3", subject: "TCS", topic: "Unit 3: Turing Machines & Decidability", completed: false },
      { id: "s4", subject: "DBMS", topic: "Unit 1: ER Modeling & Relational Algebra", completed: true },
      { id: "s5", subject: "DBMS", topic: "Unit 2: Transaction Concurrency & Recovery", completed: false },
      { id: "s6", subject: "OS", topic: "Unit 1: Process Synchronization & Semaphores", completed: true },
      { id: "s7", subject: "Web Tech", topic: "Unit 1: Node.js, Express & MongoDB Atlas", completed: true }
    ],
    materials: [
      { id: "m1", title: "Automata & Turing Machine Reference", url: "https://developer.mozilla.org" },
      { id: "m2", title: "MongoDB Atlas & Express REST Docs", url: "https://www.mongodb.com/docs/" }
    ],
    exams: [
      { id: "e1", subject: "Theoretical Computer Science (TCS)", date: "2026-12-24" },
      { id: "e2", subject: "Database Management Systems (DBMS)", date: "2026-12-28" },
      { id: "e3", subject: "Operating Systems Practical", date: "2027-01-03" }
    ],
    revisions: [
      { id: "r1", topic: "Pumping Lemma for Regular Languages", cycle: "Day 3 Review", done: false },
      { id: "r2", topic: "ACID Properties & Two-Phase Locking", cycle: "Day 7 Review", done: true }
    ],
    flashcards: [
      { front: "What is the key difference between DFA and NFA?", back: "DFA has exactly one transition per symbol from each state; NFA allows multiple or epsilon transitions." },
      { front: "What does ACID stand for in DBMS?", back: "Atomicity, Consistency, Isolation, Durability." },
      { front: "What is Thrashing in Operating Systems?", back: "Excessive paging where the system spends more time swapping pages than executing processes." }
    ],
    gpaCourses: [
      { id: "g1", subject: "Theoretical Computer Science", credits: 4, grade: 9 },
      { id: "g2", subject: "Database Management Systems", credits: 4, grade: 9 },
      { id: "g3", subject: "Operating Systems", credits: 4, grade: 8 },
      { id: "g4", subject: "Web Technologies Lab", credits: 2, grade: 10 }
    ],
    focusMinutes: 125,
    quizBestScore: 2,
    streakDays: 12,
    heatmap: [1, 2, 3, 2, 4, 3, 1, 2, 4, 3, 2, 3, 4, 4, 2, 1, 3, 4, 3, 2, 3, 4, 2, 3, 4, 3, 4, 4],
    weeklyVelocity: [
      { day: "Mon", hrs: 3.5 },
      { day: "Tue", hrs: 4.0 },
      { day: "Wed", hrs: 2.5 },
      { day: "Thu", hrs: 4.5 },
      { day: "Fri", hrs: 3.0 },
      { day: "Sat", hrs: 5.0 },
      { day: "Sun", hrs: 3.5 }
    ]
  };

  const QUIZ_QUESTIONS = [
    {
      q: "Which automaton recognizes Context-Free Languages?",
      options: ["Deterministic Finite Automaton", "Pushdown Automaton (PDA)", "Moore Machine", "Mealy Machine"],
      answer: 1
    },
    {
      q: "Which normal form removes transitive functional dependencies?",
      options: ["1NF", "2NF", "3NF", "UNF"],
      answer: 2
    },
    {
      q: "Which HTTP status code indicates a newly created resource in a REST API?",
      options: ["200 OK", "201 Created", "400 Bad Request", "404 Not Found"],
      answer: 1
    }
  ];

  const SECTION_META = {
    dashboard: {
      eyebrow: "ACADEMIC COMMAND CENTER •",
      title: "Home Bento Dashboard",
      subtitle: "Track tasks, syllabus mastery, exams, active recall & deep focus sessions"
    },
    analytics: {
      eyebrow: "PERFORMANCE TELEMETRY",
      title: "Study Analytics & Streak",
      subtitle: "Weekly study hours, streak consistency & module readiness"
    },
    tasks: {
      eyebrow: "STUDY PLANNER • MODULE 02",
      title: "Tasks & Assignments",
      subtitle: "Create, filter, complete & sync assignments with MongoDB"
    },
    timetable: {
      eyebrow: "STUDY PLANNER • MODULE 02",
      title: "Daily Study Timetable",
      subtitle: "Time-blocked daily routine for lectures, practice & revision"
    },
    syllabus: {
      eyebrow: "COURSEWORK • MODULE 03",
      title: "Subject Syllabus Tracker",
      subtitle: "Monitor completed units & topics across core subjects"
    },
    materials: {
      eyebrow: "COURSEWORK • MODULE 03",
      title: "Material & Notes Library",
      subtitle: "Organize reference URLs, documentation & study resources"
    },
    exams: {
      eyebrow: "EXAM READINESS • MODULE 04",
      title: "Exam Countdown Planner",
      subtitle: "Stay ahead of upcoming university, practical & test dates"
    },
    revision: {
      eyebrow: "EXAM READINESS • MODULE 04",
      title: "Spaced Revision Scheduler",
      subtitle: "Reinforce topics across Day 1, Day 3, Day 7 & Pre-Exam cycles"
    },
    flashcards: {
      eyebrow: "SMART PRACTICE • MODULE 05",
      title: "Active Recall Flashcards",
      subtitle: "Flip cards to test definitions, theorems & core concepts"
    },
    quiz: {
      eyebrow: "SMART PRACTICE • MODULE 05",
      title: "Question Bank & Mock Test",
      subtitle: "Self-test with instant answer evaluation & score tracking"
    },
    focus: {
      eyebrow: "PRODUCTIVITY • MODULE 06",
      title: "Pomodoro Focus Timer",
      subtitle: "Run focused 25-minute intervals and log deep study time"
    },
    gpa: {
      eyebrow: "PRODUCTIVITY • MODULE 06",
      title: "Semester SGPA / CGPA Calculator",
      subtitle: "Compute credit-weighted grade point average in real time"
    },
    assistant: {
      eyebrow: "AI & CLOUD DATA • MODULE 07",
      title: "AI Study Assistant",
      subtitle: "Generate revision schedules, exam prep plans & focus strategies"
    },
    backup: {
      eyebrow: "AI & CLOUD DATA • MODULE 07",
      title: "JSON Backup & Restore",
      subtitle: "Export your workspace to JSON, restore backups, or reset demo data"
    }
  };

  function cloneDefaultState() {
    if (typeof structuredClone === "function") return structuredClone(DEFAULT_STATE);
    return JSON.parse(JSON.stringify(DEFAULT_STATE));
  }

  let state = loadState();
  let flashcardIdx = 0;
  let flashcardFlipped = false;
  let quizIdx = 0;
  let quizScore = 0;
  let timerSeconds = 25 * 60;
  let timerInterval = null;
  let searchQuery = "";

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return cloneDefaultState();
      const parsed = JSON.parse(raw);
      return { ...cloneDefaultState(), ...parsed };
    } catch {
      return cloneDefaultState();
    }
  }

  function saveState() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  }

  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function setSyncBadge(text) {
    const el = document.getElementById("syncStatusBadge");
    if (el) el.textContent = text;
  }

  function formatDisplayDate() {
    try {
      return new Date().toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
      });
    } catch {
      return "Dec 2026";
    }
  }

  function daysUntilDate(dateStr) {
    if (!dateStr) return 0;
    const parts = String(dateStr).split("-").map(Number);
    if (parts.length === 3 && parts.every((n) => !Number.isNaN(n))) {
      const target = new Date(parts[0], parts[1] - 1, parts[2]);
      const now = new Date();
      const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      return Math.max(0, Math.round((target - today) / 86400000));
    }
    return Math.max(0, Math.ceil((new Date(dateStr) - new Date()) / 86400000));
  }

  function getActiveStudentName() {
    try {
      const raw = localStorage.getItem(AUTH_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && parsed.name ? parsed.name : null;
    } catch {
      return null;
    }
  }

  async function syncTasksFromServer() {
    try {
      const res = await fetch(API_BASE);
      if (!res.ok) throw new Error(`GET failed: ${res.status}`);
      const data = await res.json();
      const list = Array.isArray(data) ? data : data.tasks;
      if (Array.isArray(list)) {
        state.tasks = list.map((t) => ({
          id: t._id || t.id || String(Date.now() + Math.random()),
          title: t.title || "Untitled Task",
          subject: t.subject || "General",
          priority: t.priority || "Medium",
          type: t.type || "Study Task",
          dueDate: t.dueDate ? String(t.dueDate).slice(0, 10) : "",
          completed: Boolean(t.completed)
        }));
        saveState();
        renderAll();
      }
      setSyncBadge("MongoDB Connected • Live");
    } catch (err) {
      console.error("syncTasksFromServer error:", err);
      setSyncBadge("Local Storage Active");
    }
  }

  async function createTaskOnServer(task) {
    try {
      const res = await fetch(API_BASE, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(task)
      });
      if (!res.ok) {
        console.error("POST /api/tasks failed:", res.status, await res.text());
        setSyncBadge("Local Only (POST Failed)");
        return;
      }
      const saved = await res.json();
      const doc = saved.task || saved;
      if (doc && (doc._id || doc.id)) {
        task.id = doc._id || doc.id;
        saveState();
        renderAll();
      }
      setSyncBadge("MongoDB Synced");
    } catch (err) {
      console.error("POST /api/tasks network error:", err);
      setSyncBadge("Local Storage Active");
    }
  }

  async function toggleTaskOnServer(task) {
    try {
      const res = await fetch(`${API_BASE}/${encodeURIComponent(task.id)}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ completed: task.completed })
      });
      if (!res.ok) {
        console.error("PUT /api/tasks/:id failed:", res.status, await res.text());
      } else {
        setSyncBadge("MongoDB Synced");
      }
    } catch (err) {
      console.error("PUT /api/tasks/:id network error:", err);
    }
  }

  async function deleteTaskOnServer(id) {
    try {
      const res = await fetch(`${API_BASE}/${encodeURIComponent(id)}`, {
        method: "DELETE"
      });
      if (!res.ok) {
        console.error("DELETE /api/tasks/:id failed:", res.status, await res.text());
      } else {
        setSyncBadge("MongoDB Synced");
      }
    } catch (err) {
      console.error("DELETE /api/tasks/:id network error:", err);
    }
  }
  /* =========================================================
     StudySphere — Complete Academic Command Center Logic
     PART 2 OF 6: Navigation, Search, SGPA & Dashboard / Analytics
     ========================================================= */

  function switchSection(sectionKey) {
    const targetKey = SECTION_META[sectionKey] ? sectionKey : "dashboard";
    document.querySelectorAll(".nav-btn").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.section === targetKey);
    });
    document.querySelectorAll(".view-section").forEach((sec) => {
      sec.classList.toggle("active", sec.id === `sec-${targetKey}`);
    });

    const meta = SECTION_META[targetKey];
    const studentName = getActiveStudentName();
    const eyebrowEl = document.getElementById("topbarEyebrow");
    const titleEl = document.getElementById("greetingTitle");
    const subEl = document.getElementById("topbarSubtitle");

    if (eyebrowEl) eyebrowEl.textContent = meta.eyebrow;
    if (titleEl) {
      titleEl.textContent =
        targetKey === "dashboard" && studentName
          ? `Welcome back, ${studentName}`
          : meta.title;
    }
    if (subEl) subEl.textContent = meta.subtitle;

    const navMenu = document.getElementById("sidebarNav");
    const toggleBtn = document.getElementById("mobileNavToggle");
    if (navMenu && window.innerWidth <= 860) {
      navMenu.classList.add("mobile-collapsed");
      if (toggleBtn) toggleBtn.setAttribute("aria-expanded", "false");
    }
  }

  function renderGlobalSearch() {
    const panel = document.getElementById("searchResultsPanel");
    const listEl = document.getElementById("searchResultsList");
    const headingEl = document.getElementById("searchResultsHeading");
    if (!panel || !listEl || !headingEl) return;

    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      panel.classList.add("hidden");
      listEl.innerHTML = "";
      return;
    }

    const matches = [];
    state.tasks.forEach((t) => {
      if (`${t.title} ${t.subject} ${t.type}`.toLowerCase().includes(q)) {
        matches.push({ label: `[Task] ${t.title}`, meta: t.subject, section: "tasks" });
      }
    });
    state.syllabus.forEach((s) => {
      if (`${s.subject} ${s.topic}`.toLowerCase().includes(q)) {
        matches.push({ label: `[Syllabus] ${s.topic}`, meta: s.subject, section: "syllabus" });
      }
    });
    state.materials.forEach((m) => {
      if (`${m.title} ${m.url}`.toLowerCase().includes(q)) {
        matches.push({ label: `[Material] ${m.title}`, meta: "Library", section: "materials" });
      }
    });
    state.exams.forEach((e) => {
      if (`${e.subject} ${e.date}`.toLowerCase().includes(q)) {
        matches.push({ label: `[Exam] ${e.subject}`, meta: e.date, section: "exams" });
      }
    });

    panel.classList.remove("hidden");
    headingEl.textContent = `${matches.length} match${matches.length === 1 ? "" : "es"} for "${searchQuery.trim()}"`;

    if (!matches.length) {
      listEl.innerHTML = `<li class="muted">No matching study items found.</li>`;
      return;
    }

    listEl.innerHTML = matches
      .slice(0, 8)
      .map(
        (item) => `
          <li class="list-item">
            <div class="item-main">
              <strong>${escapeHtml(item.label)}</strong>
              <span class="item-meta">${escapeHtml(item.meta)}</span>
            </div>
            <button type="button" class="mini-btn" data-jump="${item.section}">Open</button>
          </li>`
      )
      .join("");
  }

  function calculateSgpa() {
    if (!state.gpaCourses.length) return "0.00";
    let totalPoints = 0;
    let totalCredits = 0;
    state.gpaCourses.forEach((c) => {
      const cr = Number(c.credits) || 0;
      const gr = Number(c.grade) || 0;
      totalCredits += cr;
      totalPoints += cr * gr;
    });
    return totalCredits ? (totalPoints / totalCredits).toFixed(2) : "0.00";
  }

  function renderDashboardAndAnalytics() {
    const totalTasks = state.tasks.length;
    const doneTasks = state.tasks.filter((t) => t.completed).length;
    const taskPct = totalTasks ? Math.round((doneTasks / totalTasks) * 100) : 0;

    const totalSyl = state.syllabus.length;
    const doneSyl = state.syllabus.filter((s) => s.completed).length;
    const sylPct = totalSyl ? Math.round((doneSyl / totalSyl) * 100) : 0;
    const sgpa = calculateSgpa();
    const weeklyHrs = state.weeklyVelocity.reduce((acc, d) => acc + Number(d.hrs || 0), 0);
    const goalTargetHrs = 24;
    const goalPct = Math.min(100, Math.round((weeklyHrs / goalTargetHrs) * 100));

    const goalPctBadge = document.getElementById("sidebarGoalPctBadge");
    const goalText = document.getElementById("sidebarGoalText");
    const goalBar = document.getElementById("sidebarGoalBar");
    if (goalPctBadge) goalPctBadge.textContent = `${goalPct}%`;
    if (goalText) goalText.textContent = `${weeklyHrs.toFixed(1)} / ${goalTargetHrs.toFixed(1)} hrs`;
    if (goalBar) goalBar.style.width = `${goalPct}%`;

    document.getElementById("kpiTasksCompleted").textContent = `${doneTasks} / ${totalTasks}`;
    document.getElementById("kpiTasksSub").textContent = `${taskPct}% completion rate`;
    document.getElementById("kpiSyllabusPct").textContent = `${sylPct}%`;
    document.getElementById("kpiSyllabusSub").textContent = `${doneSyl} of ${totalSyl} topics done`;
    document.getElementById("kpiGpaVal").textContent = sgpa;
    document.getElementById("kpiFocusMins").textContent = `${state.focusMinutes}m`;

    const taskSpark = document.getElementById("kpiTaskSpark");
    const sylSpark = document.getElementById("kpiSyllabusSpark");
    const gpaSpark = document.getElementById("kpiGpaSpark");
    const focusSpark = document.getElementById("kpiFocusSpark");
    if (taskSpark) taskSpark.style.width = `${taskPct}%`;
    if (sylSpark) sylSpark.style.width = `${sylPct}%`;
    if (gpaSpark) gpaSpark.style.width = `${Math.min(100, Math.round((Number(sgpa) / 10) * 100))}%`;
    if (focusSpark) focusSpark.style.width = `${Math.min(100, Math.round((state.focusMinutes / 240) * 100))}%`;

    const taskRing = document.getElementById("taskRadialRing");
    const sylRing = document.getElementById("syllabusRadialRing");
    if (taskRing) taskRing.style.setProperty("--pct", taskPct);
    if (sylRing) sylRing.style.setProperty("--pct", sylPct);
    document.getElementById("taskRadialLabel").textContent = `${taskPct}%`;
    document.getElementById("syllabusRadialLabel").textContent = `${sylPct}%`;

    const subjectMap = {};
    state.syllabus.forEach((item) => {
      if (!subjectMap[item.subject]) subjectMap[item.subject] = { total: 0, done: 0 };
      subjectMap[item.subject].total += 1;
      if (item.completed) subjectMap[item.subject].done += 1;
    });
    const barsEl = document.getElementById("dashboardSubjectBars");
    barsEl.innerHTML = Object.entries(subjectMap)
      .map(([subj, info]) => {
        const pct = Math.round((info.done / info.total) * 100);
        return `
          <div class="subj-bar-item">
            <div class="subj-bar-head">
              <span>${escapeHtml(subj)}</span>
              <span>${pct}% (${info.done}/${info.total})</span>
            </div>
            <div class="subj-bar-track">
              <div class="subj-bar-fill" style="width:${pct}%"></div>
            </div>
          </div>`;
      })
      .join("");

    const hmEl = document.getElementById("weeklyHeatmapGrid");
    hmEl.innerHTML = state.heatmap
      .map(
        (lvl, idx) =>
          `<button type="button" class="hm-cell lvl-${lvl}" data-hm-idx="${idx}" title="Day ${idx + 1}: Level ${lvl} (Click to cycle)"></button>`
      )
      .join("");

    const activeDays = state.heatmap.filter((lvl) => Number(lvl) > 0).length;
    const hmBadge = document.getElementById("heatmapActiveDaysBadge");
    if (hmBadge) hmBadge.textContent = `${activeDays} / ${state.heatmap.length} Active Days`;

    const dashExams = document.getElementById("dashboardExamList");
    dashExams.innerHTML =
      state.exams
        .slice(0, 3)
        .map((ex) => {
          const days = daysUntilDate(ex.date);
          return `
            <li class="list-item">
              <div class="item-main">
                <strong>${escapeHtml(ex.subject)}</strong>
                <span class="item-meta">${escapeHtml(ex.date)}</span>
              </div>
              <span class="badge-soft">${days}d left</span>
            </li>`;
        })
        .join("") || `<li class="muted">No upcoming exams scheduled.</li>`;

    const dashTasks = document.getElementById("dashboardTaskPreview");
    dashTasks.innerHTML =
      state.tasks
        .slice(0, 4)
        .map(
          (t) => `
            <li class="list-item ${t.completed ? "done" : ""}">
              <div class="item-main">
                <strong class="item-title">${escapeHtml(t.title)}</strong>
                <span class="item-meta">${escapeHtml(t.subject)} • ${escapeHtml(t.priority)}</span>
              </div>
              <button type="button" class="mini-btn" data-toggle-task="${t.id}">${t.completed ? "Undo" : "Done"}</button>
            </li>`
        )
        .join("") || `<li class="muted">No tasks yet.</li>`;

    const velEl = document.getElementById("weeklyVelocityBars");
    if (velEl) {
      velEl.innerHTML = state.weeklyVelocity
        .map((v) => {
          const pct = Math.min(100, Math.round((Number(v.hrs) / 6) * 100));
          return `
            <div class="subj-bar-item">
              <div class="subj-bar-head">
                <span>${escapeHtml(v.day)}</span>
                <span>${Number(v.hrs).toFixed(1)} hrs</span>
              </div>
              <div class="subj-bar-track">
                <div class="subj-bar-fill" style="width:${pct}%"></div>
              </div>
            </div>`;
        })
        .join("");
    }

    const totalHrsPill = document.getElementById("weeklyTotalHoursPill");
    if (totalHrsPill) totalHrsPill.textContent = `${weeklyHrs.toFixed(1)} hrs / wk`;

    const streakEl = document.getElementById("analyticsStreakVal");
    if (streakEl) streakEl.textContent = `${state.streakDays || 12} Days`;
    document.getElementById("analyticsFlashcardCount").textContent = `${state.flashcards.length} Cards`;
    document.getElementById("analyticsQuizBest").textContent = `${state.quizBestScore} / ${QUIZ_QUESTIONS.length}`;
    document.getElementById("analyticsExamCount").textContent = `${state.exams.length} Exams`;
  }
  /* =========================================================
     StudySphere — Complete Academic Command Center Logic
     PART 3 OF 6: Tasks, Timetable, Syllabus, Materials, Exams & Revision
     ========================================================= */

  function renderTasks() {
    const filter = document.getElementById("taskFilterSelect")?.value || "all";
    const listEl = document.getElementById("fullTaskList");
    if (!listEl) return;

    const filtered = state.tasks.filter((t) => {
      if (filter === "pending") return !t.completed;
      if (filter === "completed") return t.completed;
      return true;
    });

    if (!filtered.length) {
      listEl.innerHTML = `<li class="muted">No tasks match the selected filter.</li>`;
      return;
    }

    listEl.innerHTML = filtered
      .map(
        (t) => `
          <li class="list-item ${t.completed ? "done" : ""}">
            <div class="item-main">
              <strong class="item-title">${escapeHtml(t.title)}</strong>
              <span class="item-meta">
                ${escapeHtml(t.subject)} • ${escapeHtml(t.type || "Study Task")} • ${escapeHtml(t.priority)}${
                  t.dueDate ? ` • Due ${escapeHtml(t.dueDate)}` : ""
                }
              </span>
            </div>
            <div class="item-actions">
              <button type="button" class="mini-btn" data-toggle-task="${t.id}">
                ${t.completed ? "Undo" : "Complete"}
              </button>
              <button type="button" class="mini-btn danger-btn" data-delete-task="${t.id}">
                Delete
              </button>
            </div>
          </li>`
      )
      .join("");
  }

  function renderTimetable() {
    const gridEl = document.getElementById("timetableGrid");
    if (!gridEl) return;

    if (!state.timetable.length) {
      gridEl.innerHTML = `<p class="muted">No timetable slots added yet.</p>`;
      return;
    }

    gridEl.innerHTML = state.timetable
      .map(
        (slot) => `
          <div class="tt-slot-card">
            <div>
              <span class="tt-time-badge">${escapeHtml(slot.time)}</span>
              <div class="tt-subject-title">${escapeHtml(slot.subject)}</div>
            </div>
            <div class="item-actions">
              <button type="button" class="mini-btn danger-btn" data-delete-tt="${slot.id}">Remove</button>
            </div>
          </div>`
      )
      .join("");
  }

  function renderSyllabus() {
    const listEl = document.getElementById("syllabusList");
    if (!listEl) return;

    if (!state.syllabus.length) {
      listEl.innerHTML = `<li class="muted">No syllabus topics added yet.</li>`;
      return;
    }

    listEl.innerHTML = state.syllabus
      .map(
        (s) => `
          <li class="list-item ${s.completed ? "done" : ""}">
            <div class="item-main">
              <strong class="item-title">${escapeHtml(s.topic)}</strong>
              <span class="item-meta">Subject: ${escapeHtml(s.subject)}</span>
            </div>
            <div class="item-actions">
              <button type="button" class="mini-btn" data-toggle-syl="${s.id}">
                ${s.completed ? "Completed" : "Mark Done"}
              </button>
              <button type="button" class="mini-btn danger-btn" data-delete-syl="${s.id}">Delete</button>
            </div>
          </li>`
      )
      .join("");
  }

  function renderMaterials() {
    const listEl = document.getElementById("materialList");
    if (!listEl) return;

    if (!state.materials.length) {
      listEl.innerHTML = `<li class="muted">No study materials saved yet.</li>`;
      return;
    }

    listEl.innerHTML = state.materials
      .map((m) => {
        const safeUrl = /^https?:\/\//i.test(m.url) ? m.url : "#";
        return `
          <li class="list-item">
            <div class="item-main">
              <strong>${escapeHtml(m.title)}</strong>
              <a class="item-link" href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener noreferrer">
                ${escapeHtml(m.url)}
              </a>
            </div>
            <div class="item-actions">
              <button type="button" class="mini-btn danger-btn" data-delete-mat="${m.id}">Delete</button>
            </div>
          </li>`;
      })
      .join("");
  }

  function renderExams() {
    const listEl = document.getElementById("examList");
    if (!listEl) return;

    if (!state.exams.length) {
      listEl.innerHTML = `<li class="muted">No exams scheduled yet.</li>`;
      return;
    }

    listEl.innerHTML = state.exams
      .map((ex) => {
        const daysLeft = daysUntilDate(ex.date);
        return `
          <li class="list-item">
            <div class="item-main">
              <strong>${escapeHtml(ex.subject)}</strong>
              <span class="item-meta">Exam Date: ${escapeHtml(ex.date)}</span>
            </div>
            <div class="item-actions">
              <span class="badge-soft">${daysLeft} days left</span>
              <button type="button" class="mini-btn danger-btn" data-delete-exam="${ex.id}">Delete</button>
            </div>
          </li>`;
      })
      .join("");
  }

  function renderRevisions() {
    const listEl = document.getElementById("revisionList");
    if (!listEl) return;

    if (!state.revisions.length) {
      listEl.innerHTML = `<li class="muted">No spaced revision cycles scheduled.</li>`;
      return;
    }

    listEl.innerHTML = state.revisions
      .map(
        (r) => `
          <li class="list-item ${r.done ? "done" : ""}">
            <div class="item-main">
              <strong class="item-title">${escapeHtml(r.topic)}</strong>
              <span class="item-meta">Cycle: ${escapeHtml(r.cycle)}</span>
            </div>
            <div class="item-actions">
              <button type="button" class="mini-btn" data-toggle-rev="${r.id}">
                ${r.done ? "Reviewed" : "Mark Reviewed"}
              </button>
              <button type="button" class="mini-btn danger-btn" data-delete-rev="${r.id}">Delete</button>
            </div>
          </li>`
      )
      .join("");
  }
  /* =========================================================
     StudySphere — Complete Academic Command Center Logic
     PART 4 OF 6: Flashcards, Quiz, Timer, GPA & Render All
     ========================================================= */

  function renderFlashcard() {
    const textEl = document.getElementById("flashcardText");
    const tagEl = document.getElementById("flashcardTag");
    const counterEl = document.getElementById("flashcardCounter");
    if (!textEl || !tagEl) return;

    if (!state.flashcards.length) {
      tagEl.textContent = "Empty";
      textEl.textContent = "Add a flashcard on the right to begin active recall.";
      if (counterEl) counterEl.textContent = "0 / 0";
      return;
    }

    flashcardIdx = ((flashcardIdx % state.flashcards.length) + state.flashcards.length) % state.flashcards.length;
    const card = state.flashcards[flashcardIdx];
    tagEl.textContent = flashcardFlipped ? "Answer" : "Question";
    textEl.textContent = flashcardFlipped ? card.back : card.front;
    if (counterEl) counterEl.textContent = `${flashcardIdx + 1} / ${state.flashcards.length}`;
  }

  function renderQuiz() {
    const container = document.getElementById("quizContainer");
    const badge = document.getElementById("quizScoreBadge");
    if (!container) return;
    if (badge) badge.textContent = `Score: ${quizScore} / ${QUIZ_QUESTIONS.length}`;

    if (quizIdx >= QUIZ_QUESTIONS.length) {
      if (quizScore > state.quizBestScore) {
        state.quizBestScore = quizScore;
        saveState();
      }
      container.innerHTML = `
        <div class="quiz-question-card">
          <h4>Mock Test Completed!</h4>
          <p class="mt-1">Final Score: <strong>${quizScore} / ${QUIZ_QUESTIONS.length}</strong> (Best: ${state.quizBestScore})</p>
          <button type="button" class="btn-primary mt-3" id="restartQuizBtn">Retry Mock Test</button>
        </div>`;
      document.getElementById("restartQuizBtn")?.addEventListener("click", () => {
        quizIdx = 0;
        quizScore = 0;
        renderQuiz();
      });
      return;
    }

    const item = QUIZ_QUESTIONS[quizIdx];
    container.innerHTML = `
      <div class="quiz-question-card">
        <span class="badge-soft">Question ${quizIdx + 1} of ${QUIZ_QUESTIONS.length}</span>
        <h4 class="mt-2">${escapeHtml(item.q)}</h4>
        <div class="quiz-options-grid">
          ${item.options
            .map(
              (opt, idx) =>
                `<button type="button" class="quiz-opt-btn" data-quiz-opt="${idx}">${escapeHtml(opt)}</button>`
            )
            .join("")}
        </div>
      </div>`;

    container.querySelectorAll("[data-quiz-opt]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const chosen = Number(btn.dataset.quizOpt);
        const allBtns = container.querySelectorAll("[data-quiz-opt]");
        allBtns.forEach((b) => (b.disabled = true));

        if (chosen === item.answer) {
          quizScore += 1;
          btn.classList.add("correct");
        } else {
          btn.classList.add("wrong");
          allBtns[item.answer]?.classList.add("correct");
        }
        if (quizScore > state.quizBestScore) {
          state.quizBestScore = quizScore;
          saveState();
        }

        setTimeout(() => {
          quizIdx += 1;
          renderQuiz();
          renderDashboardAndAnalytics();
        }, 700);
      });
    });
  }

  function renderTimerDisplay() {
    const el = document.getElementById("pomodoroDisplay");
    if (!el) return;
    const mins = String(Math.floor(timerSeconds / 60)).padStart(2, "0");
    const secs = String(timerSeconds % 60).padStart(2, "0");
    el.textContent = `${mins}:${secs}`;
  }

  function renderGpa() {
    const sgpa = calculateSgpa();
    const liveEl = document.getElementById("liveGpaResult");
    if (liveEl) liveEl.textContent = `SGPA: ${sgpa}`;

    const listEl = document.getElementById("gpaCourseList");
    if (!listEl) return;

    if (!state.gpaCourses.length) {
      listEl.innerHTML = `<li class="muted">No credit courses added yet.</li>`;
      return;
    }

    listEl.innerHTML = state.gpaCourses
      .map(
        (c) => `
          <li class="list-item">
            <div class="item-main">
              <strong>${escapeHtml(c.subject)}</strong>
              <span class="item-meta">Credits: ${escapeHtml(c.credits)} • Grade Point: ${escapeHtml(c.grade)}</span>
            </div>
            <button type="button" class="mini-btn danger-btn" data-delete-gpa="${c.id}">Remove</button>
          </li>`
      )
      .join("");
  }

  function renderAll() {
    renderDashboardAndAnalytics();
    renderTasks();
    renderTimetable();
    renderSyllabus();
    renderMaterials();
    renderExams();
    renderRevisions();
    renderFlashcard();
    renderQuiz();
    renderTimerDisplay();
    renderGpa();
    renderGlobalSearch();
  }
  /* =========================================================
     StudySphere — Complete Academic Command Center Logic
     PART 5 OF 6: AI Assistant & Student Auth Modal
     ========================================================= */

  function appendAiMessage(text, sender = "bot") {
    const log = document.getElementById("aiChatLog");
    if (!log) return;
    const div = document.createElement("div");
    div.className = `ai-msg ${sender}`;
    div.textContent = text;
    log.appendChild(div);
    log.scrollTop = log.scrollHeight;
  }

  function buildStudyAssistantReply(prompt) {
    const lower = prompt.toLowerCase();
    const pendingCount = state.tasks.filter((t) => !t.completed).length;
    const sgpa = calculateSgpa();

    if (lower.includes("7-day") || lower.includes("revision") || lower.includes("exam")) {
      return `7-Day Exam Revision Blueprint (Current SGPA: ${sgpa}, Pending Tasks: ${pendingCount}): Days 1-2 cover high-weightage core units & past papers; Days 3-4 focus on problem sets, diagrams & lab concepts; Days 5-6 run active recall flashcards + spaced revision; Day 7 is full mock simulation and formula recap.`;
    }
    if (lower.includes("pomodoro") || lower.includes("focus") || lower.includes("distraction")) {
      return `Use 25-minute deep focus blocks with a 5-minute break, and take a 20-minute reset after every 4 cycles. Keep your phone on Do Not Disturb and pick one specific output per block before pressing Start.`;
    }
    if (lower.includes("gpa") || lower.includes("sgpa") || lower.includes("marks")) {
      return `Your current credit-weighted SGPA is ${sgpa}. Prioritize high-credit subjects (3-4+ credits) first, as a 1-grade-point improvement there moves your overall SGPA noticeably more than smaller electives.`;
    }
    return `Focus on your ${pendingCount} pending task${pendingCount === 1 ? "" : "s"} first: pair one 25-minute Pomodoro sprint with 10 minutes of active recall flashcards, then tick off completed syllabus units so your mastery bar stays steady.`;
  }

  let authMode = "login";

  function openAuthModal() {
    const modal = document.getElementById("authModal");
    if (modal) modal.classList.remove("hidden");
    refreshAuthUI();
  }

  function closeAuthModal() {
    const modal = document.getElementById("authModal");
    if (modal) modal.classList.add("hidden");
    const err = document.getElementById("authErrorMsg");
    if (err) err.textContent = "";
  }

  function setAuthMode(mode) {
    authMode = mode;
    const isReg = mode === "register";
    document.getElementById("authNameField")?.classList.toggle("hidden", !isReg);
    document.getElementById("authSemesterField")?.classList.toggle("hidden", !isReg);
    document.getElementById("authModalTitle").textContent = isReg ? "Create Student Account" : "Student Login";
    document.getElementById("authSubmitBtn").textContent = isReg ? "Register" : "Login";
    document.getElementById("tabLoginBtn")?.classList.toggle("btn-primary", !isReg);
    document.getElementById("tabRegisterBtn")?.classList.toggle("btn-primary", isReg);
    document.getElementById("authErrorMsg").textContent = "";
  }

  function refreshAuthUI() {
    let session = null;
    try {
      session = JSON.parse(localStorage.getItem(AUTH_KEY) || "null");
    } catch {
      session = null;
    }

    const authBtnLabel = document.getElementById("authBtnLabel");
    const sidebarBadge = document.getElementById("sidebarUserBadge");
    const statusLabel = document.getElementById("authStatusLabel");
    const logoutBtn = document.getElementById("logoutAuthBtn");

    if (session && session.email) {
      const displayName = session.name || session.email;
      if (authBtnLabel) authBtnLabel.textContent = displayName;
      if (sidebarBadge) {
        sidebarBadge.textContent = session.semester ? `${displayName} • ${session.semester}` : displayName;
      }
      if (statusLabel) statusLabel.textContent = `Signed in as ${session.email}`;
      if (logoutBtn) logoutBtn.classList.remove("hidden");
    } else {
      if (authBtnLabel) authBtnLabel.textContent = "Student Login";
      if (sidebarBadge) sidebarBadge.textContent = "Guest Study Mode";
      if (statusLabel) statusLabel.textContent = "Guest Study Mode";
      if (logoutBtn) logoutBtn.classList.add("hidden");
    }

    const activeSection = document.querySelector(".nav-btn.active")?.dataset.section || "dashboard";
    switchSection(activeSection);
  }
  /* =========================================================
     StudySphere — Complete Academic Command Center Logic
     PART 6 OF 6: Event Listeners, Backup/Restore & Init
     ========================================================= */

  function bindEvents() {
    document.getElementById("mobileNavToggle")?.addEventListener("click", (e) => {
      const navMenu = document.getElementById("sidebarNav");
      const expanded = e.currentTarget.getAttribute("aria-expanded") === "true";
      navMenu?.classList.toggle("mobile-collapsed", expanded);
      e.currentTarget.setAttribute("aria-expanded", String(!expanded));
    });

    document.querySelectorAll(".nav-btn").forEach((btn) => {
      btn.addEventListener("click", () => switchSection(btn.dataset.section));
    });

    document.addEventListener("click", (e) => {
      const jumpBtn = e.target.closest("[data-jump]");
      if (jumpBtn) switchSection(jumpBtn.dataset.jump);
    });

    document.getElementById("quickAddTaskFocusBtn")?.addEventListener("click", () => {
      switchSection("tasks");
      setTimeout(() => document.getElementById("taskTitleInput")?.focus(), 40);
    });

    const searchInput = document.getElementById("globalSearchInput");
    const clearSearchBtn = document.getElementById("clearSearchBtn");
    const resetSearchBtn = document.getElementById("resetGlobalSearchBtn");

    searchInput?.addEventListener("input", (e) => {
      searchQuery = e.target.value || "";
      clearSearchBtn?.classList.toggle("hidden", !searchQuery.trim());
      renderGlobalSearch();
    });

    const clearSearch = () => {
      searchQuery = "";
      if (searchInput) searchInput.value = "";
      clearSearchBtn?.classList.add("hidden");
      renderGlobalSearch();
    };

    clearSearchBtn?.addEventListener("click", clearSearch);
    resetSearchBtn?.addEventListener("click", clearSearch);

    document.getElementById("weeklyHeatmapGrid")?.addEventListener("click", (e) => {
      const cell = e.target.closest("[data-hm-idx]");
      if (!cell) return;
      const idx = Number(cell.dataset.hmIdx);
      const current = Number(state.heatmap[idx] || 0);
      state.heatmap[idx] = (current + 1) % 5;
      saveState();
      renderDashboardAndAnalytics();
    });

    document.getElementById("taskForm")?.addEventListener("submit", async (e) => {
      e.preventDefault();
      const titleEl = document.getElementById("taskTitleInput");
      const subjEl = document.getElementById("taskSubjectInput");
      const prioEl = document.getElementById("taskPriorityInput");
      const dueEl = document.getElementById("taskDueDateInput");
      const typeEl = document.getElementById("taskTypeInput");

      const title = titleEl.value.trim();
      const subject = subjEl.value.trim() || "General";
      if (!title) return;

      const newTask = {
        id: `task_${Date.now()}`,
        title,
        subject,
        priority: prioEl.value,
        type: typeEl?.value || "Study Task",
        dueDate: dueEl.value || "",
        completed: false
      };

      state.tasks.unshift(newTask);
      saveState();
      renderAll();
      await createTaskOnServer(newTask);

      titleEl.value = "";
      subjEl.value = "";
      dueEl.value = "";
    });

    document.getElementById("taskFilterSelect")?.addEventListener("change", renderTasks);

    document.addEventListener("click", async (e) => {
      const toggleId = e.target.closest("[data-toggle-task]")?.dataset.toggleTask;
      if (toggleId) {
        const task = state.tasks.find((t) => String(t.id) === String(toggleId));
        if (task) {
          task.completed = !task.completed;
          saveState();
          renderAll();
          await toggleTaskOnServer(task);
        }
        return;
      }

      const deleteId = e.target.closest("[data-delete-task]")?.dataset.deleteTask;
      if (deleteId) {
        state.tasks = state.tasks.filter((t) => String(t.id) !== String(deleteId));
        saveState();
        renderAll();
        await deleteTaskOnServer(deleteId);
      }
    });

    document.getElementById("timetableForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const timeEl = document.getElementById("ttTimeInput");
      const subjEl = document.getElementById("ttSubjectInput");
      if (!timeEl.value.trim() || !subjEl.value.trim()) return;
      state.timetable.push({
        id: `tt_${Date.now()}`,
        time: timeEl.value.trim(),
        subject: subjEl.value.trim()
      });
      saveState();
      renderTimetable();
      timeEl.value = "";
      subjEl.value = "";
    });

    document.getElementById("timetableGrid")?.addEventListener("click", (e) => {
      const id = e.target.closest("[data-delete-tt]")?.dataset.deleteTt;
      if (!id) return;
      state.timetable = state.timetable.filter((s) => s.id !== id);
      saveState();
      renderTimetable();
    });

    document.getElementById("syllabusForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const subjEl = document.getElementById("sylSubjectInput");
      const topicEl = document.getElementById("sylTopicInput");
      if (!subjEl.value.trim() || !topicEl.value.trim()) return;
      state.syllabus.push({
        id: `syl_${Date.now()}`,
        subject: subjEl.value.trim(),
        topic: topicEl.value.trim(),
        completed: false
      });
      saveState();
      renderAll();
      subjEl.value = "";
      topicEl.value = "";
    });

    document.getElementById("syllabusList")?.addEventListener("click", (e) => {
      const toggleId = e.target.closest("[data-toggle-syl]")?.dataset.toggleSyl;
      if (toggleId) {
        const item = state.syllabus.find((s) => s.id === toggleId);
        if (item) {
          item.completed = !item.completed;
          saveState();
          renderAll();
        }
        return;
      }
      const delId = e.target.closest("[data-delete-syl]")?.dataset.deleteSyl;
      if (delId) {
        state.syllabus = state.syllabus.filter((s) => s.id !== delId);
        saveState();
        renderAll();
      }
    });

    document.getElementById("materialForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const titleEl = document.getElementById("matTitleInput");
      const linkEl = document.getElementById("matLinkInput");
      if (!titleEl.value.trim() || !linkEl.value.trim()) return;
      state.materials.unshift({
        id: `mat_${Date.now()}`,
        title: titleEl.value.trim(),
        url: linkEl.value.trim()
      });
      saveState();
      renderMaterials();
      titleEl.value = "";
      linkEl.value = "";
    });

    document.getElementById("materialList")?.addEventListener("click", (e) => {
      const delId = e.target.closest("[data-delete-mat]")?.dataset.deleteMat;
      if (!delId) return;
      state.materials = state.materials.filter((m) => m.id !== delId);
      saveState();
      renderMaterials();
    });

    document.getElementById("examForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const subjEl = document.getElementById("examSubjectInput");
      const dateEl = document.getElementById("examDateInput");
      if (!subjEl.value.trim() || !dateEl.value) return;
      state.exams.push({
        id: `ex_${Date.now()}`,
        subject: subjEl.value.trim(),
        date: dateEl.value
      });
      saveState();
      renderAll();
      subjEl.value = "";
      dateEl.value = "";
    });

    document.getElementById("examList")?.addEventListener("click", (e) => {
      const delId = e.target.closest("[data-delete-exam]")?.dataset.deleteExam;
      if (!delId) return;
      state.exams = state.exams.filter((ex) => ex.id !== delId);
      saveState();
      renderAll();
    });

    document.getElementById("revisionForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const topicEl = document.getElementById("revTopicInput");
      const cycleEl = document.getElementById("revCycleInput");
      if (!topicEl.value.trim()) return;
      state.revisions.unshift({
        id: `rev_${Date.now()}`,
        topic: topicEl.value.trim(),
        cycle: cycleEl.value,
        done: false
      });
      saveState();
      renderRevisions();
      topicEl.value = "";
    });

    document.getElementById("revisionList")?.addEventListener("click", (e) => {
      const toggleId = e.target.closest("[data-toggle-rev]")?.dataset.toggleRev;
      if (toggleId) {
        const rev = state.revisions.find((r) => r.id === toggleId);
        if (rev) {
          rev.done = !rev.done;
          saveState();
          renderRevisions();
        }
        return;
      }
      const delId = e.target.closest("[data-delete-rev]")?.dataset.deleteRev;
      if (delId) {
        state.revisions = state.revisions.filter((r) => r.id !== delId);
        saveState();
        renderRevisions();
      }
    });

    const flipCardAction = () => {
      if (!state.flashcards.length) return;
      flashcardFlipped = !flashcardFlipped;
      renderFlashcard();
    };

    const flashcardBox = document.getElementById("flashcardBox");
    flashcardBox?.addEventListener("click", flipCardAction);
    flashcardBox?.addEventListener("keydown", (e) => {
      if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        flipCardAction();
      }
    });

    document.getElementById("nextFlashcardBtn")?.addEventListener("click", () => {
      if (!state.flashcards.length) return;
      flashcardIdx = (flashcardIdx + 1) % state.flashcards.length;
      flashcardFlipped = false;
      renderFlashcard();
    });

    document.getElementById("flashcardForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const frontEl = document.getElementById("fcFrontInput");
      const backEl = document.getElementById("fcBackInput");
      if (!frontEl.value.trim() || !backEl.value.trim()) return;
      state.flashcards.push({ front: frontEl.value.trim(), back: backEl.value.trim() });
      flashcardIdx = state.flashcards.length - 1;
      flashcardFlipped = false;
      saveState();
      renderAll();
      frontEl.value = "";
      backEl.value = "";
    });

    document.getElementById("startTimerBtn")?.addEventListener("click", () => {
      if (timerInterval) return;
      timerInterval = setInterval(() => {
        if (timerSeconds > 0) {
          timerSeconds -= 1;
          renderTimerDisplay();
        } else {
          clearInterval(timerInterval);
          timerInterval = null;
          state.focusMinutes += 25;
          timerSeconds = 25 * 60;
          saveState();
          renderAll();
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
      renderTimerDisplay();
    });

    document.getElementById("gpaForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const subjEl = document.getElementById("gpaSubjectInput");
      const credEl = document.getElementById("gpaCreditsInput");
      const gradeEl = document.getElementById("gpaGradeInput");
      if (!subjEl.value.trim()) return;

      state.gpaCourses.push({
        id: `gpa_${Date.now()}`,
        subject: subjEl.value.trim(),
        credits: Number(credEl.value) || 3,
        grade: Number(gradeEl.value) || 8
      });
      saveState();
      renderAll();
      subjEl.value = "";
    });

    document.getElementById("gpaCourseList")?.addEventListener("click", (e) => {
      const delId = e.target.closest("[data-delete-gpa]")?.dataset.deleteGpa;
      if (!delId) return;
      state.gpaCourses = state.gpaCourses.filter((c) => c.id !== delId);
      saveState();
      renderAll();
    });

    document.getElementById("aiChatForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const input = document.getElementById("aiPromptInput");
      const prompt = input.value.trim();
      if (!prompt) return;
      appendAiMessage(prompt, "user");
      input.value = "";
      const reply = buildStudyAssistantReply(prompt);
      setTimeout(() => appendAiMessage(reply, "bot"), 180);
    });

    document.getElementById("exportJsonBtn")?.addEventListener("click", () => {
      const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `studysphere-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    });

    document.getElementById("importJsonInput")?.addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(String(reader.result || "{}"));
          state = { ...cloneDefaultState(), ...parsed };
          saveState();
          renderAll();
        } catch {
          alert("Invalid JSON backup file.");
        }
      };
      reader.readAsText(file);
      e.target.value = "";
    });

    document.getElementById("resetDemoDataBtn")?.addEventListener("click", () => {
      state = cloneDefaultState();
      quizIdx = 0;
      quizScore = 0;
      flashcardIdx = 0;
      flashcardFlipped = false;
      saveState();
      renderAll();
    });

    document.getElementById("authBtn")?.addEventListener("click", openAuthModal);
    document.getElementById("closeAuthModalBtn")?.addEventListener("click", closeAuthModal);
    document.getElementById("authModal")?.addEventListener("click", (e) => {
      if (e.target.id === "authModal") closeAuthModal();
    });
    document.getElementById("tabLoginBtn")?.addEventListener("click", () => setAuthMode("login"));
    document.getElementById("tabRegisterBtn")?.addEventListener("click", () => setAuthMode("register"));

    document.getElementById("logoutAuthBtn")?.addEventListener("click", () => {
      localStorage.removeItem(AUTH_KEY);
      refreshAuthUI();
      closeAuthModal();
    });

    document.getElementById("authForm")?.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = document.getElementById("authNameInput")?.value.trim() || "";
      const email = document.getElementById("authEmailInput")?.value.trim() || "";
      const password = document.getElementById("authPasswordInput")?.value || "";
      const semester = document.getElementById("authSemesterInput")?.value.trim() || "";
      const errEl = document.getElementById("authErrorMsg");

      if (password.length < 4) {
        if (errEl) errEl.textContent = "Password must be at least 4 characters.";
        return;
      }

      const existingName = name || (email.includes("@") ? email.split("@")[0] : "Student");
      localStorage.setItem(
        AUTH_KEY,
        JSON.stringify({
          mode: authMode,
          name: existingName,
          email,
          semester
        })
      );

      refreshAuthUI();
      closeAuthModal();
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    const datePill = document.getElementById("todayDatePill");
    if (datePill) datePill.textContent = formatDisplayDate();

    bindEvents();
    refreshAuthUI();
    renderAll();
    syncTasksFromServer();
  });
})();