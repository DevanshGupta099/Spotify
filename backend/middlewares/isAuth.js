import jwt from "jsonwebtoken";
import { User } from "../models/User.js";

/**
 * Verify JWT cookie and attach authenticated user document to req.user.
 */
export const isAuth = async (req, res, next) => {
  try {
    const token = req.cookies?.token;

    if (!token) {
      return res.status(401).json({ message: "Please login to continue" });
    }

    const decodedData = jwt.verify(token, process.env.Jwt_secret);
    if (!decodedData?.id) {
      return res.status(401).json({ message: "Invalid authentication token" });
    }

    const user = await User.findById(decodedData.id);
    if (!user) {
      return res.status(401).json({ message: "Account no longer exists" });
    }

    req.user = user;
    next();
  } catch (error) {
    const isExpired = error.name === "TokenExpiredError";
    return res.status(401).json({
      message: isExpired
        ? "Session expired, please login again"
        : "Authentication required",
    });
  }
};

/**
 * Ensure authenticated user holds the admin role.
 */
export const isAdmin = (req, res, next) => {
  if (!req.user || req.user.role !== "admin") {
    return res.status(403).json({ message: "Admin access required" });
  }
  next();
};
