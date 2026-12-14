const Exam = require("../models/Exam");
const { isDbConnected, memoryStore } = require("../config/db");

const getAllExams = async (req, res, next) => {
  try {
    if (!isDbConnected()) {
      return res.status(200).json({
        success: true,
        source: "memory",
        data: memoryStore.exams || []
      });
    }

    const filter = {};
    if (req.query.subject) filter.subject = req.query.subject;
    if (req.query.status) filter.status = req.query.status;

    const exams = await Exam.find(filter).sort({ date: 1, createdAt: -1 });
    res.status(200).json({
      success: true,
      source: "mongodb",
      count: exams.length,
      data: exams
    });
  } catch (err) {
    next(err);
  }
};

const getExamById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isDbConnected()) {
      const exam = (memoryStore.exams || []).find((item) => item._id === id);
      if (!exam) {
        res.status(404);
        throw new Error("Exam not found");
      }
      return res.status(200).json({ success: true, source: "memory", data: exam });
    }

    const exam = await Exam.findById(id);
    if (!exam) {
      res.status(404);
      throw new Error("Exam not found");
    }

    res.status(200).json({ success: true, source: "mongodb", data: exam });
  } catch (err) {
    next(err);
  }
};

const createExam = async (req, res, next) => {
  try {
    const { title, subject, date, time, location, status, score, totalMarks, syllabus } = req.body;

    if (!title || !title.trim()) {
      res.status(400);
      throw new Error("Exam title is required");
    }

    if (!isDbConnected()) {
      memoryStore.exams = memoryStore.exams || [];
      const newExam = {
        _id: Date.now().toString(),
        title: title.trim(),
        subject: subject || "",
        date: date || null,
        time: time || "",
        location: location || "",
        status: status || "upcoming",
        score: score ?? null,
        totalMarks: totalMarks ?? null,
        syllabus: syllabus || "",
        createdAt: new Date().toISOString()
      };
      memoryStore.exams.unshift(newExam);
      return res.status(201).json({ success: true, source: "memory", data: newExam });
    }

    const exam = await Exam.create({
      title: title.trim(),
      subject,
      date,
      time,
      location,
      status,
      score,
      totalMarks,
      syllabus
    });

    res.status(201).json({ success: true, source: "mongodb", data: exam });
  } catch (err) {
    next(err);
  }
};

const updateExam = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isDbConnected()) {
      memoryStore.exams = memoryStore.exams || [];
      const idx = memoryStore.exams.findIndex((item) => item._id === id);
      if (idx === -1) {
        res.status(404);
        throw new Error("Exam not found");
      }
      memoryStore.exams[idx] = {
        ...memoryStore.exams[idx],
        ...req.body,
        updatedAt: new Date().toISOString()
      };
      return res.status(200).json({
        success: true,
        source: "memory",
        data: memoryStore.exams[idx]
      });
    }

    const updatedExam = await Exam.findByIdAndUpdate(id, req.body, {
      new: true,
      runValidators: true
    });

    if (!updatedExam) {
      res.status(404);
      throw new Error("Exam not found");
    }

    res.status(200).json({ success: true, source: "mongodb", data: updatedExam });
  } catch (err) {
    next(err);
  }
};

const deleteExam = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isDbConnected()) {
      memoryStore.exams = memoryStore.exams || [];
      const exists = memoryStore.exams.some((item) => item._id === id);
      if (!exists) {
        res.status(404);
        throw new Error("Exam not found");
      }
      memoryStore.exams = memoryStore.exams.filter((item) => item._id !== id);
      return res.status(200).json({ success: true, source: "memory", message: "Exam deleted" });
    }

    const deletedExam = await Exam.findByIdAndDelete(id);
    if (!deletedExam) {
      res.status(404);
      throw new Error("Exam not found");
    }

    res.status(200).json({ success: true, source: "mongodb", message: "Exam deleted" });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getAllExams,
  getExamById,
  createExam,
  updateExam,
  deleteExam
};