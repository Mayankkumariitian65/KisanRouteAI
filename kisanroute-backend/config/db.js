const mongoose = require("mongoose");
const { env, validateEnv } = require("./env");

let connectionListenersAttached = false;

function maskMongoUri(uri) {
  if (!uri) return "";
  return uri.replace(/\/\/([^:]+):([^@]+)@/, "//***:***@");
}

function attachConnectionListeners() {
  if (connectionListenersAttached) return;
  connectionListenersAttached = true;

  mongoose.connection.on("connected", () => {
    console.log(
      `MongoDB connected (${mongoose.connection.host}/${mongoose.connection.name})`,
    );
  });

  mongoose.connection.on("error", (err) => {
    console.error("MongoDB connection error:", err.message);
  });

  mongoose.connection.on("disconnected", () => {
    console.warn("MongoDB disconnected.");
  });
}

async function connectDB(uriOverride) {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (mongoose.connection.readyState === 2) {
    await mongoose.connection.asPromise();
    return mongoose.connection;
  }

  const targetUri = (uriOverride || env.mongoUri || "").trim();
  if (!uriOverride) {
    validateEnv({ requireMongo: true, requireJwt: false });
  }

  attachConnectionListeners();

  try {
    await mongoose.connect(targetUri, {
      serverSelectionTimeoutMS: 10000,
      socketTimeoutMS: 45000,
      maxPoolSize: 10,
      retryWrites: true,
    });
    return mongoose.connection;
  } catch (error) {
    const safeUri = maskMongoUri(targetUri);
    throw new Error(
      `Failed to connect to MongoDB (${safeUri || "no URI provided"}): ${error.message}`,
    );
  }
}

async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

function getDbStatus() {
  const states = {
    0: "disconnected",
    1: "connected",
    2: "connecting",
    3: "disconnecting",
  };
  return states[mongoose.connection.readyState] || "unknown";
}

module.exports = {
  connectDB,
  disconnectDB,
  getDbStatus,
};
