const User = require("../models/User");
const { getDbStatus } = require("../config/db");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");
const generateToken = require("../utils/generateToken");
const escapeRegex = require("../utils/escapeRegex");

function ensureDatabaseReady() {
  if (getDbStatus() !== "connected") {
    throw new ApiError(
      503,
      "Database is not connected (standby mode). Configure MONGO_URI to enable persistent server accounts.",
    );
  }
}

const register = asyncHandler(async (req, res) => {
  ensureDatabaseReady();
  const name = (req.body.name || "").trim();
  const phone = (req.body.phone || "").trim();
  const email = (req.body.email || "").trim().toLowerCase();
  const { password, role, village, district, address, licenseNumber } = req.body;

  const duplicateQuery = [{ phone }];
  if (email) {
    duplicateQuery.push({ email });
  }

  const existing = await User.findOne({ $or: duplicateQuery });
  if (existing) {
    throw new ApiError(409, "An account with this phone number or email already exists");
  }

  const safeRole = ["farmer", "transporter", "driver"].includes(role)
    ? role
    : "farmer";

  const user = await User.create({
    name,
    phone,
    email: email || undefined,
    password,
    role: safeRole,
    village: village || "",
    district: district || "Patna",
    address: address || "",
    licenseNumber: licenseNumber || "",
  });

  const token = generateToken(user);

  res.status(201).json({
    success: true,
    message: "Registration successful",
    data: {
      user: user.toJSON(),
      token,
    },
  });
});

const login = asyncHandler(async (req, res) => {
  ensureDatabaseReady();
  const identifier = (req.body.identifier || req.body.phone || req.body.email || "").trim();
  const { password } = req.body;

  const query = identifier.includes("@")
    ? { email: identifier.toLowerCase() }
    : { phone: identifier };

  const user = await User.findOne(query).select("+password");
  if (!user) {
    throw new ApiError(401, "Invalid phone/email or password");
  }

  if (!user.isActive) {
    throw new ApiError(403, "Account is deactivated. Contact administrator.");
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new ApiError(401, "Invalid phone/email or password");
  }

  user.lastLoginAt = new Date();
  await user.save();

  const token = generateToken(user);

  res.json({
    success: true,
    message: "Login successful",
    data: {
      user: user.toJSON(),
      token,
    },
  });
});

const getMe = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    data: {
      user: req.user,
    },
  });
});

const updateProfile = asyncHandler(async (req, res) => {
  const allowed = ["name", "village", "district", "address", "licenseNumber"];
  for (const field of allowed) {
    if (req.body[field] !== undefined) {
      req.user[field] = req.body[field];
    }
  }
  await req.user.save();

  res.json({
    success: true,
    message: "Profile updated",
    data: {
      user: req.user,
    },
  });
});

const listDrivers = asyncHandler(async (req, res) => {
  const filter = { role: "driver", isActive: true };
  if (req.query.district) {
    filter.district = new RegExp(
      `^${escapeRegex(req.query.district.trim())}$`,
      "i",
    );
  }

  const drivers = await User.find(filter)
    .select("name phone district village licenseNumber assignedTransporter")
    .sort({ name: 1 });

  res.json({
    success: true,
    data: drivers,
  });
});

module.exports = {
  register,
  login,
  getMe,
  updateProfile,
  listDrivers,
};
