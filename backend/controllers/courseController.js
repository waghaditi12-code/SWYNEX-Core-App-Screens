const Course = require("../models/Course");
const { isDbConnected, memoryStore } = require("../config/db");

const getAllCourses = async (req, res, next) => {
  try {
    if (!isDbConnected()) {
      return res.status(200).json({
        success: true,
        source: "memory",
        data: memoryStore.courses || []
      });
    }

    const filter = {};
    if (req.query.semester) filter.semester = req.query.semester;

    const courses = await Course.find(filter).sort({ createdAt: -1 });
    res.status(200).json({
      success: true,
      source: "mongodb",
      count: courses.length,
      data: courses
    });
  } catch (err) {
    next(err);
  }
};

const getCourseById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isDbConnected()) {
      const course = (memoryStore.courses || []).find((item) => item._id === id);
      if (!course) {
        res.status(404);
        throw new Error("Course not found");
      }
      return res.status(200).json({ success: true, source: "memory", data: course });
    }

    const course = await Course.findById(id);
    if (!course) {
      res.status(404);
      throw new Error("Course not found");
    }

    res.status(200).json({ success: true, source: "mongodb", data: course });
  } catch (err) {
    next(err);
  }
};

const createCourse = async (req, res, next) => {
  try {
    const { name, code, instructor, credits, semester, color } = req.body;

    if (!name || !name.trim()) {
      res.status(400);
      throw new Error("Course name is required");
    }

    if (!isDbConnected()) {
      memoryStore.courses = memoryStore.courses || [];
      const newCourse = {
        _id: Date.now().toString(),
        name: name.trim(),
        code: code || "",
        instructor: instructor || "",
        credits: credits ?? null,
        semester: semester || "",
        color: color || "",
        createdAt: new Date().toISOString()
      };
      memoryStore.courses.unshift(newCourse);
      return res.status(201).json({ success: true, source: "memory", data: newCourse });
    }

    const course = await Course.create({
      name: name.trim(),
      code,
      instructor,
      credits,
      semester,
      color
    });

    res.status(201).json({ success: true, source: "mongodb", data: course });
  } catch (err) {
    next(err);
  }
};

const updateCourse = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isDbConnected()) {
      memoryStore.courses = memoryStore.courses || [];
      const idx = memoryStore.courses.findIndex((item) => item._id === id);
      if (idx === -1) {
        res.status(404);
        throw new Error("Course not found");
      }
      memoryStore.courses[idx] = {
        ...memoryStore.courses[idx],
        ...req.body,
        updatedAt: new Date().toISOString()
      };
      return res.status(200).json({
        success: true,
        source: "memory",
        data: memoryStore.courses[idx]
      });
    }

    const updatedCourse = await Course.findByIdAndUpdate(id, req.body, {
      new: true,
      runValidators: true
    });

    if (!updatedCourse) {
      res.status(404);
      throw new Error("Course not found");
    }

    res.status(200).json({ success: true, source: "mongodb", data: updatedCourse });
  } catch (err) {
    next(err);
  }
};

const deleteCourse = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isDbConnected()) {
      memoryStore.courses = memoryStore.courses || [];
      const exists = memoryStore.courses.some((item) => item._id === id);
      if (!exists) {
        res.status(404);
        throw new Error("Course not found");
      }
      memoryStore.courses = memoryStore.courses.filter((item) => item._id !== id);
      return res.status(200).json({ success: true, source: "memory", message: "Course deleted" });
    }

    const deletedCourse = await Course.findByIdAndDelete(id);
    if (!deletedCourse) {
      res.status(404);
      throw new Error("Course not found");
    }

    res.status(200).json({ success: true, source: "mongodb", message: "Course deleted" });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getAllCourses,
  getCourseById,
  createCourse,
  updateCourse,
  deleteCourse
};