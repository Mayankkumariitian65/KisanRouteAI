const express = require("express");
const bulkController = require("../controllers/bulkController");
const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");

const router = express.Router();

router.use(protect);

router.get("/", bulkController.listBulkGroups);
router.get("/:id", bulkController.getBulkGroupById);
router.post("/", authorize("farmer", "admin"), bulkController.createBulkGroup);
router.post("/:id/join", authorize("farmer", "admin"), bulkController.joinBulkGroup);
router.post(
  "/:id/match-vehicle",
  authorize("transporter", "admin"),
  bulkController.matchVehicle,
);

module.exports = router;
