const express = require("express");
const rateLimit = require("express-rate-limit");
const authController = require("../controllers/authController");
const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");
const {
  registerValidation,
  loginValidation,
  updateProfileValidation,
} = require("../validators/authValidator");

const router = express.Router();

const loginRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many login attempts. Please try again later.",
  },
});

router.post("/register", registerValidation, authController.register);
router.post("/login", loginRateLimit, loginValidation, authController.login);
router.get("/me", protect, authController.getMe);
router.put("/profile", protect, updateProfileValidation, authController.updateProfile);
router.get(
  "/drivers",
  protect,
  authorize("transporter", "admin"),
  authController.listDrivers,
);

module.exports = router;
