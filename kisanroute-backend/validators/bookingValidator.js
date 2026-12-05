const { body, param } = require("express-validator");
const { validateRequest } = require("./authValidator");
const { BOOKING_TYPES, BOOKING_STATUSES } = require("../models/Booking");

const createBookingValidation = [
  body("mandiId")
    .isMongoId()
    .withMessage("Valid mandiId is required"),
  body("vehicleId")
    .optional({ values: "falsy" })
    .isMongoId()
    .withMessage("vehicleId must be a valid ID"),
  body("slotId")
    .optional({ values: "falsy" })
    .isMongoId()
    .withMessage("slotId must be a valid ID"),
  body("bookingType")
    .optional()
    .isIn(BOOKING_TYPES)
    .withMessage("Booking type must be individual or bulk"),
  body("cropType")
    .trim()
    .notEmpty()
    .withMessage("Crop type is required")
    .isLength({ max: 60 }),
  body("quantityKg")
    .isFloat({ min: 10, max: 50000 })
    .withMessage("Quantity must be between 10 and 50,000 kg"),
  body("pickupAddress")
    .trim()
    .notEmpty()
    .withMessage("Pickup address is required")
    .isLength({ max: 250 }),
  body("pickupDistrict")
    .trim()
    .notEmpty()
    .withMessage("Pickup district is required")
    .isLength({ max: 80 }),
  body("scheduledDate")
    .matches(/^\d{4}-\d{2}-\d{2}$/)
    .withMessage("Scheduled date must be in YYYY-MM-DD format"),
  body("notes").optional().trim().isLength({ max: 500 }),
  validateRequest,
];

const updateBookingStatusValidation = [
  param("id").isMongoId().withMessage("Valid booking id is required"),
  body("status")
    .isIn(BOOKING_STATUSES)
    .withMessage("Invalid booking status"),
  validateRequest,
];

module.exports = {
  createBookingValidation,
  updateBookingStatusValidation,
};
