const mongoose = require("mongoose");

const noteSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Note title is required"],
      trim: true,
      maxlength: [200, "Note title cannot exceed 200 characters"]
    },
    subject: {
      type: String,
      default: "General",
      trim: true,
      maxlength: [100, "Subject cannot exceed 100 characters"]
    },
    content: {
      type: String,
      default: "",
      trim: true
    },
    pinned: {
      type: Boolean,
      default: false
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model("Note", noteSchema);