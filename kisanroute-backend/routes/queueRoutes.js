const express = require("express");
const queueController = require("../controllers/queueController");
const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");
const {
  issueQueueTokenValidation,
  updateQueueStatusValidation,
} = require("../validators/queueValidator");

const router = express.Router();

router.get("/mandi/:mandiId", queueController.getMandiQueue);
router.get("/activities/:mandiId", queueController.getQueueActivities);
router.get("/my", protect, queueController.getMyQueueTokens);
router.post(
  "/token",
  protect,
  authorize("farmer", "admin"),
  issueQueueTokenValidation,
  queueController.issueToken,
);
router.patch(
  "/token/:id/status",
  protect,
  authorize("farmer", "admin"),
  updateQueueStatusValidation,
  queueController.updateTokenStatus,
);

module.exports = router;
