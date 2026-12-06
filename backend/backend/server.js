require("dotenv").config();
const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json({ limit: "5mb" }));

const VALID_CHAPTER_STATUSES = ["Not Started", "In Progress", "Completed"];
const VALID_DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday"
];

// ===== Fallback Store (runs if MongoDB URI is missing or unreachable) =====
const memoryStore = {
  tasks: [],
  reminders: [],
  notes: [],
  assignments: [],
  attendance: [],
  courses: [],
  syllabus: [],
  timetable: [],
  materials: [],
  exams: [],
  revisions: [],
  profile: {
    displayName: "Student",
    dailyGoalMinutes: 120,
    weeklyGoalMinutes: 600,
    examName: "",
    examDate: "",
    language: "en",
    darkMode: true
  }
};

let dbConnected = false;

// ===== Mongoose Schemas =====
const taskSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    subject: { type: String, default: "General", trim: true },
    day: { type: String, default: "Monday", trim: true },
    priority: { type: String, default: "Medium", trim: true },
    dueDate: { type: String, default: "" },
    duration: { type: Number, default: 30, min: 0 },
    status: { type: String, default: "pending" },
    completed: { type: Boolean, default: false }
  },
  { timestamps: true }
);

const reminderSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    date: { type: String, required: true, trim: true },
    active: { type: Boolean, default: true }
  },
  { timestamps: true }
);

const noteSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    subject: { type: String, default: "General", trim: true },
    content: { type: String, required: true }
  },
  { timestamps: true }
);

const assignmentSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    subject: { type: String, default: "General", trim: true },
    dueDate: { type: String, default: "" },
    completed: { type: Boolean, default: false }
  },
  { timestamps: true }
);

const attendanceSchema = new mongoose.Schema(
  {
    subject: { type: String, required: true, trim: true },
    attended: { type: Number, required: true, min: 0 },
    total: { type: Number, required: true, min: 1 }
  },
  { timestamps: true }
);

const courseSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    credits: { type: Number, required: true, min: 0.5 },
    grade: { type: Number, required: true, min: 0, max: 10 }
  },
  { timestamps: true }
);

// Feature 18: Syllabus Tracker
const chapterSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true },
  status: {
    type: String,
    enum: VALID_CHAPTER_STATUSES,
    default: "Not Started"
  }
});

const syllabusSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    description: { type: String, default: "", trim: true },
    chapters: { type: [chapterSchema], default: [] }
  },
  { timestamps: true }
);

// Feature 19: Study Timetable
const timetableSlotSchema = new mongoose.Schema(
  {
    day: { type: String, required: true, trim: true },
    subject: { type: String, required: true, trim: true },
    startTime: { type: String, required: true, trim: true },
    endTime: { type: String, required: true, trim: true },
    location: { type: String, default: "", trim: true }
  },
  { timestamps: true }
);

// Feature 20: Study Material Library
const materialSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    subject: { type: String, default: "General", trim: true },
    type: { type: String, default: "PDF", trim: true },
    locationOrNote: { type: String, default: "", trim: true }
  },
  { timestamps: true }
);

// Feature 21: Exam Preparation Planner
const examStepSchema = new mongoose.Schema({
  label: { type: String, required: true, trim: true },
  done: { type: Boolean, default: false }
});

const examPlanSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    subject: { type: String, required: true, trim: true },
    examDate: { type: String, default: "", trim: true },
    steps: { type: [examStepSchema], default: [] }
  },
  { timestamps: true }
);

// Feature 22: Revision Scheduler
const revisionSessionSchema = new mongoose.Schema({
  offsetDays: { type: Number, required: true },
  scheduledDate: { type: String, required: true },
  completed: { type: Boolean, default: false }
});

const revisionPlanSchema = new mongoose.Schema(
  {
    topic: { type: String, required: true, trim: true },
    subject: { type: String, default: "General", trim: true },
    baseDate: { type: String, required: true, trim: true },
    sessions: { type: [revisionSessionSchema], default: [] }
  },
  { timestamps: true }
);

const profileSchema = new mongoose.Schema(
  {
    displayName: { type: String, default: "Student", trim: true },
    dailyGoalMinutes: { type: Number, default: 120, min: 0 },
    weeklyGoalMinutes: { type: Number, default: 600, min: 0 },
    examName: { type: String, default: "", trim: true },
    examDate: { type: String, default: "", trim: true },
    language: { type: String, default: "en" },
    darkMode: { type: Boolean, default: true }
  },
  { timestamps: true }
);

const Task = mongoose.model("Task", taskSchema);
const Reminder = mongoose.model("Reminder", reminderSchema);
const Note = mongoose.model("Note", noteSchema);
const Assignment = mongoose.model("Assignment", assignmentSchema);
const Attendance = mongoose.model("Attendance", attendanceSchema);
const Course = mongoose.model("Course", courseSchema);
const Syllabus = mongoose.model("Syllabus", syllabusSchema);
const TimetableSlot = mongoose.model("TimetableSlot", timetableSlotSchema);
const Material = mongoose.model("Material", materialSchema);
const ExamPlan = mongoose.model("ExamPlan", examPlanSchema);
const RevisionPlan = mongoose.model("RevisionPlan", revisionPlanSchema);
const Profile = mongoose.model("Profile", profileSchema);

// ===== Helper Functions =====
function normalizeChapterStatus(ch) {
  if (VALID_CHAPTER_STATUSES.includes(ch.status)) return ch.status;
  if (ch.completed) return "Completed";
  return "Not Started";
}

function normalizeId(doc) {
  if (!doc) return doc;
  const obj = typeof doc.toObject === "function" ? doc.toObject() : { ...doc };
  obj.id = obj._id ? String(obj._id) : obj.id;
  if (Array.isArray(obj.chapters)) {
    obj.chapters = obj.chapters.map((ch, idx) => ({
      ...ch,
      id: ch._id ? String(ch._id) : ch.id || `ch_${idx}`,
      status: normalizeChapterStatus(ch)
    }));
  }
  if (Array.isArray(obj.steps)) {
    obj.steps = obj.steps.map((st, idx) => ({
      ...st,
      id: st._id ? String(st._id) : st.id || `step_${idx}`
    }));
  }
  if (Array.isArray(obj.sessions)) {
    obj.sessions = obj.sessions.map((se, idx) => ({
      ...se,
      id: se._id ? String(se._id) : se.id || `sess_${idx}`
    }));
  }
  return obj;
}

function addDaysIso(baseDateStr, daysToAdd) {
  const parts = String(baseDateStr || "").split("-").map(Number);
  const dt =
    parts.length === 3 && !parts.some(Number.isNaN)
      ? new Date(parts[0], parts[1] - 1, parts[2])
      : new Date();
  dt.setDate(dt.getDate() + Number(daysToAdd || 0));
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, "0");
  const d = String(dt.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function calcSyllabusMetrics(subjects) {
  let totalChapters = 0;
  let completedChapters = 0;

  const enriched = subjects.map((raw) => {
    const sub = normalizeId(raw);
    const chapters = sub.chapters || [];
    const subTotal = chapters.length;
    const subDone = chapters.filter((c) => c.status === "Completed").length;
    const subPercent = subTotal === 0 ? 0 : Math.round((subDone / subTotal) * 100);

    totalChapters += subTotal;
    completedChapters += subDone;

    return {
      ...sub,
      totalChapters: subTotal,
      completedChapters: subDone,
      progressPercent: subPercent
    };
  });

  const overallPercent =
    totalChapters === 0 ? 0 : Math.round((completedChapters / totalChapters) * 100);

  return {
    subjects: enriched,
    totalSubjects: enriched.length,
    totalChapters,
    completedChapters,
    overallPercent
  };
}

function calcGpa(courses) {
  let totalCredits = 0;
  let weightedPoints = 0;
  courses.forEach((c) => {
    const cr = Number(c.credits) || 0;
    const gr = Number(c.grade) || 0;
    totalCredits += cr;
    weightedPoints += cr * gr;
  });
  return totalCredits === 0 ? 0 : Number((weightedPoints / totalCredits).toFixed(2));
}

function computeStreak(tasks) {
  const completedDates = new Set(
    tasks
      .filter((t) => t.completed || t.status === "completed")
      .map((t) => t.dueDate || (t.updatedAt ? new Date(t.updatedAt).toISOString().slice(0, 10) : ""))
      .filter(Boolean)
  );

  let streak = 0;
  const cursor = new Date();
  for (let i = 0; i < 365; i++) {
    const key = cursor.toISOString().slice(0, 10);
    if (completedDates.has(key)) {
      streak += 1;
      cursor.setDate(cursor.getDate() - 1);
    } else if (i === 0) {
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }
  return streak;
}

async function getAllCollections() {
  if (dbConnected) {
    const [
      tasks,
      reminders,
      notes,
      assignments,
      attendance,
      courses,
      syllabus,
      timetable,
      materials,
      exams,
      revisions,
      profiles
    ] = await Promise.all([
      Task.find().sort({ createdAt: -1 }),
      Reminder.find().sort({ createdAt: -1 }),
      Note.find().sort({ createdAt: -1 }),
      Assignment.find().sort({ createdAt: -1 }),
      Attendance.find().sort({ createdAt: -1 }),
      Course.find().sort({ createdAt: -1 }),
      Syllabus.find().sort({ createdAt: 1 }),
      TimetableSlot.find().sort({ createdAt: 1 }),
      Material.find().sort({ createdAt: -1 }),
      ExamPlan.find().sort({ createdAt: -1 }),
      RevisionPlan.find().sort({ createdAt: -1 }),
      Profile.find().limit(1)
    ]);

    return {
      tasks: tasks.map(normalizeId),
      reminders: reminders.map(normalizeId),
      notes: notes.map(normalizeId),
      assignments: assignments.map(normalizeId),
      attendance: attendance.map(normalizeId),
      courses: courses.map(normalizeId),
      syllabus: syllabus.map(normalizeId),
      timetable: timetable.map(normalizeId),
      materials: materials.map(normalizeId),
      exams: exams.map(normalizeId),
      revisions: revisions.map(normalizeId),
      profile: profiles[0] ? normalizeId(profiles[0]) : { ...memoryStore.profile }
    };
  }

  return {
    tasks: [...memoryStore.tasks],
    reminders: [...memoryStore.reminders],
    notes: [...memoryStore.notes],
    assignments: [...memoryStore.assignments],
    attendance: [...memoryStore.attendance],
    courses: [...memoryStore.courses],
    syllabus: [...memoryStore.syllabus],
    timetable: [...memoryStore.timetable],
    materials: [...memoryStore.materials],
    exams: [...memoryStore.exams],
    revisions: [...memoryStore.revisions],
    profile: { ...memoryStore.profile }
  };
}

// ===== Health & Dashboard =====
app.get("/api/health", (req, res) => {
  res.json({
    status: "ok",
    database: dbConnected ? "mongodb" : "memory-fallback",
    timestamp: new Date().toISOString()
  });
});

app.get("/api/dashboard", async (req, res) => {
  try {
    const data = await getAllCollections();
    const totalTasks = data.tasks.length;
    const completedTasksList = data.tasks.filter((t) => t.completed || t.status === "completed");
    const completedTasks = completedTasksList.length;
    const studyMinutes = completedTasksList.reduce((sum, t) => sum + (Number(t.duration) || 0), 0);
    const syllabusStats = calcSyllabusMetrics(data.syllabus);
    const activeReminders = data.reminders.filter((r) => r.active !== false).length;
    const pendingAssignments = data.assignments.filter((a) => !a.completed).length;
    const gpa = calcGpa(data.courses);
    const streak = computeStreak(data.tasks);
    const dailyGoal = Number(data.profile.dailyGoalMinutes) || 120;
    const weeklyGoal = Number(data.profile.weeklyGoalMinutes) || 600;

    const dueRevisions = data.revisions.filter(
      (rev) => Array.isArray(rev.sessions) && rev.sessions.some((s) => !s.completed)
    ).length;

    res.json({
      profile: data.profile,
      summary: {
        tasksCompleted: completedTasks,
        totalTasks,
        pendingTasks: totalTasks - completedTasks,
        completionRate: totalTasks === 0 ? 0 : Math.round((completedTasks / totalTasks) * 100),
        studyMinutes,
        dailyGoalMinutes: dailyGoal,
        dailyGoalPercent: Math.min(100, Math.round((studyMinutes / dailyGoal) * 100)),
        weeklyGoalMinutes: weeklyGoal,
        weeklyGoalPercent: Math.min(100, Math.round((studyMinutes / weeklyGoal) * 100)),
        studyStreak: streak,
        activeReminders,
        notesCount: data.notes.length,
        pendingAssignments,
        gpa,
        syllabusPercent: syllabusStats.overallPercent,
        syllabusChaptersCompleted: syllabusStats.completedChapters,
        syllabusChaptersTotal: syllabusStats.totalChapters,
        timetableSlotsCount: data.timetable.length,
        materialsCount: data.materials.length,
        examsCount: data.exams.length,
        dueRevisionsCount: dueRevisions
      },
      syllabus: syllabusStats,
      upcomingTasks: data.tasks.filter((t) => !t.completed && t.status !== "completed").slice(0, 6),
      reminders: data.reminders
    });
  } catch (err) {
    res.status(500).json({ error: "Failed to load dashboard data", details: err.message });
  }
});

// ===== Tasks CRUD =====
app.get("/api/tasks", async (req, res) => {
  try {
    if (dbConnected) return res.json((await Task.find().sort({ createdAt: -1 })).map(normalizeId));
    res.json(memoryStore.tasks);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/tasks", async (req, res) => {
  try {
    const title = String(req.body.title || "").trim();
    if (!title) return res.status(400).json({ error: "Task title is required" });

    const payload = {
      title,
      subject: String(req.body.subject || "General").trim(),
      day: String(req.body.day || "Monday").trim(),
      priority: String(req.body.priority || "Medium").trim(),
      dueDate: String(req.body.dueDate || "").trim(),
      duration: Math.max(0, Number(req.body.duration) || 30),
      status: req.body.status || (req.body.completed ? "completed" : "pending"),
      completed: Boolean(req.body.completed || req.body.status === "completed")
    };

    if (dbConnected) return res.status(201).json(normalizeId(await Task.create(payload)));
    const item = { id: `task_${Date.now()}`, ...payload };
    memoryStore.tasks.unshift(item);
    res.status(201).json(item);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put("/api/tasks/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const updates = { ...req.body };
    if (typeof updates.completed === "boolean" && !updates.status) {
      updates.status = updates.completed ? "completed" : "pending";
    }
    if (updates.status === "completed") updates.completed = true;
    if (updates.status && updates.status !== "completed") updates.completed = false;

    if (dbConnected && mongoose.Types.ObjectId.isValid(id)) {
      const updated = await Task.findByIdAndUpdate(id, updates, { new: true });
      if (!updated) return res.status(404).json({ error: "Task not found" });
      return res.json(normalizeId(updated));
    }
    const idx = memoryStore.tasks.findIndex((t) => t.id === id || t._id === id);
    if (idx === -1) return res.status(404).json({ error: "Task not found" });
    memoryStore.tasks[idx] = { ...memoryStore.tasks[idx], ...updates };
    res.json(memoryStore.tasks[idx]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete("/api/tasks/:id", async (req, res) => {
  try {
    const { id } = req.params;
    if (dbConnected && mongoose.Types.ObjectId.isValid(id)) {
      await Task.findByIdAndDelete(id);
      return res.json({ deleted: true, id });
    }
    memoryStore.tasks = memoryStore.tasks.filter((t) => t.id !== id && t._id !== id);
    res.json({ deleted: true, id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
// ===== Reminders, Notes, Assignments, Attendance, Courses =====
app.get("/api/reminders", async (req, res) => {
  if (dbConnected) return res.json((await Reminder.find().sort({ createdAt: -1 })).map(normalizeId));
  res.json(memoryStore.reminders);
});

app.post("/api/reminders", async (req, res) => {
  const title = String(req.body.title || "").trim();
  const date = String(req.body.date || "").trim();
  if (!title || !date) return res.status(400).json({ error: "Title and date are required" });
  const payload = { title, date, active: req.body.active !== false };
  if (dbConnected) return res.status(201).json(normalizeId(await Reminder.create(payload)));
  const item = { id: `rem_${Date.now()}`, ...payload };
  memoryStore.reminders.unshift(item);
  res.status(201).json(item);
});

app.get("/api/notes", async (req, res) => {
  if (dbConnected) return res.json((await Note.find().sort({ createdAt: -1 })).map(normalizeId));
  res.json(memoryStore.notes);
});

app.post("/api/notes", async (req, res) => {
  const title = String(req.body.title || "").trim();
  const content = String(req.body.content || "").trim();
  if (!title || !content) return res.status(400).json({ error: "Title and content are required" });
  const payload = { title, subject: String(req.body.subject || "General").trim(), content };
  if (dbConnected) return res.status(201).json(normalizeId(await Note.create(payload)));
  const item = { id: `note_${Date.now()}`, ...payload };
  memoryStore.notes.unshift(item);
  res.status(201).json(item);
});

app.get("/api/assignments", async (req, res) => {
  if (dbConnected) return res.json((await Assignment.find().sort({ createdAt: -1 })).map(normalizeId));
  res.json(memoryStore.assignments);
});

app.post("/api/assignments", async (req, res) => {
  const title = String(req.body.title || "").trim();
  if (!title) return res.status(400).json({ error: "Assignment title is required" });
  const payload = {
    title,
    subject: String(req.body.subject || "General").trim(),
    dueDate: String(req.body.dueDate || "").trim(),
    completed: Boolean(req.body.completed)
  };
  if (dbConnected) return res.status(201).json(normalizeId(await Assignment.create(payload)));
  const item = { id: `assign_${Date.now()}`, ...payload };
  memoryStore.assignments.unshift(item);
  res.status(201).json(item);
});

app.get("/api/attendance", async (req, res) => {
  if (dbConnected) return res.json((await Attendance.find().sort({ createdAt: -1 })).map(normalizeId));
  res.json(memoryStore.attendance);
});

app.post("/api/attendance", async (req, res) => {
  const subject = String(req.body.subject || "").trim();
  const attended = Number(req.body.attended);
  const total = Number(req.body.total);
  if (!subject || Number.isNaN(attended) || Number.isNaN(total) || total <= 0 || attended < 0 || attended > total) {
    return res.status(400).json({ error: "Invalid attendance values" });
  }
  const payload = { subject, attended, total };
  if (dbConnected) return res.status(201).json(normalizeId(await Attendance.create(payload)));
  const item = { id: `att_${Date.now()}`, ...payload };
  memoryStore.attendance.unshift(item);
  res.status(201).json(item);
});

app.get("/api/courses", async (req, res) => {
  if (dbConnected) return res.json((await Course.find().sort({ createdAt: -1 })).map(normalizeId));
  res.json(memoryStore.courses);
});

app.post("/api/courses", async (req, res) => {
  const name = String(req.body.name || "").trim();
  const credits = Number(req.body.credits);
  const grade = Number(req.body.grade);
  if (!name || Number.isNaN(credits) || credits <= 0 || Number.isNaN(grade) || grade < 0 || grade > 10) {
    return res.status(400).json({ error: "Invalid course values" });
  }
  const payload = { name, credits, grade };
  if (dbConnected) return res.status(201).json(normalizeId(await Course.create(payload)));
  const item = { id: `crs_${Date.now()}`, ...payload };
  memoryStore.courses.unshift(item);
  res.status(201).json(item);
});

// ===== Feature 18: Subject-wise Syllabus Tracker API =====
app.get("/api/syllabus", async (req, res) => {
  try {
    const q = String(req.query.q || "").trim().toLowerCase();
    const status = String(req.query.status || "all").trim();

    const rawSubjects = dbConnected
      ? (await Syllabus.find().sort({ createdAt: 1 })).map(normalizeId)
      : [...memoryStore.syllabus];

    const stats = calcSyllabusMetrics(rawSubjects);
    const filteredSubjects = stats.subjects
      .map((sub) => {
        const subMatch =
          sub.name.toLowerCase().includes(q) ||
          String(sub.description || "").toLowerCase().includes(q);

        const chapters = (sub.chapters || []).filter((ch) => {
          const textOk = !q || subMatch || String(ch.title || "").toLowerCase().includes(q);
          const statusOk = status === "all" || ch.status === status;
          return textOk && statusOk;
        });

        const show = (subMatch && status === "all") || chapters.length > 0;
        return show ? { ...sub, chapters } : null;
      })
      .filter(Boolean);

    res.json({ ...stats, subjects: filteredSubjects });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/syllabus", async (req, res) => {
  try {
    const name = String(req.body.name || "").trim();
    const description = String(req.body.description || "").trim();
    if (!name) return res.status(400).json({ error: "Subject name is required" });

    if (dbConnected) {
      return res.status(201).json(normalizeId(await Syllabus.create({ name, description, chapters: [] })));
    }
    const item = { id: `sub_${Date.now()}`, name, description, chapters: [] };
    memoryStore.syllabus.push(item);
    res.status(201).json(item);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put("/api/syllabus/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const updates = {};
    if (typeof req.body.name === "string") {
      const trimmed = req.body.name.trim();
      if (!trimmed) return res.status(400).json({ error: "Subject name cannot be blank" });
      updates.name = trimmed;
    }
    if (typeof req.body.description === "string") {
      updates.description = req.body.description.trim();
    }

    if (dbConnected && mongoose.Types.ObjectId.isValid(id)) {
      const updated = await Syllabus.findByIdAndUpdate(id, updates, { new: true });
      if (!updated) return res.status(404).json({ error: "Subject not found" });
      return res.json(normalizeId(updated));
    }
    const idx = memoryStore.syllabus.findIndex((s) => s.id === id || s._id === id);
    if (idx === -1) return res.status(404).json({ error: "Subject not found" });
    memoryStore.syllabus[idx] = { ...memoryStore.syllabus[idx], ...updates };
    res.json(memoryStore.syllabus[idx]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete("/api/syllabus/:id", async (req, res) => {
  try {
    const { id } = req.params;
    if (dbConnected && mongoose.Types.ObjectId.isValid(id)) {
      await Syllabus.findByIdAndDelete(id);
      return res.json({ deleted: true, id });
    }
    memoryStore.syllabus = memoryStore.syllabus.filter((s) => s.id !== id && s._id !== id);
    res.json({ deleted: true, id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/syllabus/:id/chapters", async (req, res) => {
  try {
    const { id } = req.params;
    const title = String(req.body.title || "").trim();
    if (!title) return res.status(400).json({ error: "Chapter title is required" });
    const status = VALID_CHAPTER_STATUSES.includes(req.body.status) ? req.body.status : "Not Started";

    if (dbConnected && mongoose.Types.ObjectId.isValid(id)) {
      const sub = await Syllabus.findById(id);
      if (!sub) return res.status(404).json({ error: "Subject not found" });
      sub.chapters.push({ title, status });
      await sub.save();
      return res.status(201).json(normalizeId(sub));
    }
    const sub = memoryStore.syllabus.find((s) => s.id === id || s._id === id);
    if (!sub) return res.status(404).json({ error: "Subject not found" });
    sub.chapters.push({ id: `ch_${Date.now()}`, title, status });
    res.status(201).json(sub);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put("/api/syllabus/:id/chapters/:chapterId", async (req, res) => {
  try {
    const { id, chapterId } = req.params;

    if (dbConnected && mongoose.Types.ObjectId.isValid(id)) {
      const sub = await Syllabus.findById(id);
      if (!sub) return res.status(404).json({ error: "Subject not found" });
      const ch = sub.chapters.id(chapterId);
      if (!ch) return res.status(404).json({ error: "Chapter not found" });

      if (typeof req.body.title === "string") {
        const trimmed = req.body.title.trim();
        if (!trimmed) return res.status(400).json({ error: "Chapter title cannot be blank" });
        ch.title = trimmed;
      }
      if (VALID_CHAPTER_STATUSES.includes(req.body.status)) {
        ch.status = req.body.status;
      }
      await sub.save();
      return res.json(normalizeId(sub));
    }

    const sub = memoryStore.syllabus.find((s) => s.id === id || s._id === id);
    if (!sub) return res.status(404).json({ error: "Subject not found" });
    const ch = sub.chapters.find((c) => c.id === chapterId || String(c._id) === chapterId);
    if (!ch) return res.status(404).json({ error: "Chapter not found" });

    if (typeof req.body.title === "string") {
      const trimmed = req.body.title.trim();
      if (!trimmed) return res.status(400).json({ error: "Chapter title cannot be blank" });
      ch.title = trimmed;
    }
    if (VALID_CHAPTER_STATUSES.includes(req.body.status)) {
      ch.status = req.body.status;
    }
    res.json(sub);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete("/api/syllabus/:id/chapters/:chapterId", async (req, res) => {
  try {
    const { id, chapterId } = req.params;
    if (dbConnected && mongoose.Types.ObjectId.isValid(id)) {
      const sub = await Syllabus.findById(id);
      if (!sub) return res.status(404).json({ error: "Subject not found" });
      sub.chapters = sub.chapters.filter((c) => String(c._id) !== chapterId);
      await sub.save();
      return res.json(normalizeId(sub));
    }
    const sub = memoryStore.syllabus.find((s) => s.id === id || s._id === id);
    if (!sub) return res.status(404).json({ error: "Subject not found" });
    sub.chapters = sub.chapters.filter((c) => c.id !== chapterId && String(c._id) !== chapterId);
    res.json(sub);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});
// ===== Feature 19: Study Timetable API =====
app.get("/api/timetable", async (req, res) => {
  try {
    const dayFilter = String(req.query.day || "All").trim();
    let list = dbConnected
      ? (await TimetableSlot.find().sort({ startTime: 1 })).map(normalizeId)
      : [...memoryStore.timetable];

    if (dayFilter && dayFilter !== "All") {
      list = list.filter((s) => s.day === dayFilter);
    }
    res.json(list);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/timetable", async (req, res) => {
  try {
    const day = VALID_DAYS.includes(req.body.day) ? req.body.day : "Monday";
    const subject = String(req.body.subject || "").trim();
    const startTime = String(req.body.startTime || "").trim();
    const endTime = String(req.body.endTime || "").trim();
    const location = String(req.body.location || "").trim();

    if (!subject || !startTime || !endTime || endTime <= startTime) {
      return res.status(400).json({ error: "Valid subject, startTime, and endTime (> startTime) are required" });
    }

    const payload = { day, subject, startTime, endTime, location };
    if (dbConnected) return res.status(201).json(normalizeId(await TimetableSlot.create(payload)));

    const item = { id: `tt_${Date.now()}`, ...payload };
    memoryStore.timetable.push(item);
    res.status(201).json(item);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put("/api/timetable/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const updates = {};
    if (VALID_DAYS.includes(req.body.day)) updates.day = req.body.day;
    if (typeof req.body.subject === "string" && req.body.subject.trim()) updates.subject = req.body.subject.trim();
    if (typeof req.body.startTime === "string" && req.body.startTime.trim()) updates.startTime = req.body.startTime.trim();
    if (typeof req.body.endTime === "string" && req.body.endTime.trim()) updates.endTime = req.body.endTime.trim();
    if (typeof req.body.location === "string") updates.location = req.body.location.trim();

    if (dbConnected && mongoose.Types.ObjectId.isValid(id)) {
      const updated = await TimetableSlot.findByIdAndUpdate(id, updates, { new: true });
      if (!updated) return res.status(404).json({ error: "Slot not found" });
      return res.json(normalizeId(updated));
    }
    const idx = memoryStore.timetable.findIndex((s) => s.id === id || s._id === id);
    if (idx === -1) return res.status(404).json({ error: "Slot not found" });
    memoryStore.timetable[idx] = { ...memoryStore.timetable[idx], ...updates };
    res.json(memoryStore.timetable[idx]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete("/api/timetable/:id", async (req, res) => {
  try {
    const { id } = req.params;
    if (dbConnected && mongoose.Types.ObjectId.isValid(id)) {
      await TimetableSlot.findByIdAndDelete(id);
      return res.json({ deleted: true, id });
    }
    memoryStore.timetable = memoryStore.timetable.filter((s) => s.id !== id && s._id !== id);
    res.json({ deleted: true, id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ===== Feature 20: Study Material Library API =====
app.get("/api/materials", async (req, res) => {
  try {
    const q = String(req.query.q || "").trim().toLowerCase();
    const type = String(req.query.type || "All").trim();

    let list = dbConnected
      ? (await Material.find().sort({ createdAt: -1 })).map(normalizeId)
      : [...memoryStore.materials];

    list = list.filter((m) => {
      const typeOk = type === "All" || m.type === type;
      const textOk =
        !q ||
        m.title.toLowerCase().includes(q) ||
        String(m.subject || "").toLowerCase().includes(q) ||
        String(m.locationOrNote || "").toLowerCase().includes(q);
      return typeOk && textOk;
    });

    res.json(list);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/materials", async (req, res) => {
  try {
    const title = String(req.body.title || "").trim();
    if (!title) return res.status(400).json({ error: "Material title is required" });

    const payload = {
      title,
      subject: String(req.body.subject || "General").trim(),
      type: String(req.body.type || "PDF").trim(),
      locationOrNote: String(req.body.locationOrNote || "").trim()
    };

    if (dbConnected) return res.status(201).json(normalizeId(await Material.create(payload)));
    const item = { id: `mat_${Date.now()}`, ...payload };
    memoryStore.materials.unshift(item);
    res.status(201).json(item);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete("/api/materials/:id", async (req, res) => {
  try {
    const { id } = req.params;
    if (dbConnected && mongoose.Types.ObjectId.isValid(id)) {
      await Material.findByIdAndDelete(id);
      return res.json({ deleted: true, id });
    }
    memoryStore.materials = memoryStore.materials.filter((m) => m.id !== id && m._id !== id);
    res.json({ deleted: true, id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ===== Feature 21: Exam Preparation Planner API =====
app.get("/api/exams", async (req, res) => {
  try {
    if (dbConnected) return res.json((await ExamPlan.find().sort({ createdAt: -1 })).map(normalizeId));
    res.json(memoryStore.exams);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/exams", async (req, res) => {
  try {
    const name = String(req.body.name || "").trim();
    const subject = String(req.body.subject || "").trim();
    const examDate = String(req.body.examDate || "").trim();
    if (!name || !subject) return res.status(400).json({ error: "Exam name and subject are required" });

    const rawSteps = Array.isArray(req.body.steps)
      ? req.body.steps
      : String(req.body.topics || "")
          .split(",")
          .map((t) => t.trim())
          .filter(Boolean);

    const steps = (rawSteps.length ? rawSteps : ["Concept Review", "Practice Questions", "Mock Revision"]).map(
      (s) => ({
        label: typeof s === "string" ? s : String(s.label || "").trim(),
        done: Boolean(typeof s === "object" && s.done)
      })
    );

    if (dbConnected) {
      return res.status(201).json(normalizeId(await ExamPlan.create({ name, subject, examDate, steps })));
    }
    const item = {
      id: `exam_${Date.now()}`,
      name,
      subject,
      examDate,
      steps: steps.map((st, idx) => ({ id: `step_${Date.now()}_${idx}`, ...st }))
    };
    memoryStore.exams.unshift(item);
    res.status(201).json(item);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put("/api/exams/:id/steps/:stepId", async (req, res) => {
  try {
    const { id, stepId } = req.params;
    if (dbConnected && mongoose.Types.ObjectId.isValid(id)) {
      const ex = await ExamPlan.findById(id);
      if (!ex) return res.status(404).json({ error: "Exam plan not found" });
      const st = ex.steps.id(stepId);
      if (!st) return res.status(404).json({ error: "Step not found" });
      if (typeof req.body.done === "boolean") st.done = req.body.done;
      await ex.save();
      return res.json(normalizeId(ex));
    }

    const ex = memoryStore.exams.find((item) => item.id === id || item._id === id);
    if (!ex) return res.status(404).json({ error: "Exam plan not found" });
    const st = ex.steps.find((s) => s.id === stepId || String(s._id) === stepId);
    if (!st) return res.status(404).json({ error: "Step not found" });
    if (typeof req.body.done === "boolean") st.done = req.body.done;
    res.json(ex);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete("/api/exams/:id", async (req, res) => {
  try {
    const { id } = req.params;
    if (dbConnected && mongoose.Types.ObjectId.isValid(id)) {
      await ExamPlan.findByIdAndDelete(id);
      return res.json({ deleted: true, id });
    }
    memoryStore.exams = memoryStore.exams.filter((item) => item.id !== id && item._id !== id);
    res.json({ deleted: true, id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ===== Feature 22: Revision Scheduler API =====
app.get("/api/revisions", async (req, res) => {
  try {
    if (dbConnected) return res.json((await RevisionPlan.find().sort({ createdAt: -1 })).map(normalizeId));
    res.json(memoryStore.revisions);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post("/api/revisions", async (req, res) => {
  try {
    const topic = String(req.body.topic || "").trim();
    const subject = String(req.body.subject || "General").trim();
    const baseDate = String(req.body.baseDate || "").trim() || addDaysIso("", 0);
    if (!topic) return res.status(400).json({ error: "Revision topic is required" });

    const offsets = Array.isArray(req.body.intervals)
      ? req.body.intervals.map(Number).filter((n) => !Number.isNaN(n) && n > 0)
      : [1, 3, 7, 14];

    const sessions = (offsets.length ? offsets : [1, 3, 7]).map((offsetDays) => ({
      offsetDays,
      scheduledDate: addDaysIso(baseDate, offsetDays),
      completed: false
    }));

    if (dbConnected) {
      return res.status(201).json(normalizeId(await RevisionPlan.create({ topic, subject, baseDate, sessions })));
    }
    const item = {
      id: `rev_${Date.now()}`,
      topic,
      subject,
      baseDate,
      sessions: sessions.map((se, idx) => ({ id: `sess_${Date.now()}_${idx}`, ...se }))
    };
    memoryStore.revisions.unshift(item);
    res.status(201).json(item);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put("/api/revisions/:id/sessions/:sessionId", async (req, res) => {
  try {
    const { id, sessionId } = req.params;
    if (dbConnected && mongoose.Types.ObjectId.isValid(id)) {
      const rev = await RevisionPlan.findById(id);
      if (!rev) return res.status(404).json({ error: "Revision schedule not found" });
      const se = rev.sessions.id(sessionId);
      if (!se) return res.status(404).json({ error: "Session not found" });
      if (typeof req.body.completed === "boolean") se.completed = req.body.completed;
      await rev.save();
      return res.json(normalizeId(rev));
    }

    const rev = memoryStore.revisions.find((r) => r.id === id || r._id === id);
    if (!rev) return res.status(404).json({ error: "Revision schedule not found" });
    const se = rev.sessions.find((s) => s.id === sessionId || String(s._id) === sessionId);
    if (!se) return res.status(404).json({ error: "Session not found" });
    if (typeof req.body.completed === "boolean") se.completed = req.body.completed;
    res.json(rev);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete("/api/revisions/:id", async (req, res) => {
  try {
    const { id } = req.params;
    if (dbConnected && mongoose.Types.ObjectId.isValid(id)) {
      await RevisionPlan.findByIdAndDelete(id);
      return res.json({ deleted: true, id });
    }
    memoryStore.revisions = memoryStore.revisions.filter((r) => r.id !== id && r._id !== id);
    res.json({ deleted: true, id });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ===== Profile & Backup / Restore =====
app.get("/api/profile", async (req, res) => {
  if (dbConnected) {
    const doc = await Profile.findOne();
    return res.json(doc ? normalizeId(doc) : memoryStore.profile);
  }
  res.json(memoryStore.profile);
});

app.put("/api/profile", async (req, res) => {
  if (dbConnected) {
    let doc = await Profile.findOne();
    if (!doc) doc = await Profile.create(req.body);
    else {
      Object.assign(doc, req.body);
      await doc.save();
    }
    return res.json(normalizeId(doc));
  }
  memoryStore.profile = { ...memoryStore.profile, ...req.body };
  res.json(memoryStore.profile);
});

app.get("/api/backup", async (req, res) => {
  res.json({
    app: "StudySphere",
    exportedAt: new Date().toISOString(),
    data: await getAllCollections()
  });
});

app.post("/api/restore", async (req, res) => {
  const payload = req.body.data || req.body;
  if (!payload || typeof payload !== "object") {
    return res.status(400).json({ error: "Invalid backup data" });
  }

  const collections = [
    ["tasks", Task],
    ["reminders", Reminder],
    ["notes", Note],
    ["assignments", Assignment],
    ["attendance", Attendance],
    ["courses", Course],
    ["syllabus", Syllabus],
    ["timetable", TimetableSlot],
    ["materials", Material],
    ["exams", ExamPlan],
    ["revisions", RevisionPlan]
  ];

  if (dbConnected) {
    for (const [key, Model] of collections) {
      if (Array.isArray(payload[key])) {
        await Model.deleteMany({});
        if (payload[key].length) await Model.insertMany(payload[key]);
      }
    }
    if (payload.profile && typeof payload.profile === "object") {
      await Profile.deleteMany({});
      await Profile.create(payload.profile);
    }
    return res.json({ restored: true, source: "mongodb" });
  }

  for (const [key] of collections) {
    if (Array.isArray(payload[key])) memoryStore[key] = payload[key];
  }
  if (payload.profile && typeof payload.profile === "object") {
    memoryStore.profile = { ...memoryStore.profile, ...payload.profile };
  }

  res.json({ restored: true, source: "memory-fallback" });
});

async function start() {
  const uri = process.env.MONGODB_URI;
  if (uri) {
    try {
      await mongoose.connect(uri);
      dbConnected = true;
      console.log("MongoDB connected successfully");
    } catch (err) {
      dbConnected = false;
      console.warn("MongoDB unavailable, using memory fallback:", err.message);
    }
  } else {
    console.warn("MONGODB_URI not set, using memory fallback");
  }

  app.listen(PORT, () => {
    console.log(`StudySphere server running on http://localhost:${PORT}`);
  });
}

start();