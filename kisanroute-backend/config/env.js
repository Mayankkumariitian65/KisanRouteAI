const dotenv = require("dotenv");

dotenv.config();

const PLACEHOLDER_URIS = new Set([
  "your_mongodb_connection_string",
  "mongodb+srv://<username>:<password>@<cluster-url>/kisanroute?retryWrites=true&w=majority&appName=KisanRoute",
]);

const env = {
  nodeEnv: process.env.NODE_ENV || "development",
  port: Number(process.env.PORT) || 5000,
  mongoUri: (process.env.MONGO_URI || "").trim(),
  jwtSecret: (process.env.JWT_SECRET || "").trim(),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
  clientUrl: process.env.CLIENT_URL || "http://localhost:5173",
  geminiApiKey: (process.env.GEMINI_API_KEY || "").trim(),
};

function isMongoConfigured() {
  return (
    Boolean(env.mongoUri) &&
    !PLACEHOLDER_URIS.has(env.mongoUri) &&
    (env.mongoUri.startsWith("mongodb://") ||
      env.mongoUri.startsWith("mongodb+srv://"))
  );
}

function validateEnv({ requireMongo = true, requireJwt = true } = {}) {
  const errors = [];

  if (requireMongo) {
    if (!env.mongoUri || PLACEHOLDER_URIS.has(env.mongoUri)) {
      errors.push(
        "MONGO_URI is missing or still set to a placeholder value in .env.",
      );
    } else if (
      !env.mongoUri.startsWith("mongodb://") &&
      !env.mongoUri.startsWith("mongodb+srv://")
    ) {
      errors.push(
        "MONGO_URI must start with mongodb:// or mongodb+srv://.",
      );
    }
  }

  if (requireJwt) {
    if (
      !env.jwtSecret ||
      env.jwtSecret === "replace_with_a_long_random_secret"
    ) {
      if (env.nodeEnv === "production") {
        errors.push("JWT_SECRET must be set to a strong secret in production.");
      } else if (!env.jwtSecret) {
        env.jwtSecret = "kisanroute-dev-fallback-secret-change-in-env";
      }
    }
  }

  if (errors.length > 0) {
    throw new Error(`Environment configuration error:\n- ${errors.join("\n- ")}`);
  }

  return env;
}

module.exports = { env, isMongoConfigured, validateEnv };
