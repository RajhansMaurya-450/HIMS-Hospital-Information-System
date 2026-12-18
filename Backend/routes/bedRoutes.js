
const express = require("express");
const router = express.Router();

const {
  createBed,
  getBeds,
  updateBed
} = require("../controllers/bedController");

const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");

router.use(protect);

// Admin and Reception can view beds
router.get("/", authorize("admin", "reception"), getBeds);

// Admin only can create and update beds
router.post("/", authorize("admin"), createBed);
router.put("/:id", authorize("admin"), updateBed);

module.exports = router;
