const mongoose = require("mongoose");

const attendanceSchema = new mongoose.Schema(
  {
    subject: {
      type: String,
      required: [true, "Subject is required"],
      trim: true,
      maxlength: [100, "Subject cannot exceed 100 characters"]
    },
    date: {
      type: String,
      required: [true, "Date is required"],
      trim: true
    },
    status: {
      type: String,
      enum: ["present", "absent", "late", "excused"],
      default: "present"
    },
    notes: {
      type: String,
      default: "",
      trim: true
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Attendance", attendanceSchema);