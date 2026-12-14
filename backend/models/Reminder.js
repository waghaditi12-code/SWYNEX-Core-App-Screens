const mongoose = require("mongoose");

const reminderSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Reminder title is required"],
      trim: true,
      maxlength: [200, "Reminder title cannot exceed 200 characters"]
    },
    subject: {
      type: String,
      default: "General",
      trim: true,
      maxlength: [100, "Subject cannot exceed 100 characters"]
    },
    remindAt: {
      type: String,
      default: "",
      trim: true
    },
    completed: {
      type: Boolean,
      default: false
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Reminder", reminderSchema);