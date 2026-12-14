const Syllabus = require("../models/Syllabus");
const { isDbConnected, memoryStore } = require("../config/db");

const getAllSyllabus = async (req, res, next) => {
  try {
    if (!isDbConnected()) {
      return res.status(200).json({
        success: true,
        source: "memory",
        data: memoryStore.syllabus || []
      });
    }

    const filter = {};
    if (req.query.subject) filter.subject = req.query.subject;
    if (req.query.completed !== undefined) {
      filter.completed = req.query.completed === "true";
    }

    const items = await Syllabus.find(filter).sort({ createdAt: -1 });
    res.status(200).json({
      success: true,
      source: "mongodb",
      count: items.length,
      data: items
    });
  } catch (err) {
    next(err);
  }
};

const getSyllabusById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isDbConnected()) {
      const item = (memoryStore.syllabus || []).find((entry) => entry._id === id);
      if (!item) {
        res.status(404);
        throw new Error("Syllabus item not found");
      }
      return res.status(200).json({ success: true, source: "memory", data: item });
    }

    const item = await Syllabus.findById(id);
    if (!item) {
      res.status(404);
      throw new Error("Syllabus item not found");
    }

    res.status(200).json({ success: true, source: "mongodb", data: item });
  } catch (err) {
    next(err);
  }
};

const createSyllabus = async (req, res, next) => {
  try {
    const { title, subject, unit, completed, notes } = req.body;

    if (!title || !title.trim()) {
      res.status(400);
      throw new Error("Syllabus topic title is required");
    }

    if (!isDbConnected()) {
      memoryStore.syllabus = memoryStore.syllabus || [];
      const newItem = {
        _id: Date.now().toString(),
        title: title.trim(),
        subject: subject || "",
        unit: unit || "",
        completed: Boolean(completed),
        notes: notes || "",
        createdAt: new Date().toISOString()
      };
      memoryStore.syllabus.unshift(newItem);
      return res.status(201).json({ success: true, source: "memory", data: newItem });
    }

    const item = await Syllabus.create({
      title: title.trim(),
      subject,
      unit,
      completed,
      notes
    });

    res.status(201).json({ success: true, source: "mongodb", data: item });
  } catch (err) {
    next(err);
  }
};

const updateSyllabus = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isDbConnected()) {
      memoryStore.syllabus = memoryStore.syllabus || [];
      const idx = memoryStore.syllabus.findIndex((entry) => entry._id === id);
      if (idx === -1) {
        res.status(404);
        throw new Error("Syllabus item not found");
      }
      memoryStore.syllabus[idx] = {
        ...memoryStore.syllabus[idx],
        ...req.body,
        updatedAt: new Date().toISOString()
      };
      return res.status(200).json({
        success: true,
        source: "memory",
        data: memoryStore.syllabus[idx]
      });
    }

    const updatedItem = await Syllabus.findByIdAndUpdate(id, req.body, {
      new: true,
      runValidators: true
    });

    if (!updatedItem) {
      res.status(404);
      throw new Error("Syllabus item not found");
    }

    res.status(200).json({ success: true, source: "mongodb", data: updatedItem });
  } catch (err) {
    next(err);
  }
};

const deleteSyllabus = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isDbConnected()) {
      memoryStore.syllabus = memoryStore.syllabus || [];
      const exists = memoryStore.syllabus.some((entry) => entry._id === id);
      if (!exists) {
        res.status(404);
        throw new Error("Syllabus item not found");
      }
      memoryStore.syllabus = memoryStore.syllabus.filter((entry) => entry._id !== id);
      return res.status(200).json({
        success: true,
        source: "memory",
        message: "Syllabus item deleted"
      });
    }

    const deletedItem = await Syllabus.findByIdAndDelete(id);
    if (!deletedItem) {
      res.status(404);
      throw new Error("Syllabus item not found");
    }

    res.status(200).json({
      success: true,
      source: "mongodb",
      message: "Syllabus item deleted"
    });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getAllSyllabus,
  getSyllabusById,
  createSyllabus,
  updateSyllabus,
  deleteSyllabus
};