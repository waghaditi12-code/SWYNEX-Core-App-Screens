const express = require("express");
const router = express.Router();
const {
  getAllTimetable,
  getTimetableById,
  createTimetable,
  updateTimetable,
  deleteTimetable
} = require("../controllers/timetableController");

router.route("/").get(getAllTimetable).post(createTimetable);
router
  .route("/:id")
  .get(getTimetableById)
  .put(updateTimetable)
  .patch(updateTimetable)
  .delete(deleteTimetable);

module.exports = router;