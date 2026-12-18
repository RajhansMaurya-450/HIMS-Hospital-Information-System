const express = require("express");
const router = express.Router();
const { authorize } = require("../middleware/roleMiddleware");

const {
    registerUser,
    loginUser,
    getMe,
    logoutUser,
} = require("../controllers/authController");

const { protect } = require("../middleware/authMiddleware");

router.post("/register", protect, authorize("admin"), registerUser);
router.post("/login", loginUser);
router.get("/me", protect, getMe);
router.post("/logout", protect, logoutUser);

module.exports = router;