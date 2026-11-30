import mongoose from "mongoose";

let connected = false;

/**
 * Connect to MongoDB using MONGO_URL and verify connectivity.
 * Exits the process on startup failure unless exitOnError is false.
 */
const connectDb = async ({ exitOnError = true } = {}) => {
  const mongoUrl = process.env.MONGO_URL;
  if (!mongoUrl) {
    const err = new Error("MONGO_URL environment variable is not configured");
    console.error(err.message);
    if (exitOnError) process.exit(1);
    throw err;
  }

  try {
    await mongoose.connect(mongoUrl, {
      dbName: process.env.MONGO_DB_NAME || "Spotify",
    });
    connected = true;
    console.log("MongoDb Connected");
  } catch (error) {
    connected = false;
    console.error("MongoDB connection failed:", error.message);
    if (exitOnError) process.exit(1);
    throw error;
  }
};

export const isDbConnected = () =>
  connected && mongoose.connection.readyState === 1;

export default connectDb;
