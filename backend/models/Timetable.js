const mongoose = require("mongoose");

const timetableSchema = new mongoose.Schema(
  {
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
      required: [true, "Day is required"],
      trim: true
    },
    startTime: {
      type: String,
      required: [true, "Start time is required"],
      trim: true
    },
    endTime: {
      type: String,
      required: [true, "End time is required"],
      trim: true
    },
    subject: {
      type: String,
      required: [true, "Subject is required"],
      trim: true,
      maxlength: [100, "Subject cannot exceed 100 characters"]
    },
    roomOrType: {
      type: String,
      default: "",
      trim: true,
      maxlength: [100, "Room or type cannot exceed 100 characters"]
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Timetable", timetableSchema);