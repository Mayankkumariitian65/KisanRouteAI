const express = require("express");
const adminController = require("../controllers/adminController");
const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");

const router = express.Router();

router.get("/", adminController.listMandis);
router.get("/:id", adminController.getMandiById);
router.post("/", protect, authorize("admin"), adminController.createMandi);
router.put("/:id", protect, authorize("admin"), adminController.updateMandi);
router.delete("/:id", protect, authorize("admin"), adminController.deleteMandi);

module.exports = router;
