import dotenv from "dotenv";
import mongoose from "mongoose";
import { User } from "../backend/models/User.js";

dotenv.config();

const email = process.argv[2]?.toLowerCase().trim();

if (!email) {
  console.error("Usage: npm run make-admin -- user@example.com");
  process.exit(1);
}

await mongoose.connect(process.env.MONGO_URL, {
  dbName: process.env.MONGO_DB_NAME || "Spotify",
});

const user = await User.findOneAndUpdate(
  { email },
  { role: "admin" },
  { returnDocument: "after" }
);

if (!user) {
  console.error(`No user found with email: ${email}`);
  await mongoose.disconnect();
  process.exit(1);
}

console.log(`Promoted ${user.email} (${user.name}) to admin.`);
await mongoose.disconnect();
