const Assignment = require("../models/Assignment");
const { isDbConnected, memoryStore } = require("../config/db");

const getAllAssignments = async (req, res, next) => {
  try {
    if (!isDbConnected()) {
      return res.status(200).json({
        success: true,
        source: "memory",
        data: memoryStore.assignments || []
      });
    }

    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.subject) filter.subject = req.query.subject;

    const assignments = await Assignment.find(filter).sort({ dueDate: 1, createdAt: -1 });
    res.status(200).json({
      success: true,
      source: "mongodb",
      count: assignments.length,
      data: assignments
    });
  } catch (err) {
    next(err);
  }
};

const getAssignmentById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isDbConnected()) {
      const assignment = (memoryStore.assignments || []).find((item) => item._id === id);
      if (!assignment) {
        res.status(404);
        throw new Error("Assignment not found");
      }
      return res.status(200).json({ success: true, source: "memory", data: assignment });
    }

    const assignment = await Assignment.findById(id);
    if (!assignment) {
      res.status(404);
      throw new Error("Assignment not found");
    }

    res.status(200).json({ success: true, source: "mongodb", data: assignment });
  } catch (err) {
    next(err);
  }
};

const createAssignment = async (req, res, next) => {
  try {
    const { title, subject, description, dueDate, status, marks } = req.body;

    if (!title || !title.trim()) {
      res.status(400);
      throw new Error("Assignment title is required");
    }

    if (!isDbConnected()) {
      memoryStore.assignments = memoryStore.assignments || [];
      const newAssignment = {
        _id: Date.now().toString(),
        title: title.trim(),
        subject: subject || "",
        description: description || "",
        dueDate: dueDate || null,
        status: status || "pending",
        marks: marks ?? null,
        createdAt: new Date().toISOString()
      };
      memoryStore.assignments.unshift(newAssignment);
      return res.status(201).json({ success: true, source: "memory", data: newAssignment });
    }

    const assignment = await Assignment.create({
      title: title.trim(),
      subject,
      description,
      dueDate,
      status,
      marks
    });

    res.status(201).json({ success: true, source: "mongodb", data: assignment });
  } catch (err) {
    next(err);
  }
};

const updateAssignment = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isDbConnected()) {
      memoryStore.assignments = memoryStore.assignments || [];
      const idx = memoryStore.assignments.findIndex((item) => item._id === id);
      if (idx === -1) {
        res.status(404);
        throw new Error("Assignment not found");
      }
      memoryStore.assignments[idx] = {
        ...memoryStore.assignments[idx],
        ...req.body,
        updatedAt: new Date().toISOString()
      };
      return res.status(200).json({
        success: true,
        source: "memory",
        data: memoryStore.assignments[idx]
      });
    }

    const updatedAssignment = await Assignment.findByIdAndUpdate(id, req.body, {
      new: true,
      runValidators: true
    });

    if (!updatedAssignment) {
      res.status(404);
      throw new Error("Assignment not found");
    }

    res.status(200).json({ success: true, source: "mongodb", data: updatedAssignment });
  } catch (err) {
    next(err);
  }
};

const deleteAssignment = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isDbConnected()) {
      memoryStore.assignments = memoryStore.assignments || [];
      const exists = memoryStore.assignments.some((item) => item._id === id);
      if (!exists) {
        res.status(404);
        throw new Error("Assignment not found");
      }
      memoryStore.assignments = memoryStore.assignments.filter((item) => item._id !== id);
      return res.status(200).json({
        success: true,
        source: "memory",
        message: "Assignment deleted"
      });
    }

    const deletedAssignment = await Assignment.findByIdAndDelete(id);
    if (!deletedAssignment) {
      res.status(404);
      throw new Error("Assignment not found");
    }

    res.status(200).json({ success: true, source: "mongodb", message: "Assignment deleted" });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getAllAssignments,
  getAssignmentById,
  createAssignment,
  updateAssignment,
  deleteAssignment
};