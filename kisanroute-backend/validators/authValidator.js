const { body, validationResult } = require("express-validator");
const ApiError = require("../utils/ApiError");

function validateRequest(req, _res, next) {
  const result = validationResult(req);
  if (!result.isEmpty()) {
    const errors = result.array().map((err) => ({
      field: err.path,
      message: err.msg,
    }));
    return next(new ApiError(400, errors[0]?.message || "Validation failed", errors));
  }
  return next();
}

const registerValidation = [
  body("name")
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage("Name must be between 2 and 100 characters"),
  body("phone")
    .trim()
    .matches(/^[6-9]\d{9}$/)
    .withMessage("Phone must be a valid 10-digit Indian mobile number"),
  body("email")
    .optional({ values: "falsy" })
    .trim()
    .isEmail()
    .withMessage("Enter a valid email address")
    .normalizeEmail(),
  body("password")
    .isLength({ min: 6, max: 72 })
    .withMessage("Password must be between 6 and 72 characters"),
  body("role")
    .optional()
    .isIn(["farmer", "transporter", "driver"])
    .withMessage("Public registration supports farmer, transporter, or driver roles only"),
  body("district").optional().trim().isLength({ max: 80 }),
  body("village").optional().trim().isLength({ max: 100 }),
  body("address").optional().trim().isLength({ max: 250 }),
  body("licenseNumber").optional().trim().isLength({ max: 40 }),
  validateRequest,
];

const loginValidation = [
  body("identifier")
    .optional({ values: "falsy" })
    .trim(),
  body("phone")
    .optional({ values: "falsy" })
    .trim(),
  body("email")
    .optional({ values: "falsy" })
    .trim(),
  body("password")
    .notEmpty()
    .withMessage("Password is required"),
  body().custom((value) => {
    if (!value.identifier && !value.phone && !value.email) {
      throw new Error("Phone number or email is required");
    }
    return true;
  }),
  validateRequest,
];

const updateProfileValidation = [
  body("name").optional().trim().isLength({ min: 2, max: 100 }),
  body("village").optional().trim().isLength({ max: 100 }),
  body("district").optional().trim().isLength({ max: 80 }),
  body("address").optional().trim().isLength({ max: 250 }),
  body("licenseNumber").optional().trim().isLength({ max: 40 }),
  validateRequest,
];

module.exports = {
  validateRequest,
  registerValidation,
  loginValidation,
  updateProfileValidation,
};
