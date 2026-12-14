const mongoose = require("mongoose");

const taskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Task title is required"],
      trim: true,
      maxlength: [200, "Task title cannot exceed 200 characters"]
    },
    subject: {
      type: String,
      default: "General",
      trim: true,
      maxlength: [100, "Subject cannot exceed 100 characters"]
    },
    day: {
      type: String,
      enum: [
        "Monday",
        "Tuesday",
        "Wednesday",
        "Thursday",
        "Friday",
        "Saturday",
        "Sunday"
      ],
      default: "Monday",
      trim: true
    },
    priority: {
      type: String,
      enum: ["Low", "Medium", "High"],
      default: "Medium",
      trim: true
    },
    dueDate: {
      type: String,
      default: "",
      trim: true
    },
    duration: {
      type: Number,
      default: 30,
      min: [0, "Duration cannot be negative"],
      max: [1440, "Duration cannot exceed 1440 minutes"]
    },
    status: {
      type: String,
      enum: ["pending", "in-progress", "completed"],
      default: "pending"
    },
    completed: {
      type: Boolean,
      default: false
    }
  },
  { timestamps: true }
);

taskSchema.pre("save", function syncCompletion() {
  if (this.status === "completed") {
    this.completed = true;
  } else if (this.isModified("completed")) {
    this.status = this.completed ? "completed" : "pending";
  }
});

module.exports = mongoose.model("Task", taskSchema);