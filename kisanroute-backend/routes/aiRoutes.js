const express = require("express");
const rateLimit = require("express-rate-limit");
const aiController = require("../controllers/aiController");
const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");
const {
  aiChatValidation,
  reportDelayValidation,
  smartEtaValidation,
} = require("../validators/aiValidator");

const router = express.Router();

const aiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 40,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many AI assistant requests. Please wait a few minutes before retrying.",
  },
});

router.use(protect);

router.get("/status", aiController.getAiStatus);
router.get("/smart-eta", smartEtaValidation, aiController.getSmartEta);
router.post("/chat", aiLimiter, aiChatValidation, aiController.chatWithAssistant);
router.post(
  "/trips/:id/report-delay",
  authorize("driver", "admin"),
  reportDelayValidation,
  aiController.reportTripDelay,
);

module.exports = router;
