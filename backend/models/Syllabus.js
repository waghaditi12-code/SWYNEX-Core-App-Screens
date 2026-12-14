const mongoose = require("mongoose");

const syllabusSchema = new mongoose.Schema(
  {
    subject: {
      type: String,
      required: [true, "Subject is required"],
      trim: true,
      maxlength: [100, "Subject cannot exceed 100 characters"]
    },
    unit: {
      type: String,
      default: "Unit 1",
      trim: true,
      maxlength: [100, "Unit cannot exceed 100 characters"]
    },
    topic: {
      type: String,
      required: [true, "Topic is required"],
      trim: true,
      maxlength: [200, "Topic cannot exceed 200 characters"]
    },
    status: {
      type: String,
      enum: ["not-started", "in-progress", "completed"],
      default: "not-started"
    },
    progress: {
      type: Number,
      default: 0,
      min: [0, "Progress cannot be negative"],
      max: [100, "Progress cannot exceed 100"]
    },
    notes: {
      type: String,
      default: "",
      trim: true
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Syllabus", syllabusSchema);