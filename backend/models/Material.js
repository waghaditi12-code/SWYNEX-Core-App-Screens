const mongoose = require("mongoose");

const materialSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Material title is required"],
      trim: true,
      maxlength: [200, "Title cannot exceed 200 characters"]
    },
    subject: {
      type: String,
      default: "General",
      trim: true,
      maxlength: [100, "Subject cannot exceed 100 characters"]
    },
    type: {
      type: String,
      enum: ["PDF", "Notes", "Video", "Link", "Book", "Other"],
      default: "Notes",
      trim: true
    },
    urlOrPath: {
      type: String,
      default: "",
      trim: true
    },
    description: {
      type: String,
      default: "",
      trim: true
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Material", materialSchema);