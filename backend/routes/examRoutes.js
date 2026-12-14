const express = require("express");
const router = express.Router();
const {
  getAllExams,
  getExamById,
  createExam,
  updateExam,
  deleteExam
} = require("../controllers/examController");

router.route("/").get(getAllExams).post(createExam);
router.route("/:id").get(getExamById).put(updateExam).patch(updateExam).delete(deleteExam);

module.exports = router;