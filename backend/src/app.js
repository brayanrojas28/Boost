const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const env = require("./config/env");
const db = require("./config/db");
const { UPLOAD_DIR } = require("./middlewares/upload");
const { errorHandler, notFoundHandler } = require("./middlewares/errorHandler");

const authRoutes = require("./routes/auth.routes");
const userRoutes = require("./routes/user.routes");
const professionalRoutes = require("./routes/professional.routes");
const schedulingRoutes = require("./routes/scheduling.routes");
const adminRoutes = require("./routes/admin.routes");
const activityRoutes = require("./routes/activity.routes");
const resourceRoutes = require("./routes/resource.routes");
const contactRoutes = require("./routes/contact.routes");

const app = express();

app.disable("x-powered-by");
app.set("trust proxy", 1);

// Security headers. Images in /uploads are loaded from the frontend origin.
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));

// CORS restricted to the configured origins (CORS_ORIGIN, comma separated).
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || env.CORS_ORIGIN.includes(origin)) return callback(null, true);
      return callback(null, false);
    },
  })
);

app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));

// Uploaded profile images
app.use("/uploads", express.static(UPLOAD_DIR, { dotfiles: "deny", index: false, maxAge: "7d" }));

// Health check (used by Docker)
app.get("/api/health", async (req, res) => {
  try {
    await db.query("SELECT 1");
    res.json({ status: "ok" });
  } catch {
    res.status(503).json({ error: "La base de datos no está disponible." });
  }
});

app.use("/api/auth", authRoutes);
app.use("/api", userRoutes);
app.use("/api", professionalRoutes);
app.use("/api", schedulingRoutes);
app.use("/api", adminRoutes);
app.use("/api", activityRoutes);
app.use("/api", resourceRoutes);
app.use("/api", contactRoutes);

app.use("/api", notFoundHandler);
app.use(errorHandler);

module.exports = { app };
