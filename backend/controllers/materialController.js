const Material = require("../models/Material");
const { isDbConnected, memoryStore } = require("../config/db");

const getAllMaterials = async (req, res, next) => {
  try {
    if (!isDbConnected()) {
      return res.status(200).json({
        success: true,
        source: "memory",
        data: memoryStore.materials || []
      });
    }

    const filter = {};
    if (req.query.subject) filter.subject = req.query.subject;
    if (req.query.type) filter.type = req.query.type;

    const materials = await Material.find(filter).sort({ createdAt: -1 });
    res.status(200).json({
      success: true,
      source: "mongodb",
      count: materials.length,
      data: materials
    });
  } catch (err) {
    next(err);
  }
};

const getMaterialById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isDbConnected()) {
      const material = (memoryStore.materials || []).find((item) => item._id === id);
      if (!material) {
        res.status(404);
        throw new Error("Material not found");
      }
      return res.status(200).json({ success: true, source: "memory", data: material });
    }

    const material = await Material.findById(id);
    if (!material) {
      res.status(404);
      throw new Error("Material not found");
    }

    res.status(200).json({ success: true, source: "mongodb", data: material });
  } catch (err) {
    next(err);
  }
};

const createMaterial = async (req, res, next) => {
  try {
    const { title, subject, type, url, description } = req.body;

    if (!title || !title.trim()) {
      res.status(400);
      throw new Error("Material title is required");
    }

    if (!isDbConnected()) {
      memoryStore.materials = memoryStore.materials || [];
      const newMaterial = {
        _id: Date.now().toString(),
        title: title.trim(),
        subject: subject || "",
        type: type || "link",
        url: url || "",
        description: description || "",
        createdAt: new Date().toISOString()
      };
      memoryStore.materials.unshift(newMaterial);
      return res.status(201).json({ success: true, source: "memory", data: newMaterial });
    }

    const material = await Material.create({
      title: title.trim(),
      subject,
      type,
      url,
      description
    });

    res.status(201).json({ success: true, source: "mongodb", data: material });
  } catch (err) {
    next(err);
  }
};

const updateMaterial = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isDbConnected()) {
      memoryStore.materials = memoryStore.materials || [];
      const idx = memoryStore.materials.findIndex((item) => item._id === id);
      if (idx === -1) {
        res.status(404);
        throw new Error("Material not found");
      }
      memoryStore.materials[idx] = {
        ...memoryStore.materials[idx],
        ...req.body,
        updatedAt: new Date().toISOString()
      };
      return res.status(200).json({
        success: true,
        source: "memory",
        data: memoryStore.materials[idx]
      });
    }

    const updatedMaterial = await Material.findByIdAndUpdate(id, req.body, {
      new: true,
      runValidators: true
    });

    if (!updatedMaterial) {
      res.status(404);
      throw new Error("Material not found");
    }

    res.status(200).json({ success: true, source: "mongodb", data: updatedMaterial });
  } catch (err) {
    next(err);
  }
};

const deleteMaterial = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isDbConnected()) {
      memoryStore.materials = memoryStore.materials || [];
      const exists = memoryStore.materials.some((item) => item._id === id);
      if (!exists) {
        res.status(404);
        throw new Error("Material not found");
      }
      memoryStore.materials = memoryStore.materials.filter((item) => item._id !== id);
      return res.status(200).json({
        success: true,
        source: "memory",
        message: "Material deleted"
      });
    }

    const deletedMaterial = await Material.findByIdAndDelete(id);
    if (!deletedMaterial) {
      res.status(404);
      throw new Error("Material not found");
    }

    res.status(200).json({ success: true, source: "mongodb", message: "Material deleted" });
  } catch (err) {
    next(err);
  }
};

module.exports = {
  getAllMaterials,
  getMaterialById,
  createMaterial,
  updateMaterial,
  deleteMaterial
};