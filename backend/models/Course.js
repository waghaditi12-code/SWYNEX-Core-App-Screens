const mongoose = require("mongoose");

const courseSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Course name is required"],
      trim: true,
      maxlength: [150, "Course name cannot exceed 150 characters"]
    },
    code: {
      type: String,
      default: "",
      trim: true,
      maxlength: [40, "Course code cannot exceed 40 characters"]
    },
    instructor: {
      type: String,
      default: "",
      trim: true,
      maxlength: [100, "Instructor name cannot exceed 100 characters"]
    },
    credits: {
      type: Number,
      default: 3,
      min: [0, "Credits cannot be negative"],
      max: [30, "Credits cannot exceed 30"]
    },
    progress: {
      type: Number,
      default: 0,
      min: [0, "Progress cannot be negative"],
      max: [100, "Progress cannot exceed 100"]
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Course", courseSchema);