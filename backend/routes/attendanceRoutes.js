const express = require("express");
const router = express.Router();
const {
  getAllAttendance,
  getAttendanceById,
  createAttendance,
  updateAttendance,
  deleteAttendance
} = require("../controllers/attendanceController");

router.route("/").get(getAllAttendance).post(createAttendance);
router
  .route("/:id")
  .get(getAttendanceById)
  .put(updateAttendance)
  .patch(updateAttendance)
  .delete(deleteAttendance);

module.exports = router;