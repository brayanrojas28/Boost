const { badRequest } = require("../utils/AppError");

// Validates req.body / req.query / req.params with zod schemas.
// Parsed values are stored in req.valid.{body,query,params} (req.body is also replaced).
const validate = (schemas) => (req, res, next) => {
  req.valid = req.valid || {};
  for (const part of ["params", "query", "body"]) {
    if (!schemas[part]) continue;
    const result = schemas[part].safeParse(req[part] ?? {});
    if (!result.success) {
      const first = result.error.issues[0];
      return next(badRequest(first?.message || "Datos inválidos."));
    }
    req.valid[part] = result.data;
    if (part === "body") req.body = result.data;
  }
  next();
};

module.exports = validate;
