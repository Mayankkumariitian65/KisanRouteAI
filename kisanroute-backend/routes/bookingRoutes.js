const express = require("express");
const bookingController = require("../controllers/bookingController");
const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");
const {
  createBookingValidation,
  updateBookingStatusValidation,
} = require("../validators/bookingValidator");

const router = express.Router();

router.use(protect);

router.get(
  "/",
  authorize("farmer", "transporter", "admin"),
  bookingController.listBookings,
);
router.post(
  "/ai-advice",
  authorize("farmer", "admin"),
  bookingController.getBookingAiAdvice,
);
router.get(
  "/:id",
  authorize("farmer", "transporter", "admin"),
  bookingController.getBookingById,
);
router.post(
  "/",
  authorize("farmer", "admin"),
  createBookingValidation,
  bookingController.createBooking,
);
router.patch(
  "/:id/status",
  updateBookingStatusValidation,
  bookingController.updateBookingStatus,
);

module.exports = router;
