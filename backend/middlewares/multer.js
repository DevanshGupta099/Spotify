import multer from "multer";

const storage = multer.memoryStorage();

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const MAX_AUDIO_BYTES = 25 * 1024 * 1024;

const createFileFilter = (allowedFields) => (req, file, cb) => {
  const expectedPrefix = allowedFields[file.fieldname];
  if (!expectedPrefix) {
    return cb(new Error(`Unexpected upload field: ${file.fieldname}`));
  }

  if (!file.mimetype || !file.mimetype.startsWith(expectedPrefix)) {
    return cb(
      new Error(`Invalid file type for ${file.fieldname}. Expected ${expectedPrefix}*`)
    );
  }

  cb(null, true);
};

export const uploadThumbnail = multer({
  storage,
  limits: { fileSize: MAX_IMAGE_BYTES },
  fileFilter: createFileFilter({ thumbnail: "image/" }),
}).single("thumbnail");

export const uploadAudio = multer({
  storage,
  limits: { fileSize: MAX_AUDIO_BYTES },
  fileFilter: createFileFilter({ audio: "audio/" }),
}).single("audio");

export const uploadSongFiles = multer({
  storage,
  limits: { fileSize: MAX_AUDIO_BYTES },
  fileFilter: createFileFilter({ thumbnail: "image/", audio: "audio/" }),
}).fields([
  { name: "thumbnail", maxCount: 1 },
  { name: "audio", maxCount: 1 },
]);
