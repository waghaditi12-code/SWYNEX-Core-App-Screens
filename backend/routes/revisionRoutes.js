const express = require("express");
const router = express.Router();
const {
  getAllRevisions,
  getRevisionById,
  createRevision,
  updateRevision,
  deleteRevision
} = require("../controllers/revisionController");

router.route("/").get(getAllRevisions).post(createRevision);
router
  .route("/:id")
  .get(getRevisionById)
  .put(updateRevision)
  .patch(updateRevision)
  .delete(deleteRevision);

module.exports = router;