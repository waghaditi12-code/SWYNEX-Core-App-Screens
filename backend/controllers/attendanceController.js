const Attendance = require("../models/Attendance");
const { isDbConnected, memoryStore } = require("../config/db");

const getAllAttendance = async (req, res, next) => {
  try {
    if (!isDbConnected()) {
      return res.status(200).json({
        success: true,
        source: "memory",
        data: memoryStore.attendance || []
      });
    }

    const filter = {};
    if (req.query.subject) filter.subject = req.query.subject;
    if (req.query.status) filter.status = req.query.status;

    const records = await Attendance.find(filter).sort({ date: -1, createdAt: -1 });
    res.status(200).json({
      success: true,
      source: "mongodb",
      count: records.length,
      data: records
    });
  } catch (err) {
    next(err);
  }
};

const getAttendanceById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isDbConnected()) {
      const record = (memoryStore.attendance || []).find((item) => item._id === id);
      if (!record) {
        res.status(404);
        throw new Error("Attendance record not found");
      }
      return res.status(200).json({ success: true, source: "memory", data: record });
    }

    const record = await Attendance.findById(id);
    if (!record) {
      res.status(404);
      throw new Error("Attendance record not found");
    }

    res.status(200).json({ success: true, source: "mongodb", data: record });
  } catch (err) {
    next(err);
  }
};

const createAttendance = async (req, res, next) => {
  try {
    const { subject, date, status, notes } = req.body;

    if (!subject || !subject.trim()) {
      res.status(400);
      throw new Error("Subject is required");
    }

    if (!isDbConnected()) {
      memoryStore.attendance = memoryStore.attendance || [];
      const newRecord = {
        _id: Date.now().toString(),
        subject: subject.trim(),
        date: date || new Date().toISOString().split("T")[0],
        status: status || "present",
        notes: notes || "",
        createdAt: new Date().toISOString()
      };
      memoryStore.attendance.unshift(newRecord);
      return res.status(201).json({ success: true, source: "memory", data: newRecord });
    }

    const record = await Attendance.create({
      subject: subject.trim(),
      date,
      status,
      notes
    });

    res.status(201).json({ success: true, source: "mongodb", data: record });
  } catch (err) {
    next(err);
  }
};

const updateAttendance = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isDbConnected()) {
      memoryStore.attendance = memoryStore.attendance || [];
      const idx = memoryStore.attendance.findIndex((item) => item._id === id);
      if (idx === -1) {
        res.status(404);
        throw new Error("Attendance record not found");
      }
      memoryStore.attendance[idx] = {
        ...memoryStore.attendance[idx],
        ...req.body,
        updatedAt: new Date().toISOString()
      };
      return res.status(200).json({
        success: true,
        source: "memory",
        data: memoryStore.attendance[idx]
      });
    }

    const updatedRecord = await Attendance.findByIdAndUpdate(id, req.body, {
      new: true,
      runValidators: true
    });

    if (!updatedRecord) {
      res.status(404);
      throw new Error("Attendance record not found");
    }

    res.status(200).json({ success: true, source: "mongodb", data: updatedRecord });
  } catch (err) {
    next(err);
  }
};

const deleteAttendance = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isDbConnected()) {
      memoryStore.attendance = memoryStore.attendance || [];
      const exists = memoryStore.attendance.some((item) => item._id === id);
      if (!exists) {
        res.status(404);
        throw new Error("Attendance record not found");
      }
      memoryStore.attendance = memoryStore.attendance.filter((item) => item._id !== id);
      return res.status(200).json({
        success: true,
        source: "memory",
        message: "Attendance record deleted"
      });
    }

    const deletedRecord = await Attendance.findByIdAndDelete(id);
    if (!deletedRecord) {
      res.status(404);
      throw new Error("Attendance record not found");
    }

    res.status(200).json({
      success: true,
      source: "mongodb",
      message: "Attendance record deleted"
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getAllAttendance,
  getAttendanceById,
  createAttendance,
  updateAttendance,
  deleteAttendance
};