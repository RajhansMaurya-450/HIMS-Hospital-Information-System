
const express = require("express");
const router = express.Router();

const {
  recordPayment,
  getPayments
} = require("../controllers/paymentController");

const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");

router.use(protect);

// Admin and Reception
router.post("/", authorize("admin", "reception"), recordPayment);
router.get("/", authorize("admin", "reception"), getPayments);

module.exports = router;
