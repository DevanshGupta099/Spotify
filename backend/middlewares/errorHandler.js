import multer from "multer";

/**
 * Forward unknown /api/* routes with a JSON 404 instead of SPA HTML.
 */
export const apiNotFoundHandler = (req, res) => {
  res.status(404).json({ message: `API endpoint not found: ${req.method} ${req.originalUrl}` });
};

/**
 * Centralized Express error handler mapping common DB/upload/auth failures cleanly.
 */
export const errorHandler = (err, req, res, _next) => {
  if (res.headersSent) return;

  if (err instanceof multer.MulterError) {
    const msg =
      err.code === "LIMIT_FILE_SIZE"
        ? "Uploaded file exceeds maximum allowed size"
        : err.message;
    return res.status(400).json({ message: msg });
  }

  if (err.name === "CastError") {
    return res.status(400).json({ message: `Invalid identifier for ${err.path}` });
  }

  if (err.name === "ValidationError") {
    const messages = Object.values(err.errors || {}).map((e) => e.message);
    return res.status(400).json({ message: messages[0] || "Validation failed" });
  }

  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || "field";
    return res.status(409).json({ message: `Duplicate value for ${field}` });
  }

  const statusCode = err.statusCode || (err.message?.startsWith("Invalid file type") ? 400 : 500);
  return res.status(statusCode).json({
    message: err.message || "Internal server error",
  });
};
