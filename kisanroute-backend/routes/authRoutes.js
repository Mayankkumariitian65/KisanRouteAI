const express = require("express");
const authController = require("../controllers/authController");
const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");
const {
  registerValidation,
  loginValidation,
  updateProfileValidation,
} = require("../validators/authValidator");

const router = express.Router();

router.post("/register", registerValidation, authController.register);
router.post("/login", loginValidation, authController.login);
router.get("/me", protect, authController.getMe);
router.put("/profile", protect, updateProfileValidation, authController.updateProfile);
router.get(
  "/drivers",
  protect,
  authorize("transporter", "admin"),
  authController.listDrivers,
);

module.exports = router;
