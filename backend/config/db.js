const mongoose = require("mongoose");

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
let listenersAttached = false;

function attachConnectionListeners() {
  if (listenersAttached) return;
  listenersAttached = true;

  mongoose.connection.on("connected", () => {
    dbConnected = true;
    console.log("MongoDB connected");
  });

  mongoose.connection.on("disconnected", () => {
    dbConnected = false;
    console.warn("MongoDB disconnected");
  });

  mongoose.connection.on("reconnected", () => {
    dbConnected = true;
    console.log("MongoDB reconnected");
  });

  mongoose.connection.on("error", (err) => {
    dbConnected = false;
    console.error("MongoDB error:", err.message);
  });
}

async function connectDB(uri = process.env.MONGODB_URI) {
  attachConnectionListeners();

  if (!uri) {
    dbConnected = false;
    console.warn("MONGODB_URI missing");
    return false;
  }

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 8000
    });

    dbConnected = true;
    console.log("MongoDB connected successfully");
    return true;
  } catch (err) {
    dbConnected = false;
    console.warn("MongoDB unavailable:", err.message);
    return false;
  }
}

function isDbConnected() {
  return dbConnected && mongoose.connection.readyState === 1;
}

module.exports = {
  connectDB,
  isDbConnected,
  memoryStore
};