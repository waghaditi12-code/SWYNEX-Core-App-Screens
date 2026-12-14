const express = require("express");
const router = express.Router();
const {
  getAllReminders,
  getReminderById,
  createReminder,
  updateReminder,
  deleteReminder
} = require("../controllers/reminderController");

router.route("/").get(getAllReminders).post(createReminder);
router
  .route("/:id")
  .get(getReminderById)
  .put(updateReminder)
  .patch(updateReminder)
  .delete(deleteReminder);

module.exports = router;