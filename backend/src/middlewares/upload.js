const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const multer = require("multer");
const env = require("../config/env");
const { badRequest } = require("../utils/AppError");

const UPLOAD_DIR = env.UPLOAD_DIR ? path.resolve(env.UPLOAD_DIR) : path.join(__dirname, "..", "..", "uploads");

const ALLOWED = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
    cb(null, UPLOAD_DIR);
  },
  // The original file name is discarded: random name + extension derived from the MIME type.
  filename: (req, file, cb) => {
    cb(null, `${Date.now()}-${crypto.randomBytes(8).toString("hex")}${ALLOWED[file.mimetype]}`);
  },
});

const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname || "").toLowerCase();
  const validExt = [".jpg", ".jpeg", ".png", ".webp"].includes(ext);
  if (!ALLOWED[file.mimetype] || !validExt) {
    return cb(badRequest("Solo se permiten imágenes JPG, PNG o WEBP."));
  }
  cb(null, true);
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
});

// Single profile image field named "profileImage".
const uploadProfileImage = upload.single("profileImage");

module.exports = { upload, uploadProfileImage, UPLOAD_DIR };
