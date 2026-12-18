
const express = require("express");
const router = express.Router();

const {
  createBill,
  getBills,
  getBillById
} = require("../controllers/billController");

const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");

router.use(protect);

// Admin and Reception
router.post("/", authorize("admin", "reception"), createBill);
router.get("/", authorize("admin", "reception"), getBills);
router.get("/:id", authorize("admin", "reception"), getBillById);

module.exports = router;
