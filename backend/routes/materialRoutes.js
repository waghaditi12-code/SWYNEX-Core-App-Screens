const express = require("express");
const router = express.Router();
const {
  getAllMaterials,
  getMaterialById,
  createMaterial,
  updateMaterial,
  deleteMaterial
} = require("../controllers/materialController");

router.route("/").get(getAllMaterials).post(createMaterial);
router
  .route("/:id")
  .get(getMaterialById)
  .put(updateMaterial)
  .patch(updateMaterial)
  .delete(deleteMaterial);

module.exports = router;