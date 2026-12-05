const express = require("express");
const slotController = require("../controllers/slotController");
const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");

const router = express.Router();

router.get("/", slotController.listSlots);
router.post("/", protect, authorize("admin"), slotController.createSlot);
router.put("/:id", protect, authorize("admin"), slotController.updateSlot);
router.delete("/:id", protect, authorize("admin"), slotController.deleteSlot);

module.exports = router;
