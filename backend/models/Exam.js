const mongoose = require("mongoose");

const examSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Exam title is required"],
      trim: true,
      maxlength: [200, "Title cannot exceed 200 characters"]
    },
    subject: {
      type: String,
      default: "General",
      trim: true,
      maxlength: [100, "Subject cannot exceed 100 characters"]
    },
    date: {
      type: String,
      required: [true, "Exam date is required"],
      trim: true
    },
    time: {
      type: String,
      default: "",
      trim: true
    },
    venueOrMode: {
      type: String,
      default: "",
      trim: true,
      maxlength: [120, "Venue or mode cannot exceed 120 characters"]
    },
    syllabusScope: {
      type: String,
      default: "",
      trim: true
    },
    status: {
      type: String,
      enum: ["upcoming", "completed", "missed"],
      default: "upcoming"
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Exam", examSchema);