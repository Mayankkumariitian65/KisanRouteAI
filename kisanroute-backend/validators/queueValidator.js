const { body, param } = require("express-validator");
const { validateRequest } = require("./authValidator");
const { QUEUE_PRIORITIES, QUEUE_STATUSES } = require("../models/QueueToken");

const issueQueueTokenValidation = [
  body("mandiId")
    .isMongoId()
    .withMessage("Valid mandiId is required"),
  body("bookingId")
    .optional({ values: "falsy" })
    .isMongoId()
    .withMessage("bookingId must be a valid ID"),
  body("slotId")
    .optional({ values: "falsy" })
    .isMongoId()
    .withMessage("slotId must be a valid ID"),
  body("vehicleId")
    .optional({ values: "falsy" })
    .isMongoId()
    .withMessage("vehicleId must be a valid ID"),
  body("queueDate")
    .optional()
    .matches(/^\d{4}-\d{2}-\d{2}$/)
    .withMessage("queueDate must be in YYYY-MM-DD format"),
  body("priority")
    .optional()
    .isIn(QUEUE_PRIORITIES)
    .withMessage("Invalid queue priority"),
  validateRequest,
];

const updateQueueStatusValidation = [
  param("id").isMongoId().withMessage("Valid queue token id is required"),
  body("status")
    .isIn(QUEUE_STATUSES)
    .withMessage("Invalid queue token status"),
  body("gateNumber")
    .optional()
    .isInt({ min: 1, max: 20 })
    .withMessage("gateNumber must be between 1 and 20"),
  validateRequest,
];

module.exports = {
  issueQueueTokenValidation,
  updateQueueStatusValidation,
};
