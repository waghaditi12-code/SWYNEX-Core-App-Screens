const Note = require("../models/Note");
const { isDbConnected, memoryStore } = require("../config/db");

const getAllNotes = async (req, res, next) => {
  try {
    if (!isDbConnected()) {
      return res.status(200).json({
        success: true,
        source: "memory",
        data: memoryStore.notes || []
      });
    }

    const filter = {};
    if (req.query.subject) filter.subject = req.query.subject;
    if (req.query.tag) filter.tags = req.query.tag;

    const notes = await Note.find(filter).sort({ updatedAt: -1 });
    res.status(200).json({
      success: true,
      source: "mongodb",
      count: notes.length,
      data: notes
    });
  } catch (err) {
    next(err);
  }
};

const getNoteById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isDbConnected()) {
      const note = (memoryStore.notes || []).find((item) => item._id === id);
      if (!note) {
        res.status(404);
        throw new Error("Note not found");
      }
      return res.status(200).json({ success: true, source: "memory", data: note });
    }

    const note = await Note.findById(id);
    if (!note) {
      res.status(404);
      throw new Error("Note not found");
    }

    res.status(200).json({ success: true, source: "mongodb", data: note });
  } catch (err) {
    next(err);
  }
};

const createNote = async (req, res, next) => {
  try {
    const { title, content, subject, tags } = req.body;

    if (!title || !title.trim()) {
      res.status(400);
      throw new Error("Note title is required");
    }

    if (!isDbConnected()) {
      memoryStore.notes = memoryStore.notes || [];
      const newNote = {
        _id: Date.now().toString(),
        title: title.trim(),
        content: content || "",
        subject: subject || "",
        tags: Array.isArray(tags) ? tags : [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      memoryStore.notes.unshift(newNote);
      return res.status(201).json({ success: true, source: "memory", data: newNote });
    }

    const note = await Note.create({
      title: title.trim(),
      content,
      subject,
      tags
    });

    res.status(201).json({ success: true, source: "mongodb", data: note });
  } catch (err) {
    next(err);
  }
};

const updateNote = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isDbConnected()) {
      memoryStore.notes = memoryStore.notes || [];
      const idx = memoryStore.notes.findIndex((item) => item._id === id);
      if (idx === -1) {
        res.status(404);
        throw new Error("Note not found");
      }
      memoryStore.notes[idx] = {
        ...memoryStore.notes[idx],
        ...req.body,
        updatedAt: new Date().toISOString()
      };
      return res.status(200).json({
        success: true,
        source: "memory",
        data: memoryStore.notes[idx]
      });
    }

    const updatedNote = await Note.findByIdAndUpdate(id, req.body, {
      new: true,
      runValidators: true
    });

    if (!updatedNote) {
      res.status(404);
      throw new Error("Note not found");
    }

    res.status(200).json({ success: true, source: "mongodb", data: updatedNote });
  } catch (err) {
    next(err);
  }
};

const deleteNote = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isDbConnected()) {
      memoryStore.notes = memoryStore.notes || [];
      const exists = memoryStore.notes.some((item) => item._id === id);
      if (!exists) {
        res.status(404);
        throw new Error("Note not found");
      }
      memoryStore.notes = memoryStore.notes.filter((item) => item._id !== id);
      return res.status(200).json({ success: true, source: "memory", message: "Note deleted" });
    }

    const deletedNote = await Note.findByIdAndDelete(id);
    if (!deletedNote) {
      res.status(404);
      throw new Error("Note not found");
    }

    res.status(200).json({ success: true, source: "mongodb", message: "Note deleted" });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getAllNotes,
  getNoteById,
  createNote,
  updateNote,
  deleteNote
};