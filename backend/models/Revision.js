const mongoose = require("mongoose");

const revisionSchema = new mongoose.Schema(
  {
    topic: {
      type: String,
      required: [true, "Revision topic is required"],
      trim: true,
      maxlength: [200, "Topic cannot exceed 200 characters"]
    },
    subject: {
      type: String,
      default: "General",
      trim: true,
      maxlength: [100, "Subject cannot exceed 100 characters"]
    },
    scheduledDate: {
      type: String,
      default: "",
      trim: true
    },
    intervalLabel: {
      type: String,
      default: "Day 1",
      trim: true,
      maxlength: [50, "Interval label cannot exceed 50 characters"]
    },
    completed: {
      type: Boolean,
      default: false
    },
    notes: {
      type: String,
      default: "",
      trim: true
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Revision", revisionSchema);