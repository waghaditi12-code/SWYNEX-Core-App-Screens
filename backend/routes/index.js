const express = require("express");
const router = express.Router();

const authRoutes = require("./authRoutes");
const taskRoutes = require("./taskRoutes");
const noteRoutes = require("./noteRoutes");
const assignmentRoutes = require("./assignmentRoutes");
const courseRoutes = require("./courseRoutes");
const attendanceRoutes = require("./attendanceRoutes");
const examRoutes = require("./examRoutes");
const materialRoutes = require("./materialRoutes");
const profileRoutes = require("./profileRoutes");
const reminderRoutes = require("./reminderRoutes");
const revisionRoutes = require("./revisionRoutes");
const syllabusRoutes = require("./syllabusRoutes");
const timetableRoutes = require("./timetableRoutes");

router.use("/auth", authRoutes);
router.use("/tasks", taskRoutes);
router.use("/notes", noteRoutes);
router.use("/assignments", assignmentRoutes);
router.use("/courses", courseRoutes);
router.use("/attendance", attendanceRoutes);
router.use("/exams", examRoutes);
router.use("/materials", materialRoutes);
router.use("/profile", profileRoutes);
router.use("/reminders", reminderRoutes);
router.use("/revisions", revisionRoutes);
router.use("/syllabus", syllabusRoutes);
router.use("/timetable", timetableRoutes);

module.exports = router;