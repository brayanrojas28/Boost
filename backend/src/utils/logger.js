const env = require("../config/env");

// Minimal logger; silent while running tests.
const logger = {
  info: (...args) => !env.isTest && console.log("[info]", ...args),
  warn: (...args) => !env.isTest && console.warn("[warn]", ...args),
  error: (...args) => !env.isTest && console.error("[error]", ...args),
};

module.exports = logger;
