import { v2 as cloudinary } from "cloudinary";

const PLACEHOLDER_VALUES = new Set([
  "",
  "your_cloudinary_cloud_name",
  "your_cloudinary_api_key",
  "your_cloudinary_api_secret",
]);

/**
 * Configure Cloudinary v2 client from environment variables.
 */
export const configureCloudinary = () => {
  cloudinary.config({
    cloud_name: process.env.Cloud_Name || process.env.CLOUD_NAME,
    api_key: process.env.Cloud_Api || process.env.CLOUD_API_KEY,
    api_secret: process.env.Cloud_Secret || process.env.CLOUD_API_SECRET,
  });
};

/**
 * Return true when real Cloudinary credentials are present in environment.
 */
export const isCloudinaryConfigured = () => {
  const name = (process.env.Cloud_Name || process.env.CLOUD_NAME || "").trim();
  const key = (process.env.Cloud_Api || process.env.CLOUD_API_KEY || "").trim();
  const secret = (process.env.Cloud_Secret || process.env.CLOUD_API_SECRET || "").trim();

  return (
    !PLACEHOLDER_VALUES.has(name) &&
    !PLACEHOLDER_VALUES.has(key) &&
    !PLACEHOLDER_VALUES.has(secret)
  );
};

/**
 * Safely destroy an existing Cloudinary asset by public_id without throwing.
 */
export const destroyCloudinaryAsset = async (publicId, resourceType = "image") => {
  if (!publicId || !isCloudinaryConfigured()) return;
  try {
    await cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
  } catch (err) {
    console.warn(`Cloudinary cleanup skipped for ${publicId}:`, err.message);
  }
};

export default cloudinary;
