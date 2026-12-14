const express = require("express");
const router = express.Router();
const {
  getAllAssignments,
  getAssignmentById,
  createAssignment,
  updateAssignment,
  deleteAssignment
} = require("../controllers/assignmentController");

router.route("/").get(getAllAssignments).post(createAssignment);
router
  .route("/:id")
  .get(getAssignmentById)
  .put(updateAssignment)
  .patch(updateAssignment)
  .delete(deleteAssignment);

module.exports = router;