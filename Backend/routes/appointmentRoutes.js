
const express = require("express");
const router = express.Router();

const {
  bookAppointment,
  getAppointments,
  getAppointmentById,
  updateAppointmentStatus
} = require("../controllers/appointmentController");

const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");

router.use(protect);


router.post("/", authorize("admin", "reception"), bookAppointment);
router.get("/", authorize("admin", "reception"), getAppointments);
router.get("/:id", authorize("admin", "reception"), getAppointmentById);
router.patch("/:id/status", authorize("admin", "reception"), updateAppointmentStatus);

module.exports = router;
