
const express = require("express");
const router = express.Router();

const {
    createPatient,
    getPatients,
    getPatientById,
    updatePatient,
    archivePatient,
    restorePatient
} = require("../controllers/patientController");

const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");


router.use(protect);

router.post("/", authorize("admin", "reception"), createPatient);

router.get("/", authorize("admin", "reception"), getPatients);

router.get("/:id", authorize("admin", "reception"), getPatientById);

router.put("/:id", authorize("admin", "reception"), updatePatient);

router.patch("/:id/archive", authorize("admin", "reception"), archivePatient);
router.patch("/:id/restore", authorize("admin", "reception"), restorePatient);

module.exports = router;
