import jwt from "jsonwebtoken";

const FIFTEEN_DAYS_MS = 15 * 24 * 60 * 60 * 1000;

export const getCookieOptions = () => ({
  maxAge: FIFTEEN_DAYS_MS,
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
});

const generateToken = (id, res) => {
  if (!process.env.Jwt_secret) {
    throw new Error("Jwt_secret environment variable is not configured");
  }

  const token = jwt.sign({ id }, process.env.Jwt_secret, {
    expiresIn: "15d",
  });

  res.cookie("token", token, getCookieOptions());
};

export default generateToken;
