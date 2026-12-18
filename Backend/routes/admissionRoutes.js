
const express = require("express");
const router = express.Router();

const {
  createAdmission,
  getAdmissions,
  getAdmissionById
} = require("../controllers/admissionController");

const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");

router.use(protect);

// Admin and Reception
router.post("/", authorize("admin", "reception"), createAdmission);
router.get("/", authorize("admin", "reception"), getAdmissions);
router.get("/:id", authorize("admin", "reception"), getAdmissionById);

module.exports = router;
