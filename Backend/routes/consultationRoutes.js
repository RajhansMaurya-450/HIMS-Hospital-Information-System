
const express = require("express");
const router = express.Router();

const {
  createConsultation,
  getConsultations,
  getConsultationById,
  getPatientConsultations
} = require("../controllers/consultationController");

const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");

router.use(protect);

// Admin only
router.post("/", authorize("admin"), createConsultation);

// Admin and Reception (read-only)
router.get("/", authorize("admin", "reception"), getConsultations);
router.get("/patient/:patientId", authorize("admin", "reception"), getPatientConsultations);
router.get("/:id", authorize("admin", "reception"), getConsultationById);

module.exports = router;
