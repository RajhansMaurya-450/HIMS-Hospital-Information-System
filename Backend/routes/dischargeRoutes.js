
const express = require("express");
const router = express.Router();

const {
  initiateDischarge,
  finaliseDischarge,
  getDischarges,
  getDischargeById
} = require("../controllers/dischargeController");

const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");

router.use(protect);

// Admin and Reception
router.post("/", authorize("admin", "reception"), initiateDischarge);
router.get("/", authorize("admin", "reception"), getDischarges);
router.get("/:id", authorize("admin", "reception"), getDischargeById);

// Admin only
router.patch("/:id/finalise", authorize("admin"), finaliseDischarge);

module.exports = router;
