const express = require("express");
const router = express.Router();
const {
  getProfile,
  upsertProfile
} = require("../controllers/profileController");

router.route("/").get(getProfile).put(upsertProfile).post(upsertProfile);

module.exports = router;