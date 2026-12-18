
const express = require("express");
const router = express.Router();

const {
    createDoctor,
    getDoctors,
    updateDoctor,
    archiveDoctor,
    restoreDoctor,
    getDepartments
} = require("../controllers/doctorController");

const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");

router.use(protect);


router.get("/", authorize("admin", "reception"), getDoctors);


router.post("/", authorize("admin"), createDoctor);
router.put("/:id", authorize("admin"), updateDoctor);
router.patch("/:id/archive", authorize("admin"), archiveDoctor);
router.patch("/:id/restore", authorize("admin"), restoreDoctor);
router.get("/departments", authorize("admin", "reception"), getDepartments);

module.exports = router;
