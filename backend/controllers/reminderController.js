const Reminder = require("../models/Reminder");
const { isDbConnected, memoryStore } = require("../config/db");

const getAllReminders = async (req, res, next) => {
  try {
    if (!isDbConnected()) {
      return res.status(200).json({
        success: true,
        source: "memory",
        data: memoryStore.reminders || []
      });
    }

    const filter = {};
    if (req.query.completed !== undefined) {
      filter.completed = req.query.completed === "true";
    }
    if (req.query.subject) filter.subject = req.query.subject;

    const reminders = await Reminder.find(filter).sort({ remindAt: 1, createdAt: -1 });
    res.status(200).json({
      success: true,
      source: "mongodb",
      count: reminders.length,
      data: reminders
    });
  } catch (err) {
    next(err);
  }
};

const getReminderById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isDbConnected()) {
      const reminder = (memoryStore.reminders || []).find((item) => item._id === id);
      if (!reminder) {
        res.status(404);
        throw new Error("Reminder not found");
      }
      return res.status(200).json({ success: true, source: "memory", data: reminder });
    }

    const reminder = await Reminder.findById(id);
    if (!reminder) {
      res.status(404);
      throw new Error("Reminder not found");
    }

    res.status(200).json({ success: true, source: "mongodb", data: reminder });
  } catch (err) {
    next(err);
  }
};

const createReminder = async (req, res, next) => {
  try {
    const { title, message, subject, remindAt, completed } = req.body;

    if (!title || !title.trim()) {
      res.status(400);
      throw new Error("Reminder title is required");
    }

    if (!isDbConnected()) {
      memoryStore.reminders = memoryStore.reminders || [];
      const newReminder = {
        _id: Date.now().toString(),
        title: title.trim(),
        message: message || "",
        subject: subject || "",
        remindAt: remindAt || null,
        completed: Boolean(completed),
        createdAt: new Date().toISOString()
      };
      memoryStore.reminders.unshift(newReminder);
      return res.status(201).json({ success: true, source: "memory", data: newReminder });
    }

    const reminder = await Reminder.create({
      title: title.trim(),
      message,
      subject,
      remindAt,
      completed
    });

    res.status(201).json({ success: true, source: "mongodb", data: reminder });
  } catch (err) {
    next(err);
  }
};

const updateReminder = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isDbConnected()) {
      memoryStore.reminders = memoryStore.reminders || [];
      const idx = memoryStore.reminders.findIndex((item) => item._id === id);
      if (idx === -1) {
        res.status(404);
        throw new Error("Reminder not found");
      }
      memoryStore.reminders[idx] = {
        ...memoryStore.reminders[idx],
        ...req.body,
        updatedAt: new Date().toISOString()
      };
      return res.status(200).json({
        success: true,
        source: "memory",
        data: memoryStore.reminders[idx]
      });
    }

    const updatedReminder = await Reminder.findByIdAndUpdate(id, req.body, {
      new: true,
      runValidators: true
    });

    if (!updatedReminder) {
      res.status(404);
      throw new Error("Reminder not found");
    }

    res.status(200).json({ success: true, source: "mongodb", data: updatedReminder });
  } catch (err) {
    next(err);
  }
};

const deleteReminder = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isDbConnected()) {
      memoryStore.reminders = memoryStore.reminders || [];
      const exists = memoryStore.reminders.some((item) => item._id === id);
      if (!exists) {
        res.status(404);
        throw new Error("Reminder not found");
      }
      memoryStore.reminders = memoryStore.reminders.filter((item) => item._id !== id);
      return res.status(200).json({
        success: true,
        source: "memory",
        message: "Reminder deleted"
      });
    }

    const deletedReminder = await Reminder.findByIdAndDelete(id);
    if (!deletedReminder) {
      res.status(404);
      throw new Error("Reminder not found");
    }

    res.status(200).json({ success: true, source: "mongodb", message: "Reminder deleted" });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getAllReminders,
  getReminderById,
  createReminder,
  updateReminder,
  deleteReminder
};