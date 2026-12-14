const mongoose = require("mongoose");

const profileSchema = new mongoose.Schema(
  {
    displayName: {
      type: String,
      default: "Student",
      trim: true,
      maxlength: [100, "Display name cannot exceed 100 characters"]
    },
    dailyGoalMinutes: {
      type: Number,
      default: 120,
      min: [0, "Daily goal cannot be negative"],
      max: [1440, "Daily goal cannot exceed 1440 minutes"]
    },
    weeklyGoalMinutes: {
      type: Number,
      default: 600,
      min: [0, "Weekly goal cannot be negative"],
      max: [10080, "Weekly goal cannot exceed 10080 minutes"]
    },
    examName: {
      type: String,
      default: "",
      trim: true,
      maxlength: [150, "Exam name cannot exceed 150 characters"]
    },
    examDate: {
      type: String,
      default: "",
      trim: true
    },
    language: {
      type: String,
      default: "en",
      trim: true,
      maxlength: [20, "Language cannot exceed 20 characters"]
    },
    darkMode: {
      type: Boolean,
      default: true
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Profile", profileSchema);