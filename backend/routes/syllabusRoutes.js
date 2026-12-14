const express = require("express");
const router = express.Router();
const {
  getAllSyllabus,
  getSyllabusById,
  createSyllabus,
  updateSyllabus,
  deleteSyllabus
} = require("../controllers/syllabusController");

router.route("/").get(getAllSyllabus).post(createSyllabus);
router
  .route("/:id")
  .get(getSyllabusById)
  .put(updateSyllabus)
  .patch(updateSyllabus)
  .delete(deleteSyllabus);

module.exports = router;