const { body, param, query } = require("express-validator");
const { validateRequest } = require("./authValidator");

const aiChatValidation = [
  body("message")
    .trim()
    .notEmpty()
    .withMessage("Question or prompt message is required")
    .isLength({ max: 600 })
    .withMessage("Prompt message cannot exceed 600 characters"),
  body("tripId")
    .optional({ values: "falsy" })
    .isMongoId()
    .withMessage("tripId must be a valid Mongo ID"),
  body("bookingId")
    .optional({ values: "falsy" })
    .isMongoId()
    .withMessage("bookingId must be a valid Mongo ID"),
  body("mandiId")
    .optional({ values: "falsy" })
    .isMongoId()
    .withMessage("mandiId must be a valid Mongo ID"),
  validateRequest,
];

const smartEtaValidation = [
  query("tripId")
    .optional({ values: "falsy" })
    .isMongoId()
    .withMessage("tripId must be a valid Mongo ID"),
  query("bookingId")
    .optional({ values: "falsy" })
    .isMongoId()
    .withMessage("bookingId must be a valid Mongo ID"),
  query("mandiId")
    .optional({ values: "falsy" })
    .isMongoId()
    .withMessage("mandiId must be a valid Mongo ID"),
  validateRequest,
];

const reportDelayValidation = [
  param("id").isMongoId().withMessage("Valid trip ID is required"),
  body("reason")
    .trim()
    .notEmpty()
    .withMessage("Delay reason is required")
    .isLength({ min: 3, max: 300 })
    .withMessage("Delay reason must be between 3 and 300 characters"),
  body("delayMinutes")
    .optional()
    .isInt({ min: 5, max: 360 })
    .withMessage("Delay duration must be between 5 and 360 minutes"),
  validateRequest,
];

module.exports = {
  aiChatValidation,
  smartEtaValidation,
  reportDelayValidation,
};
