const Task = require("../models/Task");
const { isDbConnected, memoryStore } = require("../config/db");

const getAllTasks = async (req, res, next) => {
  try {
    if (!isDbConnected()) {
      return res.status(200).json({
        success: true,
        source: "memory",
        data: memoryStore.tasks || []
      });
    }

    const filter = {};
    if (req.query.status) filter.status = req.query.status;
    if (req.query.priority) filter.priority = req.query.priority;

    const tasks = await Task.find(filter).sort({ createdAt: -1 });
    res.status(200).json({
      success: true,
      source: "mongodb",
      count: tasks.length,
      data: tasks
    });
  } catch (err) {
    next(err);
  }
};

const getTaskById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isDbConnected()) {
      const task = (memoryStore.tasks || []).find((item) => item._id === id);
      if (!task) {
        res.status(404);
        throw new Error("Task not found");
      }
      return res.status(200).json({ success: true, source: "memory", data: task });
    }

    const task = await Task.findById(id);
    if (!task) {
      res.status(404);
      throw new Error("Task not found");
    }

    res.status(200).json({ success: true, source: "mongodb", data: task });
  } catch (err) {
    next(err);
  }
};

const createTask = async (req, res, next) => {
  try {
    const { title, subject, dueDate, priority, status, notes } = req.body;

    if (!title || !title.trim()) {
      res.status(400);
      throw new Error("Task title is required");
    }

    if (!isDbConnected()) {
      memoryStore.tasks = memoryStore.tasks || [];
      const newTask = {
        _id: Date.now().toString(),
        title: title.trim(),
        subject: subject || "",
        dueDate: dueDate || null,
        priority: priority || "medium",
        status: status || "pending",
        notes: notes || "",
        createdAt: new Date().toISOString()
      };
      memoryStore.tasks.unshift(newTask);
      return res.status(201).json({ success: true, source: "memory", data: newTask });
    }

    const task = await Task.create({
      title: title.trim(),
      subject,
      dueDate,
      priority,
      status,
      notes
    });

    res.status(201).json({ success: true, source: "mongodb", data: task });
  } catch (err) {
    next(err);
  }
};

const updateTask = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isDbConnected()) {
      memoryStore.tasks = memoryStore.tasks || [];
      const idx = memoryStore.tasks.findIndex((item) => item._id === id);
      if (idx === -1) {
        res.status(404);
        throw new Error("Task not found");
      }
      memoryStore.tasks[idx] = {
        ...memoryStore.tasks[idx],
        ...req.body,
        updatedAt: new Date().toISOString()
      };
      return res.status(200).json({
        success: true,
        source: "memory",
        data: memoryStore.tasks[idx]
      });
    }

    const updatedTask = await Task.findByIdAndUpdate(id, req.body, {
      new: true,
      runValidators: true
    });

    if (!updatedTask) {
      res.status(404);
      throw new Error("Task not found");
    }

    res.status(200).json({ success: true, source: "mongodb", data: updatedTask });
  } catch (err) {
    next(err);
  }
};

const deleteTask = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isDbConnected()) {
      memoryStore.tasks = memoryStore.tasks || [];
      const exists = memoryStore.tasks.some((item) => item._id === id);
      if (!exists) {
        res.status(404);
        throw new Error("Task not found");
      }
      memoryStore.tasks = memoryStore.tasks.filter((item) => item._id !== id);
      return res.status(200).json({ success: true, source: "memory", message: "Task deleted" });
    }

    const deletedTask = await Task.findByIdAndDelete(id);
    if (!deletedTask) {
      res.status(404);
      throw new Error("Task not found");
    }

    res.status(200).json({ success: true, source: "mongodb", message: "Task deleted" });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getAllTasks,
  getTaskById,
  createTask,
  updateTask,
  deleteTask
};