const mongoose = require("mongoose");

const assignmentSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Assignment title is required"],
      trim: true,
      maxlength: [200, "Assignment title cannot exceed 200 characters"]
    },
    subject: {
      type: String,
      default: "General",
      trim: true,
      maxlength: [100, "Subject cannot exceed 100 characters"]
    },
    dueDate: {
      type: String,
      default: "",
      trim: true
    },
    status: {
      type: String,
      enum: ["pending", "submitted", "completed"],
      default: "pending"
    },
    notes: {
      type: String,
      default: "",
      trim: true
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Assignment", assignmentSchema);