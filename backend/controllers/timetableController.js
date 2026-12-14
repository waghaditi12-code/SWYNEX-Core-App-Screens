const Timetable = require("../models/Timetable");
const { isDbConnected, memoryStore } = require("../config/db");

const getAllTimetable = async (req, res, next) => {
  try {
    if (!isDbConnected()) {
      return res.status(200).json({
        success: true,
        source: "memory",
        data: memoryStore.timetable || []
      });
    }

    const filter = {};
    if (req.query.day) filter.day = req.query.day;
    if (req.query.subject) filter.subject = req.query.subject;

    const slots = await Timetable.find(filter).sort({ startTime: 1, createdAt: -1 });
    res.status(200).json({
      success: true,
      source: "mongodb",
      count: slots.length,
      data: slots
    });
  } catch (err) {
    next(err);
  }
};

const getTimetableById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isDbConnected()) {
      const slot = (memoryStore.timetable || []).find((item) => item._id === id);
      if (!slot) {
        res.status(404);
        throw new Error("Timetable entry not found");
      }
      return res.status(200).json({ success: true, source: "memory", data: slot });
    }

    const slot = await Timetable.findById(id);
    if (!slot) {
      res.status(404);
      throw new Error("Timetable entry not found");
    }

    res.status(200).json({ success: true, source: "mongodb", data: slot });
  } catch (err) {
    next(err);
  }
};

const createTimetable = async (req, res, next) => {
  try {
    const { subject, day, startTime, endTime, room, instructor, notes } = req.body;

    if (!subject || !subject.trim()) {
      res.status(400);
      throw new Error("Subject is required");
    }

    if (!isDbConnected()) {
      memoryStore.timetable = memoryStore.timetable || [];
      const newSlot = {
        _id: Date.now().toString(),
        subject: subject.trim(),
        day: day || "",
        startTime: startTime || "",
        endTime: endTime || "",
        room: room || "",
        instructor: instructor || "",
        notes: notes || "",
        createdAt: new Date().toISOString()
      };
      memoryStore.timetable.unshift(newSlot);
      return res.status(201).json({ success: true, source: "memory", data: newSlot });
    }

    const slot = await Timetable.create({
      subject: subject.trim(),
      day,
      startTime,
      endTime,
      room,
      instructor,
      notes
    });

    res.status(201).json({ success: true, source: "mongodb", data: slot });
  } catch (err) {
    next(err);
  }
};

const updateTimetable = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isDbConnected()) {
      memoryStore.timetable = memoryStore.timetable || [];
      const idx = memoryStore.timetable.findIndex((item) => item._id === id);
      if (idx === -1) {
        res.status(404);
        throw new Error("Timetable entry not found");
      }
      memoryStore.timetable[idx] = {
        ...memoryStore.timetable[idx],
        ...req.body,
        updatedAt: new Date().toISOString()
      };
      return res.status(200).json({
        success: true,
        source: "memory",
        data: memoryStore.timetable[idx]
      });
    }

    const updatedSlot = await Timetable.findByIdAndUpdate(id, req.body, {
      new: true,
      runValidators: true
    });

    if (!updatedSlot) {
      res.status(404);
      throw new Error("Timetable entry not found");
    }

    res.status(200).json({ success: true, source: "mongodb", data: updatedSlot });
  } catch (err) {
    next(err);
  }
};

const deleteTimetable = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isDbConnected()) {
      memoryStore.timetable = memoryStore.timetable || [];
      const exists = memoryStore.timetable.some((item) => item._id === id);
      if (!exists) {
        res.status(404);
        throw new Error("Timetable entry not found");
      }
      memoryStore.timetable = memoryStore.timetable.filter((item) => item._id !== id);
      return res.status(200).json({
        success: true,
        source: "memory",
        message: "Timetable entry deleted"
      });
    }

    const deletedSlot = await Timetable.findByIdAndDelete(id);
    if (!deletedSlot) {
      res.status(404);
      throw new Error("Timetable entry not found");
    }

    res.status(200).json({
      success: true,
      source: "mongodb",
      message: "Timetable entry deleted"
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getAllTimetable,
  getTimetableById,
  createTimetable,
  updateTimetable,
  deleteTimetable
};