const Revision = require("../models/Revision");
const { isDbConnected, memoryStore } = require("../config/db");

const getAllRevisions = async (req, res, next) => {
  try {
    if (!isDbConnected()) {
      return res.status(200).json({
        success: true,
        source: "memory",
        data: memoryStore.revisions || []
      });
    }

    const filter = {};
    if (req.query.subject) filter.subject = req.query.subject;
    if (req.query.completed !== undefined) {
      filter.completed = req.query.completed === "true";
    }

    const revisions = await Revision.find(filter).sort({ nextReviewDate: 1, createdAt: -1 });
    res.status(200).json({
      success: true,
      source: "mongodb",
      count: revisions.length,
      data: revisions
    });
  } catch (err) {
    next(err);
  }
};

const getRevisionById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isDbConnected()) {
      const revision = (memoryStore.revisions || []).find((item) => item._id === id);
      if (!revision) {
        res.status(404);
        throw new Error("Revision not found");
      }
      return res.status(200).json({ success: true, source: "memory", data: revision });
    }

    const revision = await Revision.findById(id);
    if (!revision) {
      res.status(404);
      throw new Error("Revision not found");
    }

    res.status(200).json({ success: true, source: "mongodb", data: revision });
  } catch (err) {
    next(err);
  }
};

const createRevision = async (req, res, next) => {
  try {
    const { topic, subject, nextReviewDate, intervalDays, completed, notes } = req.body;

    if (!topic || !topic.trim()) {
      res.status(400);
      throw new Error("Revision topic is required");
    }

    if (!isDbConnected()) {
      memoryStore.revisions = memoryStore.revisions || [];
      const newRevision = {
        _id: Date.now().toString(),
        topic: topic.trim(),
        subject: subject || "",
        nextReviewDate: nextReviewDate || null,
        intervalDays: intervalDays ?? 1,
        completed: Boolean(completed),
        notes: notes || "",
        createdAt: new Date().toISOString()
      };
      memoryStore.revisions.unshift(newRevision);
      return res.status(201).json({ success: true, source: "memory", data: newRevision });
    }

    const revision = await Revision.create({
      topic: topic.trim(),
      subject,
      nextReviewDate,
      intervalDays,
      completed,
      notes
    });

    res.status(201).json({ success: true, source: "mongodb", data: revision });
  } catch (err) {
    next(err);
  }
};

const updateRevision = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isDbConnected()) {
      memoryStore.revisions = memoryStore.revisions || [];
      const idx = memoryStore.revisions.findIndex((item) => item._id === id);
      if (idx === -1) {
        res.status(404);
        throw new Error("Revision not found");
      }
      memoryStore.revisions[idx] = {
        ...memoryStore.revisions[idx],
        ...req.body,
        updatedAt: new Date().toISOString()
      };
      return res.status(200).json({
        success: true,
        source: "memory",
        data: memoryStore.revisions[idx]
      });
    }

    const updatedRevision = await Revision.findByIdAndUpdate(id, req.body, {
      new: true,
      runValidators: true
    });

    if (!updatedRevision) {
      res.status(404);
      throw new Error("Revision not found");
    }

    res.status(200).json({ success: true, source: "mongodb", data: updatedRevision });
  } catch (err) {
    next(err);
  }
};

const deleteRevision = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isDbConnected()) {
      memoryStore.revisions = memoryStore.revisions || [];
      const exists = memoryStore.revisions.some((item) => item._id === id);
      if (!exists) {
        res.status(404);
        throw new Error("Revision not found");
      }
      memoryStore.revisions = memoryStore.revisions.filter((item) => item._id !== id);
      return res.status(200).json({
        success: true,
        source: "memory",
        message: "Revision deleted"
      });
    }

    const deletedRevision = await Revision.findByIdAndDelete(id);
    if (!deletedRevision) {
      res.status(404);
      throw new Error("Revision not found");
    }

    res.status(200).json({ success: true, source: "mongodb", message: "Revision deleted" });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getAllRevisions,
  getRevisionById,
  createRevision,
  updateRevision,
  deleteRevision
};