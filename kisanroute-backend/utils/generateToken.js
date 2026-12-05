const jwt = require("jsonwebtoken");
const { env, validateEnv } = require("../config/env");

function generateToken(user) {
  validateEnv({ requireMongo: false, requireJwt: true });

  return jwt.sign(
    {
      id: user._id.toString(),
      role: user.role,
    },
    env.jwtSecret,
    {
      expiresIn: env.jwtExpiresIn,
    },
  );
}

function verifyToken(token) {
  validateEnv({ requireMongo: false, requireJwt: true });
  return jwt.verify(token, env.jwtSecret);
}

module.exports = generateToken;
module.exports.verifyToken = verifyToken;
